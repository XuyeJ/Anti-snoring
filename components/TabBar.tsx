import React from 'react';
import { LayoutList, Moon, BarChart2 } from 'lucide-react';

interface TabBarProps {
  currentTab: string;
  onTabChange: (tab: 'exercise' | 'sleep' | 'insights') => void;
}

export const TabBar: React.FC<TabBarProps> = ({ currentTab, onTabChange }) => {
  const getButtonClass = (tab: string) => {
    const base = "flex flex-col items-center justify-center w-full py-2 transition-all duration-300";
    return currentTab === tab 
      ? `${base} text-emerald-600 scale-105` 
      : `${base} text-gray-300 hover:text-gray-400`;
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 z-50 h-20 flex pb-4 shadow-[0_-5px_20px_rgba(0,0,0,0.02)]">
      <button className={getButtonClass('exercise')} onClick={() => onTabChange('exercise')}>
        <div className={`p-1 rounded-xl mb-1 transition-colors ${currentTab === 'exercise' ? 'bg-emerald-50' : ''}`}>
           <LayoutList size={24} strokeWidth={currentTab === 'exercise' ? 2.5 : 2} />
        </div>
        <span className="text-[10px] font-bold tracking-wide">Exercise</span>
      </button>
      <button className={getButtonClass('sleep')} onClick={() => onTabChange('sleep')}>
         <div className={`p-1 rounded-xl mb-1 transition-colors ${currentTab === 'sleep' ? 'bg-emerald-50' : ''}`}>
           <Moon size={24} strokeWidth={currentTab === 'sleep' ? 2.5 : 2} />
        </div>
        <span className="text-[10px] font-bold tracking-wide">Sleep</span>
      </button>
      <button className={getButtonClass('insights')} onClick={() => onTabChange('insights')}>
         <div className={`p-1 rounded-xl mb-1 transition-colors ${currentTab === 'insights' ? 'bg-emerald-50' : ''}`}>
           <BarChart2 size={24} strokeWidth={currentTab === 'insights' ? 2.5 : 2} />
        </div>
        <span className="text-[10px] font-bold tracking-wide">Insights</span>
      </button>
    </div>
  );
};