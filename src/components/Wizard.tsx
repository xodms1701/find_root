'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchResult, RelativeInput } from '@/utils/search';
import ResultCard from './ResultCard';
import { ArrowRight, Search, ChevronLeft, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

interface Clan {
    name: string;
}

interface Surname {
    name: string;
    clans: Clan[];
}

export default function Wizard() {
    const [step, setStep] = useState(0);
    const [selectedSurname, setSelectedSurname] = useState('');
    const [selectedClan, setSelectedClan] = useState('');

    // Data from API
    const [surnamesData, setSurnamesData] = useState<Surname[]>([]);
    const [loading, setLoading] = useState(false);

    // Dynamic relatives state
    const [relatives, setRelatives] = useState<RelativeInput[]>([
        { relationGap: 1, name: '', hangyeolPos: 'unknown' } // Default: Father
    ]);

    const [results, setResults] = useState<SearchResult[]>([]);

    useEffect(() => {
        // Fetch surnames on mount
        const fetchData = async () => {
            try {
                const res = await axios.get('/api/genealogy');
                setSurnamesData(res.data);
            } catch (error) {
                console.error('Failed to fetch genealogy data', error);
            }
        };
        fetchData();
    }, []);

    const handleSearch = async () => {
        setLoading(true);
        try {
            const res = await axios.post('/api/search/branches', {
                surnameName: selectedSurname,
                clanName: selectedClan,
                relatives: relatives
            });
            setResults(res.data);
            setStep(3);
        } catch (error) {
            console.error('Search failed', error);
            alert('검색 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const reset = () => {
        setStep(0);
        setSelectedSurname('');
        setSelectedClan('');
        setRelatives([{ relationGap: 1, name: '', hangyeolPos: 'unknown' }]);
        setResults([]);
    };

    const addRelative = () => {
        // Find next available gap (default to next generation)
        const existingGaps = relatives.map(r => r.relationGap);
        let nextGap = 1;
        while (existingGaps.includes(nextGap)) {
            nextGap++;
        }
        if (nextGap > 4) nextGap = 4;

        setRelatives([...relatives, { relationGap: nextGap, name: '', hangyeolPos: 'unknown' }]);
    };

    const removeRelative = (index: number) => {
        const newRelatives = relatives.filter((_, i) => i !== index);
        setRelatives(newRelatives);
    };

    const updateRelative = (index: number, field: keyof RelativeInput, value: any) => {
        const newRelatives = [...relatives];
        newRelatives[index] = { ...newRelatives[index], [field]: value };
        setRelatives(newRelatives);
    };

    const getRelationLabel = (gap: number) => {
        switch (gap) {
            case 1: return '아버지';
            case 2: return '할아버지';
            case 3: return '증조할아버지';
            case 4: return '고조할아버지';
            default: return `${gap}대조`;
        }
    };

    const nextStep = () => setStep((prev) => prev + 1);
    const prevStep = () => setStep((prev) => prev - 1);

    const currentSurnameData = surnamesData.find((s) => s.name === selectedSurname);

    return (
        <div className="w-full max-w-2xl mx-auto">
            <AnimatePresence mode="wait">
                {step === 0 && (
                    <motion.div
                        key="step0"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        className="text-center py-12"
                    >
                        <h1 className="text-4xl font-bold mb-6 text-stone-800 leading-tight">
                            나의 뿌리를 찾아<br />떠나는 여정
                        </h1>
                        <p className="text-stone-500 mb-10 text-lg">
                            성씨와 본관, 그리고 아버지나 할아버지의<br />
                            성함만 알면 당신의 파와 세대를 찾을 수 있습니다.
                        </p>
                        <button
                            onClick={nextStep}
                            className="bg-stone-800 text-white px-8 py-4 rounded-full font-semibold text-lg hover:bg-stone-700 transition-all flex items-center gap-2 mx-auto"
                        >
                            시작하기 <ArrowRight className="w-5 h-5" />
                        </button>
                    </motion.div>
                )}

                {step === 1 && (
                    <motion.div
                        key="step1"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-white p-8 rounded-3xl shadow-sm border border-stone-100"
                    >
                        <h2 className="text-2xl font-bold mb-6 text-stone-800">성씨와 본관을 알려주세요</h2>

                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-medium text-stone-600 mb-2">성씨</label>
                                <div className="flex gap-3 flex-wrap">
                                    {surnamesData.length === 0 ? (
                                        <div className="text-stone-400 text-sm">로딩 중...</div>
                                    ) : (
                                        surnamesData.map((surname) => (
                                            <button
                                                key={surname.name}
                                                onClick={() => {
                                                    setSelectedSurname(surname.name);
                                                    setSelectedClan('');
                                                }}
                                                className={`px-6 py-3 rounded-xl border transition-all ${selectedSurname === surname.name
                                                    ? 'bg-stone-800 text-white border-stone-800'
                                                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                                                    }`}
                                            >
                                                {surname.name}
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>

                            {selectedSurname && currentSurnameData && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                >
                                    <label className="block text-sm font-medium text-stone-600 mb-2">본관</label>
                                    <div className="flex gap-3 flex-wrap">
                                        {currentSurnameData.clans.map((clan) => (
                                            <button
                                                key={clan.name}
                                                onClick={() => setSelectedClan(clan.name)}
                                                className={`px-6 py-3 rounded-xl border transition-all ${selectedClan === clan.name
                                                    ? 'bg-stone-800 text-white border-stone-800'
                                                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                                                    }`}
                                            >
                                                {clan.name}
                                            </button>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </div>

                        <div className="mt-10 flex justify-between">
                            <button onClick={prevStep} className="text-stone-400 hover:text-stone-600 flex items-center gap-1">
                                <ChevronLeft className="w-4 h-4" /> 뒤로
                            </button>
                            <button
                                onClick={nextStep}
                                disabled={!selectedSurname || !selectedClan}
                                className="bg-stone-800 text-white px-6 py-3 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-700 transition-colors"
                            >
                                다음 단계
                            </button>
                        </div>
                    </motion.div>
                )}

                {step === 2 && (
                    <motion.div
                        key="step2"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="bg-white p-8 rounded-3xl shadow-sm border border-stone-100"
                    >
                        <h2 className="text-2xl font-bold mb-6 text-stone-800">가족 정보를 입력해주세요</h2>
                        <p className="text-stone-500 mb-6 text-sm">
                            알고 계신 가족분들의 성함을 입력해주세요. 많이 입력할수록 더 정확한 결과를 찾을 수 있습니다.
                        </p>

                        <div className="space-y-4">
                            {relatives.map((relative, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-stone-50 p-5 rounded-2xl border border-stone-100 relative group"
                                >
                                    <div className="flex justify-between items-start mb-4">
                                        <div className="flex-1 mr-4">
                                            <label className="block text-xs font-medium text-stone-500 mb-1">관계</label>
                                            <select
                                                value={relative.relationGap}
                                                onChange={(e) => updateRelative(index, 'relationGap', Number(e.target.value))}
                                                className="w-full p-2 rounded-lg border border-stone-200 text-sm bg-white focus:ring-2 focus:ring-stone-800 focus:outline-none"
                                            >
                                                <option value={1}>아버지</option>
                                                <option value={2}>할아버지</option>
                                                <option value={3}>증조할아버지</option>
                                                <option value={4}>고조할아버지</option>
                                            </select>
                                        </div>
                                        {relatives.length > 1 && (
                                            <button
                                                onClick={() => removeRelative(index)}
                                                className="text-stone-400 hover:text-red-500 p-1"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>

                                    <div className="space-y-3">
                                        <div>
                                            <input
                                                type="text"
                                                value={relative.name}
                                                onChange={(e) => updateRelative(index, 'name', e.target.value)}
                                                placeholder={`예: ${getRelationLabel(relative.relationGap)} 성함 (성 제외)`}
                                                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-stone-800 focus:border-transparent transition-all bg-white"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-medium text-stone-500 mb-2">항렬자 위치</label>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => updateRelative(index, 'hangyeolPos', 'unknown')}
                                                    className={`flex-1 py-2 rounded-lg text-xs border transition-all ${relative.hangyeolPos === 'unknown'
                                                        ? 'bg-stone-800 text-white border-stone-800'
                                                        : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'
                                                        }`}
                                                >
                                                    모름
                                                </button>
                                                <button
                                                    onClick={() => updateRelative(index, 'hangyeolPos', 'first')}
                                                    className={`flex-1 py-2 rounded-lg text-xs border transition-all ${relative.hangyeolPos === 'first'
                                                        ? 'bg-stone-800 text-white border-stone-800'
                                                        : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'
                                                        }`}
                                                >
                                                    첫 글자
                                                </button>
                                                <button
                                                    onClick={() => updateRelative(index, 'hangyeolPos', 'last')}
                                                    className={`flex-1 py-2 rounded-lg text-xs border transition-all ${relative.hangyeolPos === 'last'
                                                        ? 'bg-stone-800 text-white border-stone-800'
                                                        : 'bg-white text-stone-500 border-stone-200 hover:border-stone-400'
                                                        }`}
                                                >
                                                    끝 글자
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}

                            <button
                                onClick={addRelative}
                                className="w-full py-4 rounded-2xl border-2 border-dashed border-stone-200 text-stone-500 hover:border-stone-400 hover:text-stone-600 transition-all flex items-center justify-center gap-2 font-medium"
                            >
                                <Plus className="w-5 h-5" /> 가족 정보 추가하기
                            </button>
                        </div>

                        <div className="mt-10 flex justify-between">
                            <button onClick={prevStep} className="text-stone-400 hover:text-stone-600 flex items-center gap-1">
                                <ChevronLeft className="w-4 h-4" /> 뒤로
                            </button>
                            <button
                                onClick={handleSearch}
                                disabled={relatives.every(r => !r.name) || loading}
                                className="bg-stone-800 text-white px-6 py-3 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-700 transition-colors flex items-center gap-2"
                            >
                                {loading ? '검색 중...' : <><Search className="w-4 h-4" /> 결과 보기</>}
                            </button>
                        </div>
                    </motion.div>
                )}

                {step === 3 && (
                    <motion.div
                        key="step3"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                    >
                        <div className="text-center mb-8">
                            <h2 className="text-2xl font-bold text-stone-800 mb-2">검색 결과</h2>
                            <p className="text-stone-500">
                                {results.length}개의 가능한 파를 찾았습니다.
                            </p>
                        </div>

                        <div className="space-y-4">
                            {results.length > 0 ? (
                                results.map((result, idx) => (
                                    <ResultCard key={idx} result={result} index={idx} />
                                ))
                            ) : (
                                <div className="text-center py-12 bg-stone-50 rounded-2xl">
                                    <p className="text-stone-500 mb-4">일치하는 정보를 찾을 수 없습니다.</p>
                                    <p className="text-sm text-stone-400">
                                        입력하신 정보가 정확한지 확인해주시거나,<br />
                                        아직 데이터베이스에 등록되지 않은 파 일 수 있습니다.
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="mt-10 text-center">
                            <button
                                onClick={reset}
                                className="text-stone-500 hover:text-stone-800 font-medium underline underline-offset-4"
                            >
                                처음으로 돌아가기
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
