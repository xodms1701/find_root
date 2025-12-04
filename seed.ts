import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { genealogyData } from './src/data/genealogy';

const prisma = new PrismaClient({
    // @ts-ignore
    datasourceUrl: process.env.DATABASE_URL,
});

async function main() {
    console.log('Start seeding ...');

    for (const surname of genealogyData) {
        const surnameRecord = await prisma.surname.upsert({
            where: { name: surname.name },
            update: {},
            create: {
                name: surname.name,
            },
        });

        console.log(`Upserted Surname: ${surname.name}`);

        for (const clan of surname.clans) {
            const clanRecord = await prisma.clan.upsert({
                where: {
                    name_surnameId: {
                        name: clan.name,
                        surnameId: surnameRecord.id,
                    },
                },
                update: {},
                create: {
                    name: clan.name,
                    surnameId: surnameRecord.id,
                },
            });

            for (const branch of clan.branches) {
                const branchRecord = await prisma.branch.upsert({
                    where: {
                        name_clanId: {
                            name: branch.name,
                            clanId: clanRecord.id,
                        },
                    },
                    update: {
                        description: branch.description,
                    },
                    create: {
                        name: branch.name,
                        description: branch.description,
                        clanId: clanRecord.id,
                    },
                });

                // Delete existing hangyeol data for this branch to ensure clean state
                await prisma.hangyeol.deleteMany({
                    where: { branchId: branchRecord.id },
                });

                if (branch.hangyeolTable && branch.hangyeolTable.length > 0) {
                    await prisma.hangyeol.createMany({
                        data: branch.hangyeolTable.map(h => ({
                            generation: h.generation,
                            character: h.character,
                            branchId: branchRecord.id,
                        })),
                    });
                }
            }
        }
    }

    console.log('Seeding finished.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

