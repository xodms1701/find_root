import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const surnames = await prisma.surname.findMany({
            include: {
                clans: {
                    select: {
                        name: true,
                    },
                },
            },
        });

        // Transform to match the frontend expected format if needed, 
        // or return as is and update frontend.
        // The frontend expects: { name: string, clans: { name: string }[] }[]
        // Prisma returns: { id: number, name: string, clans: { name: string }[] }[]
        // This is compatible enough.

        return NextResponse.json(surnames);
    } catch (error) {
        console.error('Error fetching genealogy data:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
