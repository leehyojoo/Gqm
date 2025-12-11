import React from 'react';
import { Sparkles } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="w-full py-6 px-4 flex justify-center items-center">
      <div className="flex items-center gap-2 text-indigo-600">
        <Sparkles className="w-6 h-6" />
        <h1 className="text-2xl font-bold tracking-tight">퀴즈</h1>
      </div>
    </header>
  );
};