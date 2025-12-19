import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { TabBar } from './components/TabBar';
import { ExerciseScreen } from './screens/ExerciseScreen';
import { SleepScreen } from './screens/SleepScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { SettingsScreen } from './screens/SettingsScreen';

type Tab = 'exercise' | 'sleep' | 'insights';

export default function App() {
  const [currentTab, setCurrentTab] = useState<Tab>('exercise');
  const [showSettings, setShowSettings] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleSettingsChanged = () => {
    // Force re-render of components that might depend on settings or trigger data refresh
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans pb-16">
      {/* Top Bar for Global Controls (Settings) */}
      <div className="fixed top-0 right-0 p-4 z-40">
        <button 
          onClick={() => setShowSettings(true)}
          className="p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-sm border border-gray-200 text-gray-600 hover:text-blue-600 transition-colors"
        >
          <Settings size={24} />
        </button>
      </div>

      <main className="max-w-2xl mx-auto bg-white min-h-screen shadow-2xl overflow-hidden relative">
        {currentTab === 'exercise' && <ExerciseScreen key={`ex-${refreshTrigger}`} />}
        {currentTab === 'sleep' && <SleepScreen key={`sl-${refreshTrigger}`} />}
        {currentTab === 'insights' && <InsightsScreen key={`in-${refreshTrigger}`} />}
      </main>

      <TabBar currentTab={currentTab} onTabChange={setCurrentTab} />

      {showSettings && (
        <SettingsScreen 
          onClose={() => setShowSettings(false)} 
          onSettingsChanged={handleSettingsChanged} 
        />
      )}
    </div>
  );
}