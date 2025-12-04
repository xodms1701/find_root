import { genealogyData } from '@/data/genealogy';
import { Branch, Hangyeol } from '@/types/genealogy';

export interface SearchResult {
    branchName: string;
    relativeGeneration: number;
    userGeneration: number;
    matchedCharacter: string;
    description?: string;
}

export interface RelativeInput {
    relationGap: number; // 1: Father, 2: Grandfather, 3: Great-grandfather, etc.
    name: string;
    hangyeolPos: 'first' | 'last' | 'unknown';
}

export interface SearchParams {
    surnameName: string;
    clanName: string;
    relatives: RelativeInput[];
}

export function findPossibleBranches(params: SearchParams): SearchResult[] {
    const { surnameName, clanName, relatives } = params;
    const validRelatives = relatives.filter(r => r.name.trim().length > 0);

    if (validRelatives.length === 0) return [];

    const results: SearchResult[] = [];

    // 1. 성씨 찾기
    const surname = genealogyData.find((s) => s.name === surnameName);
    if (!surname) return [];

    // 2. 본관 찾기
    const clan = surname.clans.find((c) => c.name === clanName);
    if (!clan) return [];

    // Helper to check match
    const checkMatch = (name: string, pos: string, char: string) => {
        if (!name) return false;
        if (pos === 'first') return name[0] === char;
        if (pos === 'last') return name[name.length - 1] === char;
        return name.includes(char);
    };

    // 3. 모든 파를 순회하며 항렬 확인
    for (const branch of clan.branches) {
        const table = branch.hangyeolTable;

        // We will try to match the FIRST relative to every possible row in the table,
        // and then verify if other relatives match their expected positions.
        const pivot = validRelatives[0];

        for (const pivotRow of table) {
            // 1. Check if pivot matches this row
            if (!checkMatch(pivot.name, pivot.hangyeolPos, pivotRow.character)) {
                continue;
            }

            // 2. Calculate potential User Generation based on this match
            // User Gen = Pivot Gen + Pivot Gap
            const userGeneration = pivotRow.generation + pivot.relationGap;

            // 3. Verify all other relatives
            let allMatch = true;
            const matchedChars: string[] = [];

            // Add pivot match info first
            matchedChars.push(`${pivotRow.character}(${getRelationName(pivot.relationGap)})`);

            for (let i = 1; i < validRelatives.length; i++) {
                const relative = validRelatives[i];
                const expectedGen = userGeneration - relative.relationGap;

                // Find the row for this expected generation
                const targetRow = table.find(row => row.generation === expectedGen);

                if (!targetRow || !checkMatch(relative.name, relative.hangyeolPos, targetRow.character)) {
                    allMatch = false;
                    break;
                }
                matchedChars.push(`${targetRow.character}(${getRelationName(relative.relationGap)})`);
            }

            if (allMatch) {
                // Sort matched characters by gap (descending) for display: Great-grand -> Grand -> Father
                // But matchedChars is just strings now. Let's just join them.
                // Better: re-generate the display string based on sorted relatives.
                const sortedRelatives = [...validRelatives].sort((a, b) => b.relationGap - a.relationGap);
                const displayString = sortedRelatives.map(r => {
                    const gen = userGeneration - r.relationGap;
                    const row = table.find(row => row.generation === gen);
                    return `${row?.character}(${getRelationName(r.relationGap)})`;
                }).join(' -> ');

                results.push({
                    branchName: branch.name,
                    relativeGeneration: pivotRow.generation, // Just use pivot's gen as reference
                    userGeneration: userGeneration,
                    matchedCharacter: displayString,
                    description: branch.description,
                });
            }
        }
    }

    return results;
}

function getRelationName(gap: number): string {
    switch (gap) {
        case 1: return '부';
        case 2: return '조';
        case 3: return '증조';
        case 4: return '고조';
        default: return `${gap}대조`;
    }
}
