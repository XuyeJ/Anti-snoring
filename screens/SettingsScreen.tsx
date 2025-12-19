import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Volume2, Mic, Activity, Zap, Play } from 'lucide-react';
import { StorageService } from '../services/storage';
import { AppSettings, StepTransitionMode, ExerciseMode } from '../types';
import { getAvailableVoices } from '../services/tts';
import { playTick } from '../services/audio';

interface SettingsScreenProps {
  onClose: () => void;
  onSettingsChanged: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onClose, onSettingsChanged }) => {
  const [settings, setSettings] = useState<AppSettings>(StorageService.getSettings());
  const [copied, setCopied] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    getAvailableVoices().then(setVoices);
  }, []);

  const handleSave = () => {
    StorageService.saveSettings(settings);
    onSettingsChanged();
    onClose();
  };

  const handleExport = () => {
    const json = StorageService.exportAllData();
    navigator.clipboard.writeText(json).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const testSound = () => {
    playTick(settings.soundVolume);
  };

  const voicesCN = voices.filter(v => v.lang.includes('zh') || v.lang.includes('CN'));
  const voicesEN = voices.filter(v => v.lang.includes('en'));

  return (
    <div className="fixed inset-0 bg-emerald-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-[2rem] w-full max-w-md max-h-[85vh] overflow-hidden flex flex-col shadow-2xl">
        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-white">
          <h2 className="text-2xl font-black text-gray-800 tracking-tight">Settings</h2>
          <button onClick={onClose} className="p-2 bg-gray-50 text-gray-400 hover:bg-gray-100 hover:text-gray-600 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-10 flex-1 overflow-y-auto no-scrollbar">
          
          {/* Section: Mode */}
          <section>
            <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Zap size={14}/> Exercise Mode
             </h3>
             
             {/* Mode Toggle */}
             <div className="flex bg-gray-100 p-1.5 rounded-2xl mb-6">
                 <button 
                   onClick={() => setSettings({...settings, exerciseMode: ExerciseMode.STANDARD})}
                   className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${settings.exerciseMode === ExerciseMode.STANDARD ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-400'}`}
                 >
                   Standard
                 </button>
                 <button 
                   onClick={() => setSettings({...settings, exerciseMode: ExerciseMode.WORKOUT})}
                   className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${settings.exerciseMode === ExerciseMode.WORKOUT ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-400'}`}
                 >
                   Circuit
                 </button>
              </div>

              {/* Workout Config */}
              {settings.exerciseMode === ExerciseMode.WORKOUT && (
                <div className="bg-emerald-50/50 p-6 rounded-3xl space-y-6 border border-emerald-100">
                  <div>
                    <div className="flex justify-between mb-3">
                       <span className="text-xs font-bold text-emerald-800 uppercase">Work</span>
                       <span className="text-xs font-bold text-emerald-600 bg-white px-2 py-1 rounded-lg shadow-sm">{settings.workoutConfig.workSeconds}s</span>
                    </div>
                    <input 
                      type="range" min="10" max="60" step="5"
                      value={settings.workoutConfig.workSeconds}
                      onChange={(e) => setSettings({...settings, workoutConfig: {...settings.workoutConfig, workSeconds: parseInt(e.target.value)}})}
                      className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-3">
                       <span className="text-xs font-bold text-emerald-800 uppercase">Rest</span>
                       <span className="text-xs font-bold text-emerald-600 bg-white px-2 py-1 rounded-lg shadow-sm">{settings.workoutConfig.restSeconds}s</span>
                    </div>
                    <input 
                      type="range" min="5" max="30" step="5"
                      value={settings.workoutConfig.restSeconds}
                      onChange={(e) => setSettings({...settings, workoutConfig: {...settings.workoutConfig, restSeconds: parseInt(e.target.value)}})}
                      className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-3">
                       <span className="text-xs font-bold text-emerald-800 uppercase">Rounds</span>
                       <span className="text-xs font-bold text-emerald-600 bg-white px-2 py-1 rounded-lg shadow-sm">{settings.workoutConfig.rounds}</span>
                    </div>
                    <input 
                      type="range" min="1" max="5" step="1"
                      value={settings.workoutConfig.rounds}
                      onChange={(e) => setSettings({...settings, workoutConfig: {...settings.workoutConfig, rounds: parseInt(e.target.value)}})}
                      className="w-full h-2 bg-emerald-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                  </div>
                </div>
              )}
          </section>

          {/* Section: Guidance */}
          <section>
             <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Mic size={14}/> Voice Guidance
             </h3>
             
             {/* Auto-play */}
             <div className="flex items-center justify-between mb-6">
              <div>
                <div className="font-bold text-gray-800 text-sm">Auto-play Voice</div>
                <div className="text-xs text-gray-400 mt-0.5">Start instructions automatically</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={settings.autoPlayVoice}
                  onChange={(e) => setSettings({...settings, autoPlayVoice: e.target.checked})}
                />
                <div className="w-12 h-7 bg-gray-200 rounded-full peer peer-checked:bg-emerald-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-sm"></div>
              </label>
            </div>

            {/* Transition Mode */}
            <div className="mb-4">
              <div className="font-bold text-gray-800 text-sm mb-3">Step Transition</div>
              <div className="flex bg-gray-100 p-1.5 rounded-2xl">
                 <button 
                   onClick={() => setSettings({...settings, stepTransitionMode: StepTransitionMode.MANUAL})}
                   className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${settings.stepTransitionMode === StepTransitionMode.MANUAL ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-400'}`}
                 >
                   Manual
                 </button>
                 <button 
                   onClick={() => setSettings({...settings, stepTransitionMode: StepTransitionMode.AUTO})}
                   className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${settings.stepTransitionMode === StepTransitionMode.AUTO ? 'bg-white shadow-sm text-emerald-700' : 'text-gray-400'}`}
                 >
                   Auto (2s)
                 </button>
              </div>
            </div>
          </section>

          {/* Section: Audio Options */}
          <section>
             <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Volume2 size={14}/> Sound & Audio
             </h3>

             {/* Countdown Tick Toggle */}
             <div className="flex items-center justify-between mb-6">
              <div>
                <div className="font-bold text-gray-800 text-sm">Countdown Tick</div>
                <div className="text-xs text-gray-400 mt-0.5">Play sound during countdown</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={settings.countdownSound}
                  onChange={(e) => setSettings({...settings, countdownSound: e.target.checked})}
                />
                <div className="w-12 h-7 bg-gray-200 rounded-full peer peer-checked:bg-emerald-500 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all after:shadow-sm"></div>
              </label>
            </div>

            {/* Tick Volume */}
            <div className="mb-6">
              <div className="flex justify-between mb-3 items-center">
                <div className="font-bold text-gray-800 text-sm">Tick Volume</div>
                <button onClick={testSound} className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full flex items-center gap-1 hover:bg-emerald-100 transition-colors">
                  <Play size={10} fill="currentColor"/> Test
                </button>
              </div>
              <input 
                type="range" min="0.0" max="1.0" step="0.1" 
                value={settings.soundVolume}
                onChange={(e) => setSettings({...settings, soundVolume: parseFloat(e.target.value)})}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

             {/* Rate */}
             <div className="mb-6">
              <div className="flex justify-between mb-3">
                <div className="font-bold text-gray-800 text-sm">Voice Speed</div>
                <div className="text-gray-400 text-xs font-bold bg-gray-100 px-2 py-1 rounded-lg">{settings.speechRate.toFixed(1)}x</div>
              </div>
              <input 
                type="range" min="0.5" max="2.0" step="0.1" 
                value={settings.speechRate}
                onChange={(e) => setSettings({...settings, speechRate: parseFloat(e.target.value)})}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Pitch */}
            <div className="mb-6">
              <div className="flex justify-between mb-3">
                <div className="font-bold text-gray-800 text-sm">Voice Pitch</div>
                <div className="text-gray-400 text-xs font-bold bg-gray-100 px-2 py-1 rounded-lg">{settings.speechPitch.toFixed(1)}</div>
              </div>
              <input 
                type="range" min="0.5" max="2.0" step="0.1" 
                value={settings.speechPitch}
                onChange={(e) => setSettings({...settings, speechPitch: parseFloat(e.target.value)})}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
            </div>

            {/* Voices Selection */}
            <div className="space-y-4 mb-6">
               <div>
                 <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">Chinese Voice</label>
                 <select 
                   className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                   value={settings.voiceURI_CN || ''}
                   onChange={(e) => setSettings({...settings, voiceURI_CN: e.target.value || null})}
                 >
                   <option value="">Default System Voice</option>
                   {voicesCN.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
                 </select>
               </div>
               <div>
                 <label className="block text-xs font-bold text-gray-400 mb-2 uppercase">English Voice</label>
                 <select 
                   className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                   value={settings.voiceURI_EN || ''}
                   onChange={(e) => setSettings({...settings, voiceURI_EN: e.target.value || null})}
                 >
                   <option value="">Default System Voice</option>
                   {voicesEN.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
                 </select>
               </div>
            </div>

          </section>

          <div className="pt-6 border-t border-gray-100">
            <button 
              onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 py-4 border-2 border-gray-100 rounded-2xl text-gray-600 font-bold hover:bg-gray-50 active:bg-gray-100 transition-colors"
            >
              {copied ? <Check size={20} className="text-green-600"/> : <Copy size={20} />}
              {copied ? "Copied" : "Export Data"}
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <button 
            onClick={handleSave}
            className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-all active:scale-[0.98]"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};