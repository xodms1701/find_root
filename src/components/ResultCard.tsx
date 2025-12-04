import React from 'react';
import { SearchResult } from '@/utils/search';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';

interface ResultCardProps {
    result: SearchResult;
    index: number;
}

export default function ResultCard({ result, index }: ResultCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-stone-100 hover:shadow-md transition-shadow"
        >
            <div className="flex items-start justify-between mb-4">
                <div>
                    <h3 className="text-xl font-bold text-stone-800">{result.branchName}</h3>
                    <p className="text-stone-500 text-sm mt-1">{result.description || '상세 설명이 없습니다.'}</p>
                </div>
                <div className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    일치 가능성 높음
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-stone-50 rounded-xl p-4">
                <div>
                    <p className="text-xs text-stone-400 mb-1">매칭된 항렬자</p>
                    <p className="font-semibold text-stone-700 text-lg">"{result.matchedCharacter}"</p>
                </div>
                <div>
                    <p className="text-xs text-stone-400 mb-1">친척 세대</p>
                    <p className="font-semibold text-stone-700 text-lg">{result.relativeGeneration}세</p>
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-stone-100">
                <p className="text-center text-stone-600">
                    당신은 <span className="font-bold text-stone-900 text-lg">{result.userGeneration}세</span>일 가능성이 높습니다.
                </p>
            </div>
        </motion.div>
    );
}
