import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storage';
import { ExerciseSession, DailySleepLog, NightAwakening, CompletionLevel, SideSleepStatus } from '../types';

export const InsightsScreen: React.FC = () => {
  // 0 represents "Today" (Day filter)
  const [filterDays, setFilterDays] = useState<0 | 7 | 30 | 365>(7);
  const [stats, setStats] = useState({
    totalSessions: 0,
    avgCompletion: 0,
    sideSleepPct: 0,
    avgAwakenings: 0
  });

  useEffect(() => {
    calculateStats();
  }, [filterDays]);

  const calculateStats = () => {
    const now = new Date();
    const cutoff = new Date();

    if (filterDays === 0) {
      cutoff.setHours(0, 0, 0, 0);
    } else {
      cutoff.setDate(now.getDate() - filterDays);
    }

    const sessions = StorageService.getSessions().filter(s => new Date(s.startDateTime) >= cutoff);
    const logs = StorageService.getSleepLogs().filter(l => new Date(l.date) >= cutoff);
    const awakenings = StorageService.getAwakenings().filter(a => new Date(a.date) >= cutoff);

    // 1. Total Sessions
    const totalSessions = sessions.length;

    // 2. Avg Completion
    const levelScore = {
      [CompletionLevel.FULL]: 100,
      [CompletionLevel.HIGH]: 75,
      [CompletionLevel.HALF]: 50,
      [CompletionLevel.LOW]: 25,
      [CompletionLevel.ABANDONED]: 0
    };
    
    const completionSum = sessions.reduce((acc, curr) => acc + (levelScore[curr.completedLevel] || 0), 0);
    const avgCompletion = totalSessions > 0 ? Math.round(completionSum / totalSessions) : 0;

    // 3. Side Sleep %
    const sideSleepLogs = logs.filter(l => l.sideSleepStatus === SideSleepStatus.YES);
    const sideSleepPct = logs.length > 0 ? Math.round((sideSleepLogs.length / logs.length) * 100) : 0;

    // 4. Avg Awakenings
    const divisor = logs.length > 0 ? logs.length : 1;
    const avgAwakenings = logs.length > 0 ? (awakenings.length / divisor).toFixed(1) : "0";

    setStats({
      totalSessions,
      avgCompletion,
      sideSleepPct,
      avgAwakenings: parseFloat(avgAwakenings)
    });
  };

  const FilterButton = ({ days, label }: { days: 0 | 7 | 30 | 365, label: string }) => (
    <button 
      onClick={() => setFilterDays(days)}
      className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${filterDays === days ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="h-[calc(100vh-64px)] bg-emerald-50 p-6 overflow-y-auto pb-24">
       <h1 className="text-4xl font-black text-emerald-900 mb-8 tracking-tight">Insights</h1>
       
       {/* Filter Toggle */}
       <div className="bg-gray-100 p-1.5 rounded-2xl flex mb-10 mx-auto shadow-inner">
         <FilterButton days={0} label="Day" />
         <FilterButton days={7} label="Week" />
         <FilterButton days={30} label="Month" />
         <FilterButton days={365} label="Year" />
       </div>

       {/* Stats Grid */}
       <div className="grid grid-cols-2 gap-4 mx-auto">
          {/* Total Sessions */}
          <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50 flex flex-col items-center text-center justify-center aspect-square">
             <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Sessions</span>
             <span className="text-5xl font-black text-emerald-500 tracking-tighter">{stats.totalSessions}</span>
          </div>

          {/* Avg Completion */}
          <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50 flex flex-col items-center text-center justify-center aspect-square">
             <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Completion</span>
             <div className="flex items-baseline">
                <span className={`text-5xl font-black tracking-tighter ${stats.avgCompletion >= 75 ? 'text-emerald-500' : 'text-orange-400'}`}>
                  {stats.avgCompletion}
                </span>
                <span className="text-xl font-black text-gray-300 ml-1">%</span>
             </div>
          </div>

          {/* Side Sleep */}
          <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50 flex flex-col items-center text-center justify-center aspect-square">
             <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Side Sleep</span>
             <div className="flex items-baseline">
                <span className="text-5xl font-black text-blue-500 tracking-tighter">
                  {stats.sideSleepPct}
                </span>
                <span className="text-xl font-black text-gray-300 ml-1">%</span>
             </div>
          </div>

           {/* Awakenings */}
           <div className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50 flex flex-col items-center text-center justify-center aspect-square">
             <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-2">Awakenings</span>
             <span className="text-5xl font-black text-rose-400 tracking-tighter">{stats.avgAwakenings}</span>
             <span className="text-[9px] font-black text-gray-300 uppercase mt-2 tracking-wide">Per Night</span>
          </div>
       </div>

       <div className="mt-12 text-center text-gray-400 text-xs max-w-xs mx-auto font-medium">
         <p>Statistics for {filterDays === 0 ? "Today" : `the last ${filterDays} days`}.</p>
         <p className="mt-1 opacity-50">Keep up the good work!</p>
       </div>
    </div>
  );
};