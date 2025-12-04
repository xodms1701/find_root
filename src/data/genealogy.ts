import { Surname } from '@/types/genealogy';
import { genealogyRealData } from './genealogy_real';

const mockGenealogyData: Surname[] = [
    {
        name: '김',
        clans: [
            {
                name: '김해',
                branches: [
                    {
                        name: '삼현파',
                        description: '김해 김씨 중 가장 많은 인구를 차지하는 파입니다.',
                        hangyeolTable: [
                            { generation: 66, character: '석' },
                            { generation: 67, character: '철' },
                            { generation: 68, character: '호' },
                            { generation: 69, character: '제' },
                            { generation: 70, character: '종' },
                            { generation: 71, character: '우' },
                            { generation: 72, character: '상' },
                            { generation: 73, character: '환' },
                            { generation: 74, character: '식' },
                            { generation: 75, character: '원' },
                        ],
                    },
                    {
                        name: '경파',
                        hangyeolTable: [
                            { generation: 66, character: '수' },
                            { generation: 67, character: '상' },
                            { generation: 68, character: '현' },
                            { generation: 69, character: '재' },
                            { generation: 70, character: '호' },
                        ],
                    },
                ],
            },
        ],
    },
    {
        name: '이',
        clans: [
            {
                name: '전주',
                branches: [
                    {
                        name: '효령대군파',
                        hangyeolTable: [
                            { generation: 19, character: '영' },
                            { generation: 20, character: '재' },
                            { generation: 21, character: '구' },
                            { generation: 22, character: '승' },
                            { generation: 23, character: '원' },
                        ],
                    },
                ],
            },
        ],
    },
    {
        name: '박',
        clans: [
            {
                name: '밀양',
                branches: [
                    {
                        name: '규정공파',
                        hangyeolTable: [
                            { generation: 60, character: '재' },
                            { generation: 61, character: '호' },
                            { generation: 62, character: '영' },
                            { generation: 63, character: '성' },
                            { generation: 64, character: '희' },
                        ],
                    },
                ],
            },
        ],
    },
];

// Merge logic: Use mock data if available (for Hangyeol tables), otherwise use real data
export const genealogyData: Surname[] = genealogyRealData.map(realSurname => {
    const mockSurname = mockGenealogyData.find(s => s.name === realSurname.name);
    if (!mockSurname) return realSurname;

    const mergedClans = realSurname.clans.map(realClan => {
        const mockClan = mockSurname.clans.find(c => c.name === realClan.name);

        // If we have real branches (more than just the default/empty one), use real data
        // We assume "Representative Branch" with empty table is the default.
        const hasRealData = realClan.branches.length > 0 &&
            (realClan.branches.length > 1 || realClan.branches[0].hangyeolTable.length > 0);

        if (hasRealData) {
            return realClan;
        }

        return mockClan || realClan;
    });

    // Add any mock clans that weren't in real data (unlikely but safe)
    mockSurname.clans.forEach(mockClan => {
        if (!mergedClans.find(c => c.name === mockClan.name)) {
            mergedClans.push(mockClan);
        }
    });

    return {
        ...realSurname,
        clans: mergedClans
    };
});

// Add any mock surnames that weren't in real data
mockGenealogyData.forEach(mockSurname => {
    if (!genealogyData.find(s => s.name === mockSurname.name)) {
        genealogyData.push(mockSurname);
    }
});
