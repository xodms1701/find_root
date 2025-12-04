import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

interface RelativeInput {
    relationGap: number;
    name: string;
    hangyeolPos: 'first' | 'last' | 'unknown';
}

interface SearchParams {
    surnameName: string;
    clanName: string;
    relatives: RelativeInput[];
}

function getRelationName(gap: number): string {
    switch (gap) {
        case 1: return '부';
        case 2: return '조부';
        case 3: return '증조부';
        case 4: return '고조부';
        default: return `${gap}대조`;
    }
}

export async function POST(request: Request) {
    try {
        const body: SearchParams = await request.json();
        const { surnameName, clanName, relatives } = body;
        const validRelatives = relatives.filter(r => r.name.trim().length > 0);

        if (validRelatives.length === 0) {
            return NextResponse.json([]);
        }

        // 1. Find Clan ID
        const clan = await prisma.clan.findFirst({
            where: {
                name: clanName,
                surname: {
                    name: surnameName,
                },
            },
            include: {
                branches: {
                    include: {
                        hangyeolTable: true,
                    },
                },
            },
        });

        if (!clan) {
            return NextResponse.json([]);
        }

        const results = [];

        // Helper to check match
        const checkMatch = (name: string, pos: string, char: string) => {
            if (!name) return false;
            if (pos === 'first') return name[0] === char;
            if (pos === 'last') return name[name.length - 1] === char;
            return name.includes(char);
        };

        // 2. Iterate branches
        for (const branch of clan.branches) {
            const table = branch.hangyeolTable;
            const pivot = validRelatives[0];

            for (const pivotRow of table) {
                // 1. Check if pivot matches this row
                if (!checkMatch(pivot.name, pivot.hangyeolPos, pivotRow.character)) {
                    continue;
                }

                // 2. Calculate potential User Generation
                const userGeneration = pivotRow.generation + pivot.relationGap;

                // 3. Verify all other relatives
                let allMatch = true;
                const matchedChars: string[] = [];

                matchedChars.push(`${pivotRow.character}(${getRelationName(pivot.relationGap)})`);

                for (let i = 1; i < validRelatives.length; i++) {
                    const relative = validRelatives[i];
                    const expectedGen = userGeneration - relative.relationGap;

                    const targetRow = table.find((row: any) => row.generation === expectedGen);

                    if (!targetRow || !checkMatch(relative.name, relative.hangyeolPos, targetRow.character)) {
                        allMatch = false;
                        break;
                    }
                    matchedChars.push(`${targetRow.character}(${getRelationName(relative.relationGap)})`);
                }

                if (allMatch) {
                    const sortedRelatives = [...validRelatives].sort((a, b) => b.relationGap - a.relationGap);
                    const displayString = sortedRelatives.map(r => {
                        const gen = userGeneration - r.relationGap;
                        const row = table.find((row: any) => row.generation === gen);
                        return `${row?.character}(${getRelationName(r.relationGap)})`;
                    }).join(' -> ');

                    results.push({
                        branchName: branch.name,
                        relativeGeneration: pivotRow.generation,
                        userGeneration: userGeneration,
                        matchedCharacter: displayString,
                        description: branch.description,
                    });
                }
            }
        }

        return NextResponse.json(results);

    } catch (error) {
        console.error('Error searching branches:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
