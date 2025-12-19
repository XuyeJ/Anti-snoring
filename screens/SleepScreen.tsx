import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Moon, AlertCircle, ChevronLeft, ChevronRight, BedDouble } from 'lucide-react';
import { StorageService } from '../services/storage';
import { DailySleepLog, NightAwakening, SideSleepStatus, AwakeningReason } from '../types';
import { REASONS_LIST, SLEEP_METHODS } from '../constants';

export const SleepScreen: React.FC = () => {
  const [date, setDate] = useState(new Date());
  const [log, setLog] = useState<DailySleepLog | null>(null);
  const [awakenings, setAwakenings] = useState<NightAwakening[]>([]);
  const [showAwakeningForm, setShowAwakeningForm] = useState(false);
  
  // Awakening Form State
  const [awTime, setAwTime] = useState('02:00');
  const [awReason, setAwReason] = useState<AwakeningReason>(AwakeningReason.BATHROOM);
  const [awNote, setAwNote] = useState('');

  const dateStr = date.toISOString().split('T')[0];

  useEffect(() => {
    loadData();
  }, [dateStr]);

  const loadData = () => {
    const logs = StorageService.getSleepLogs();
    const currentLog = logs.find(l => l.date === dateStr);
    
    setLog(currentLog || {
      date: dateStr,
      sideSleepStatus: SideSleepStatus.UNSURE,
      method: '',
      note: ''
    });

    const allAwakenings = StorageService.getAwakenings();
    setAwakenings(allAwakenings.filter(a => a.date === dateStr));
  };

  const saveLog = (updates: Partial<DailySleepLog>) => {
    if (!log) return;
    const newLog = { ...log, ...updates };
    setLog(newLog);
    StorageService.saveSleepLog(newLog);
  };

  const handleAddAwakening = () => {
    const newAwakening: NightAwakening = {
      id: crypto.randomUUID(),
      date: dateStr,
      timeHHmm: awTime,
      reason: awReason,
      note: awNote
    };
    StorageService.saveAwakening(newAwakening);
    setAwakenings(prev => [...prev, newAwakening].sort((a,b) => a.timeHHmm.localeCompare(b.timeHHmm)));
    setShowAwakeningForm(false);
    setAwNote('');
    setAwReason(AwakeningReason.BATHROOM);
  };

  const deleteAwakening = (id: string) => {
    StorageService.deleteAwakening(id);
    setAwakenings(prev => prev.filter(a => a.id !== id));
  };

  const shiftDate = (days: number) => {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + days);
    setDate(newDate);
  };

  return (
    <div className="h-[calc(100vh-64px)] overflow-y-auto bg-emerald-50 pb-24">
      {/* Date Header */}
      <div className="bg-white p-4 shadow-sm flex items-center justify-between sticky top-0 z-10 rounded-b-3xl">
        <button onClick={() => shiftDate(-1)} className="p-3 bg-gray-50 rounded-full hover:bg-gray-100 transition-colors"><ChevronLeft size={20} className="text-gray-600"/></button>
        <div className="font-black text-xl text-gray-800 tracking-tight">
          {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
        <button onClick={() => shiftDate(1)} className="p-3 bg-gray-50 rounded-full hover:bg-gray-100 transition-colors"><ChevronRight size={20} className="text-gray-600"/></button>
      </div>

      <div className="p-6 space-y-6 max-w-lg mx-auto">
        
        {/* Side Sleep Check-in */}
        <section className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50">
          <div className="flex items-center gap-3 mb-6">
             <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
               <BedDouble size={24} />
             </div>
             <h3 className="text-xl font-extrabold text-gray-800">Side Sleep Check</h3>
          </div>
          
          <div className="mb-6">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-3">Did you sleep on your side?</label>
            <div className="grid grid-cols-3 gap-3">
              {[SideSleepStatus.YES, SideSleepStatus.NO, SideSleepStatus.UNSURE].map(status => (
                <button
                  key={status}
                  onClick={() => saveLog({ sideSleepStatus: status })}
                  className={`py-3 rounded-2xl text-sm font-bold border-2 transition-all ${
                    log?.sideSleepStatus === status 
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md transform scale-[1.02]' 
                    : 'bg-white text-gray-500 border-gray-100 hover:border-emerald-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Method Used</label>
            <select
              className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20"
              value={log?.method || ''}
              onChange={(e) => saveLog({ method: e.target.value })}
            >
              <option value="">Select a method...</option>
              {SLEEP_METHODS.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
             <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Note</label>
             <textarea 
               placeholder="How was your sleep quality?"
               className="w-full p-4 bg-gray-50 border-none rounded-2xl text-sm h-24 resize-none focus:ring-2 focus:ring-emerald-500/20 placeholder-gray-300"
               value={log?.note || ''}
               onChange={(e) => saveLog({ note: e.target.value })}
             />
          </div>
        </section>

        {/* Awakenings */}
        <section className="bg-white p-6 rounded-[2rem] shadow-lg shadow-emerald-100/50">
           <div className="flex items-center justify-between mb-6">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-xl text-orange-500">
                  <AlertCircle size={24} />
                </div>
                <h3 className="text-xl font-extrabold text-gray-800">Awakenings</h3>
             </div>
             <button 
               onClick={() => setShowAwakeningForm(true)}
               className="p-3 bg-gray-50 text-emerald-600 rounded-full hover:bg-emerald-50 transition-colors"
             >
               <Plus size={20} strokeWidth={3} />
             </button>
           </div>

           {awakenings.length === 0 ? (
             <div className="text-center py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
               <div className="text-gray-300 text-sm font-bold">No awakenings recorded</div>
             </div>
           ) : (
             <div className="space-y-3">
               {awakenings.map(item => (
                 <div key={item.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 group">
                    <div className="bg-white px-3 py-1.5 rounded-lg text-xs font-black text-gray-700 shadow-sm border border-gray-100">
                      {item.timeHHmm}
                    </div>
                    <div className="flex-1 pt-0.5">
                       <div className="font-bold text-gray-800 text-sm">{item.reason}</div>
                       {item.note && <div className="text-gray-500 text-xs mt-1">{item.note}</div>}
                    </div>
                    <button 
                      onClick={() => deleteAwakening(item.id)}
                      className="text-gray-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                 </div>
               ))}
             </div>
           )}
        </section>

        {/* Add Awakening Dialog/Form */}
        {showAwakeningForm && (
          <div className="fixed inset-0 bg-emerald-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl">
              <h3 className="text-2xl font-black text-gray-800 mb-6">Add Awakening</h3>
              
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-400 mb-2">Time</label>
                  <input 
                    type="time" 
                    value={awTime}
                    onChange={(e) => setAwTime(e.target.value)}
                    className="w-full p-4 border-none rounded-2xl bg-gray-50 font-bold text-lg focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-400 mb-2">Reason</label>
                  <select 
                    value={awReason}
                    onChange={(e) => setAwReason(e.target.value as AwakeningReason)}
                    className="w-full p-4 border-none rounded-2xl bg-gray-50 font-medium focus:ring-2 focus:ring-emerald-500/20"
                  >
                    {REASONS_LIST.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                <div>
                   <label className="block text-xs font-bold uppercase text-gray-400 mb-2">Note (Optional)</label>
                   <input 
                     type="text"
                     value={awNote}
                     onChange={(e) => setAwNote(e.target.value)}
                     className="w-full p-4 border-none rounded-2xl bg-gray-50 focus:ring-2 focus:ring-emerald-500/20"
                   />
                </div>
              </div>

              <div className="flex gap-4 mt-8">
                <button 
                  onClick={() => setShowAwakeningForm(false)}
                  className="flex-1 py-4 bg-gray-100 font-bold text-gray-500 rounded-2xl hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleAddAwakening}
                  className="flex-1 py-4 bg-emerald-600 font-bold text-white rounded-2xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-colors"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};