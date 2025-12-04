import React from 'react';
import Link from 'next/link';
import { TreeDeciduous } from 'lucide-react';

interface LayoutProps {
    children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
    return (
        <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 font-sans">
            <header className="w-full py-4 px-6 border-b border-stone-200 bg-white/80 backdrop-blur-md sticky top-0 z-50">
                <div className="max-w-3xl mx-auto flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="p-2 bg-stone-100 rounded-lg group-hover:bg-stone-200 transition-colors">
                            <TreeDeciduous className="w-6 h-6 text-stone-600" />
                        </div>
                        <span className="text-xl font-bold tracking-tight text-stone-800">뿌리 찾기</span>
                    </Link>
                    <nav>
                        {/* Future nav items can go here */}
                    </nav>
                </div>
            </header>

            <main className="flex-1 w-full max-w-3xl mx-auto p-6">
                {children}
            </main>

            <footer className="py-8 text-center text-stone-400 text-sm border-t border-stone-200 mt-auto">
                <p>© 2024 뿌리 찾기. All rights reserved.</p>
                <p className="mt-1">나의 뿌리를 찾아 떠나는 여정</p>
            </footer>
        </div>
    );
}
