import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Smile, RefreshCw, X } from 'lucide-react';
import { EXERCISE_STEPS, WORKOUT_SCRIPTS } from '../constants';
import { ExerciseSession, CompletionLevel, StepTransitionMode, ExerciseMode } from '../types';
import { StorageService } from '../services/storage';
import { speakText, stopSpeaking } from '../services/tts';
import { playTick } from '../services/audio';

// --- Types for Internal Timeline Logic ---
type PhaseType = 'work' | 'rest' | 'relaxation';

interface TimelineItem {
  id: string; // unique ID
  stepId: number; // Links back to EXERCISE_STEPS
  type: PhaseType;
  title: string;
  duration: number;
  roundIndex: number; // 0 for standard/relaxation, 1-N for workout rounds
  totalRounds: number;
  voiceCN: string;
  voiceEN: string;
  introCN?: string; // Optional intro voice (e.g. "Starting Round 2")
  introEN?: string;
  isActiveStep: boolean; // True if it counts towards completion stats
  nextStepTitle?: string; // For preview during rest
}

// Visual components
const ProgressBar = ({ current, total }: { current: number; total: number }) => (
  <div className="w-full bg-emerald-100 h-2 rounded-full mb-6 overflow-hidden">
    <div 
      className="bg-emerald-500 h-2 rounded-full transition-all duration-500 ease-out"
      style={{ width: `${((current) / total) * 100}%` }}
    />
  </div>
);

export const ExerciseScreen: React.FC = () => {
  // --- State ---
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isWaitingForManualNext, setIsWaitingForManualNext] = useState(false); 
  
  // Timeline State
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [cursor, setCursor] = useState(0); // Index in timeline
  
  const [timeLeft, setTimeLeft] = useState(0);
  const [sessionStart, setSessionStart] = useState<string | null>(null);
  
  // Accumulated times for stats
  const [accumulatedWork, setAccumulatedWork] = useState(0);
  const [accumulatedRest, setAccumulatedRest] = useState(0);
  const [accumulatedRelax, setAccumulatedRelax] = useState(0);

  const [showCompletion, setShowCompletion] = useState(false);
  const [completionNote, setCompletionNote] = useState('');
  
  // Settings & Overrides
  const [settings, setSettings] = useState(StorageService.getSettings());
  const [localTransitionMode, setLocalTransitionMode] = useState<StepTransitionMode>(settings.stepTransitionMode);
  const [localMode, setLocalMode] = useState<ExerciseMode>(settings.exerciseMode);

  // Phase Control
  const [isSpeaking, setIsSpeaking] = useState(true); // "Instruction/Speaking" phase vs "Counting" phase

  // Refs
  const timerRef = useRef<number | null>(null);
  const voiceSequenceRef = useRef<{ cancelled: boolean }>({ cancelled: false });
  const hasSpokenDone = useRef(false);

  // --- Helpers ---
  const currentItem = timeline[cursor];

  const haptic = () => {
    if (navigator.vibrate) navigator.vibrate(20);
  };

  // --- Timeline Generation ---
  const generateTimeline = (mode: ExerciseMode): TimelineItem[] => {
    const items: TimelineItem[] = [];
    
    if (mode === ExerciseMode.STANDARD) {
      // STANDARD MODE
      EXERCISE_STEPS.forEach((step, idx) => {
        items.push({
          id: `std-${idx}`,
          stepId: step.stepId,
          type: 'work',
          title: step.title,
          duration: step.durationSeconds,
          roundIndex: 0,
          totalRounds: 0,
          voiceCN: step.voiceScriptCN,
          voiceEN: step.voiceScriptEN,
          isActiveStep: true,
        });
      });
    } else {
      // WORKOUT MODE (CIRCUIT)
      const activeSteps = EXERCISE_STEPS.slice(0, -1); // 1-7
      const relaxStep = EXERCISE_STEPS[EXERCISE_STEPS.length - 1]; // 8
      
      const totalRounds = 3; 

      for (let r = 1; r <= totalRounds; r++) {
        activeSteps.forEach((step, idx) => {
          let nextTitle = "";
          if (idx < activeSteps.length - 1) {
             nextTitle = activeSteps[idx + 1].title;
          } else if (r < totalRounds) {
             nextTitle = activeSteps[0].title;
          } else {
             nextTitle = "Relaxation Breathing";
          }

          let introCN, introEN;
          if (idx === 0 && r > 1) {
             introCN = WORKOUT_SCRIPTS.ROUND_START_CN(r);
             introEN = WORKOUT_SCRIPTS.ROUND_START_EN(r);
          }

          // WORK ITEM (20s)
          items.push({
            id: `rnd-${r}-step-${step.stepId}-work`,
            stepId: step.stepId,
            type: 'work',
            title: step.title,
            duration: 20, 
            roundIndex: r,
            totalRounds: totalRounds,
            voiceCN: step.voiceScriptCN,
            voiceEN: step.voiceScriptEN,
            introCN,
            introEN,
            isActiveStep: true,
          });

          // REST ITEM (10s)
          items.push({
             id: `rnd-${r}-step-${step.stepId}-rest`,
             stepId: step.stepId, 
             type: 'rest',
             title: "Rest",
             duration: 10,
             roundIndex: r,
             totalRounds: totalRounds,
             voiceCN: WORKOUT_SCRIPTS.REST_CN,
             voiceEN: WORKOUT_SCRIPTS.REST_EN,
             isActiveStep: false,
             nextStepTitle: nextTitle,
          });
        });
      }

      // RELAXATION ITEM (60s)
      items.push({
        id: 'final-relax',
        stepId: relaxStep.stepId,
        type: 'relaxation',
        title: relaxStep.title,
        duration: 60,
        roundIndex: 0,
        totalRounds: totalRounds,
        introCN: WORKOUT_SCRIPTS.TRANSITION_TO_RELAX_CN,
        introEN: WORKOUT_SCRIPTS.TRANSITION_TO_RELAX_EN,
        voiceCN: WORKOUT_SCRIPTS.RELAXATION_CN,
        voiceEN: WORKOUT_SCRIPTS.RELAXATION_EN,
        isActiveStep: true,
      });
    }
    return items;
  };

  // --- Session Logic ---

  const startSession = () => {
    haptic();
    const newTimeline = generateTimeline(localMode);
    setTimeline(newTimeline);
    setCursor(0);
    setSessionStart(new Date().toISOString());
    
    setAccumulatedWork(0);
    setAccumulatedRest(0);
    setAccumulatedRelax(0);

    setIsActive(true);
    setIsPaused(false);
    setIsWaitingForManualNext(false);
    
    resetStepState(newTimeline[0]);
  };

  const resetStepState = (item: TimelineItem) => {
    if (!item) return;
    hasSpokenDone.current = false;
    voiceSequenceRef.current.cancelled = true;
    stopSpeaking();
    setIsSpeaking(true); 
    setIsWaitingForManualNext(false);
    setTimeLeft(item.duration); 
  };

  const saveSession = (level: CompletionLevel) => {
    if (!sessionStart) return;
    
    const now = new Date();
    const start = new Date(sessionStart);
    const durationSec = Math.floor((now.getTime() - start.getTime()) / 1000);
    
    const activeStepsPerRound = EXERCISE_STEPS.length - 1; 
    
    let roundsCompleted = 0;
    if (localMode === ExerciseMode.WORKOUT) {
        const workItemsPassed = timeline.slice(0, cursor).filter(t => t.type === 'work').length;
        roundsCompleted = Math.floor(workItemsPassed / activeStepsPerRound);
    }

    const stepsCompletedCount = timeline.filter(t => t.isActiveStep && timeline.indexOf(t) < cursor).length;

    const newSession: ExerciseSession = {
      id: crypto.randomUUID(),
      startDateTime: sessionStart,
      endDateTime: now.toISOString(),
      completedLevel: level,
      stepsCompletedCount: stepsCompletedCount,
      note: completionNote,
      totalSeconds: durationSec,
      exerciseMode: localMode,
      roundsPlanned: localMode === ExerciseMode.WORKOUT ? 3 : undefined,
      roundsCompleted: localMode === ExerciseMode.WORKOUT ? roundsCompleted : undefined,
      workSeconds: localMode === ExerciseMode.WORKOUT ? 20 : undefined,
      restSeconds: localMode === ExerciseMode.WORKOUT ? 10 : undefined,
      relaxationSeconds: localMode === ExerciseMode.WORKOUT ? 60 : undefined,
      totalWorkSeconds: accumulatedWork,
      totalRestSeconds: accumulatedRest,
      totalRelaxSeconds: accumulatedRelax
    };
    StorageService.saveSession(newSession);
  };

  const handleNext = useCallback(() => {
    haptic();
    setIsWaitingForManualNext(false);

    if (currentItem) {
       if (currentItem.type === 'work') setAccumulatedWork(p => p + currentItem.duration);
       else if (currentItem.type === 'rest') setAccumulatedRest(p => p + currentItem.duration);
       else if (currentItem.type === 'relaxation') setAccumulatedRelax(p => p + currentItem.duration);
    }

    if (cursor < timeline.length - 1) {
      setCursor(prev => prev + 1);
    } else {
      setIsActive(false);
      setShowCompletion(true);
      speakText("Session complete. Awesome job!", 'en-US', settings.speechRate, settings.speechPitch, settings.voiceURI_EN);
    }
  }, [cursor, timeline, settings, currentItem]);

  const handlePrev = () => {
    haptic();
    setIsWaitingForManualNext(false);
    if (cursor > 0) {
      setCursor(prev => prev - 1);
    }
  };

  const toggleTransitionMode = () => {
    const newMode = localTransitionMode === StepTransitionMode.AUTO 
      ? StepTransitionMode.MANUAL 
      : StepTransitionMode.AUTO;
    setLocalTransitionMode(newMode);
    StorageService.saveSettings({ ...settings, stepTransitionMode: newMode });
  };
  
  const toggleExerciseMode = () => {
      if (isActive) return;
      const newMode = localMode === ExerciseMode.STANDARD ? ExerciseMode.WORKOUT : ExerciseMode.STANDARD;
      setLocalMode(newMode);
      StorageService.saveSettings({ ...settings, exerciseMode: newMode });
  };

  // --- Effects ---

  useEffect(() => {
    if (!isActive || !currentItem) return;
    resetStepState(currentItem);
  }, [cursor, isActive]);

  useEffect(() => {
    if (!isActive || !currentItem || !isSpeaking || isPaused || isWaitingForManualNext) return;

    const runSequence = async () => {
      voiceSequenceRef.current = { cancelled: false };
      const currentSeq = voiceSequenceRef.current;
      const { speechRate, speechPitch, voiceURI_CN, voiceURI_EN, autoPlayVoice } = settings;

      if (currentItem.introCN && currentItem.introEN) {
          await speakText(currentItem.introCN, 'zh-CN', speechRate, speechPitch, voiceURI_CN);
          if (currentSeq.cancelled || isPaused) return;
          await speakText(currentItem.introEN, 'en-US', speechRate, speechPitch, voiceURI_EN);
          if (currentSeq.cancelled || isPaused) return;
      }

      if (autoPlayVoice) {
        await speakText(currentItem.voiceCN, 'zh-CN', speechRate, speechPitch, voiceURI_CN);
        if (currentSeq.cancelled || isPaused) return;

        if (currentItem.type !== 'rest') {
           await new Promise(r => setTimeout(r, 1000));
           if (currentSeq.cancelled || isPaused) return;
        }

        await speakText(currentItem.voiceEN, 'en-US', speechRate, speechPitch, voiceURI_EN);
        if (currentSeq.cancelled || isPaused) return;
      }

      setIsSpeaking(false);
    };

    runSequence();

    return () => {
      voiceSequenceRef.current.cancelled = true;
      stopSpeaking();
    };
  }, [cursor, isActive, isSpeaking, isPaused, settings, currentItem, localMode, timeline, isWaitingForManualNext]);

  useEffect(() => {
    if (isActive && !isPaused && !isSpeaking && !isWaitingForManualNext && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
           const newValue = prev - 1;
           // Tick Logic: Work(last 10s), Rest(last 3s), Relax(last 10s)
           if (settings.countdownSound) {
              let tickThreshold = 0;
              if (currentItem?.type === 'work') tickThreshold = 10;
              else if (currentItem?.type === 'rest') tickThreshold = 3;
              else if (currentItem?.type === 'relaxation') tickThreshold = 10;
              
              if (newValue <= tickThreshold && newValue > 0) {
                  playTick(settings.soundVolume);
              }
           }
           return newValue;
        });
      }, 1000);
    } else if (timeLeft === 0 && isActive && !isSpeaking && !isWaitingForManualNext) {
        if (!hasSpokenDone.current) {
            hasSpokenDone.current = true;
        }

        if (localTransitionMode === StepTransitionMode.AUTO) {
           const timeout = setTimeout(() => {
             handleNext();
           }, 2000); 
           return () => clearTimeout(timeout);
        } else {
           setIsWaitingForManualNext(true);
           if (timerRef.current) clearInterval(timerRef.current);
        }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, timeLeft, isSpeaking, localTransitionMode, handleNext, settings, currentItem, isWaitingForManualNext]);

  const togglePause = () => {
    haptic();
    if (isPaused) {
        setIsPaused(false);
    } else {
        setIsPaused(true);
        stopSpeaking();
        if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleReplayVoice = () => {
    haptic();
    resetStepState(currentItem);
    if (isPaused) setIsPaused(false);
  };

  const handleFinish = () => {
    saveSession(CompletionLevel.FULL);
    setShowCompletion(false);
    setIsActive(false);
    setCursor(0);
    setCompletionNote('');
  };

  const handleAbandon = () => {
      const pct = (cursor / timeline.length);
      let level = CompletionLevel.ABANDONED;
      if (pct >= 0.75) level = CompletionLevel.HIGH;
      else if (pct >= 0.5) level = CompletionLevel.HALF;
      else if (pct >= 0.25) level = CompletionLevel.LOW;

      saveSession(level);
      setIsActive(false);
      setCursor(0);
      setSessionStart(null);
  };

  // --- RENDER START ---
  if (!isActive && !showCompletion) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] p-6 bg-emerald-50">
        <div className="bg-white p-6 rounded-full shadow-lg shadow-emerald-100 mb-8 text-emerald-500">
           <Smile size={64} strokeWidth={1.5} />
        </div>
        <h1 className="text-4xl font-extrabold text-emerald-900 mb-2 tracking-tight">MyoCoach</h1>
        <p className="text-emerald-700 mb-10 text-center font-medium opacity-80">Daily practice for better sleep</p>
        
        {/* Mode Selector */}
        <div className="flex bg-white p-2 rounded-2xl shadow-sm mb-10 w-full max-w-sm">
             <button 
               onClick={() => setLocalMode(ExerciseMode.STANDARD)}
               className={`flex-1 py-4 rounded-xl text-sm font-bold transition-all ${localMode === ExerciseMode.STANDARD ? 'bg-emerald-100 text-emerald-800' : 'text-gray-400 hover:text-emerald-600'}`}
             >
               Standard
             </button>
             <button 
               onClick={() => setLocalMode(ExerciseMode.WORKOUT)}
               className={`flex-1 py-4 rounded-xl text-sm font-bold transition-all ${localMode === ExerciseMode.WORKOUT ? 'bg-emerald-100 text-emerald-800' : 'text-gray-400 hover:text-emerald-600'}`}
             >
               Workout
             </button>
        </div>

        <div className="w-full max-w-sm bg-white rounded-[2rem] p-8 flex flex-col items-center mb-8 shadow-xl shadow-emerald-100">
           {localMode === ExerciseMode.STANDARD ? (
             <>
                <div className="text-7xl font-black text-emerald-400 mb-2">{EXERCISE_STEPS.length}</div>
                <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">Steps</div>
                <div className="text-xs text-emerald-600/70 mt-2 font-medium">~6 Minutes</div>
             </>
           ) : (
             <>
                <div className="text-7xl font-black text-emerald-400 mb-2">3</div>
                <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">Rounds</div>
                <div className="text-xs text-emerald-600/70 mt-2 font-medium">Circuit (20s / 10s)</div>
             </>
           )}
        </div>

        <button 
          onClick={startSession}
          className="w-full max-w-sm bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl py-5 text-xl font-bold shadow-lg shadow-emerald-200 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
        >
          <Play fill="currentColor" /> Start {localMode === ExerciseMode.STANDARD ? "Routine" : "Circuit"}
        </button>
      </div>
    );
  }

  // --- RENDER COMPLETION ---
  if (showCompletion) {
    return (
      <div className="flex flex-col h-[calc(100vh-64px)] p-6 bg-emerald-50 overflow-y-auto">
        <div className="flex items-center justify-center mt-8 mb-6">
           <div className="bg-white p-4 rounded-full shadow-md text-yellow-400 animate-bounce">
             <Smile size={48} strokeWidth={2} />
           </div>
        </div>
        <h2 className="text-3xl font-bold text-emerald-900 mb-2 text-center">All Done!</h2>
        <p className="text-center text-emerald-700 mb-10 font-medium">You did great today.</p>
        
        {/* Workout Stats */}
        {localMode === ExerciseMode.WORKOUT && (
           <div className="grid grid-cols-3 gap-3 mb-8">
              <div className="bg-white p-4 rounded-2xl text-center shadow-sm">
                 <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">Work</div>
                 <div className="text-xl font-black text-emerald-500">{accumulatedWork}s</div>
              </div>
              <div className="bg-white p-4 rounded-2xl text-center shadow-sm">
                 <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">Rest</div>
                 <div className="text-xl font-black text-emerald-400">{accumulatedRest}s</div>
              </div>
              <div className="bg-white p-4 rounded-2xl text-center shadow-sm">
                 <div className="text-[10px] font-bold text-gray-400 uppercase mb-1">Relax</div>
                 <div className="text-xl font-black text-teal-400">{accumulatedRelax}s</div>
              </div>
           </div>
        )}

        <div className="bg-white p-6 rounded-3xl mb-6 shadow-sm">
          <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Add a Note</label>
          <textarea 
            className="w-full p-4 bg-gray-50 border-none rounded-xl text-gray-700 focus:ring-2 focus:ring-emerald-200 focus:outline-none resize-none placeholder-gray-300"
            rows={4}
            placeholder="How does your tongue feel?"
            value={completionNote}
            onChange={(e) => setCompletionNote(e.target.value)}
          />
        </div>

        <div className="space-y-4 mt-auto">
          <button 
             onClick={handleFinish}
             className="w-full py-5 bg-emerald-600 text-white font-bold rounded-2xl shadow-xl shadow-emerald-200 hover:bg-emerald-700 transition-transform active:scale-[0.98]"
          >
             Save & Finish
          </button>
        </div>
      </div>
    );
  }

  // --- RENDER ACTIVE ---
  const isRest = currentItem?.type === 'rest';
  const isRelax = currentItem?.type === 'relaxation';

  let bgColor = 'bg-emerald-50';
  let accentColor = 'text-emerald-500';
  let cardShadow = 'shadow-emerald-100';
  
  if (isRest) {
    bgColor = 'bg-blue-50';
    accentColor = 'text-blue-500';
    cardShadow = 'shadow-blue-100';
  } else if (isRelax) {
    bgColor = 'bg-teal-50';
    accentColor = 'text-teal-500';
    cardShadow = 'shadow-teal-100';
  }

  return (
    <div className={`flex flex-col h-[calc(100vh-64px)] transition-colors duration-700 ${bgColor}`}>
      {/* Header */}
      <div className="px-6 py-4 flex justify-between items-center z-10">
         <div className="flex items-center gap-2">
            {localMode === ExerciseMode.WORKOUT && currentItem.roundIndex > 0 ? (
                <span className={`font-bold px-4 py-1.5 rounded-full text-xs shadow-sm bg-white ${isRest ? 'text-blue-800' : 'text-emerald-800'}`}>
                   Round {currentItem.roundIndex} / 3
                </span>
            ) : (
                <span className="font-bold text-emerald-800 bg-white px-4 py-1.5 rounded-full text-xs shadow-sm">
                  {localMode}
                </span>
            )}
         </div>
         
         <div className="flex items-center gap-2">
            <button 
              onClick={toggleTransitionMode}
              className={`text-[10px] font-bold px-3 py-1.5 rounded-full transition-colors ${isRest ? 'text-blue-600 bg-blue-100' : 'text-emerald-600 bg-emerald-100'}`}
            >
              {localTransitionMode === StepTransitionMode.AUTO ? "Auto" : "Manual"}
            </button>
            <button onClick={handleAbandon} className="bg-white p-2 rounded-full text-gray-400 hover:text-red-500 shadow-sm"><X size={14}/></button>
         </div>
      </div>

      <div className="flex-1 flex flex-col px-6 pb-6 items-center w-full max-w-lg mx-auto">
        <ProgressBar current={cursor + 1} total={timeline.length} />
        
        {/* Card */}
        <div className={`
           w-full rounded-[2.5rem] p-8 shadow-2xl flex-1 flex flex-col items-center justify-center mb-8 relative overflow-hidden transition-all duration-500 bg-white
           ${cardShadow}
        `}>
           
           {/* Phase Indicator */}
           {localMode === ExerciseMode.WORKOUT && (
               <div className={`absolute top-8 right-8 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full
                  ${isRest ? 'bg-blue-50 text-blue-500' : (isRelax ? 'bg-teal-50 text-teal-500' : 'bg-emerald-50 text-emerald-500')}`}>
                 {currentItem.type}
               </div>
           )}

           {/* Step Title */}
           <h2 className="text-2xl font-extrabold text-gray-800 mb-6 text-center leading-tight">
             {currentItem.title}
           </h2>
           
           {/* Instruction or Preview */}
           {isRest ? (
             <div className="mb-10 flex flex-col items-center">
                <span className="text-blue-300 text-xs font-bold uppercase mb-2">Up Next</span>
                <span className="text-xl text-blue-600 font-bold text-center leading-tight">{currentItem.nextStepTitle}</span>
             </div>
           ) : (
             <p className="text-lg text-gray-500 mb-10 font-medium text-center leading-relaxed px-2">
               {isRelax ? WORKOUT_SCRIPTS.RELAXATION_EN : EXERCISE_STEPS.find(s => s.stepId === currentItem.stepId)?.shortInstruction}
             </p>
           )}

           {/* Timer Pill */}
           <div className={`
             rounded-full px-12 py-5 mb-4 flex items-baseline gap-2 transition-all duration-300
             ${isSpeaking ? 'bg-gray-50 text-gray-400 scale-95' : (isRest ? 'bg-blue-50 text-blue-500 scale-100' : (isRelax ? 'bg-teal-50 text-teal-600 scale-100' : 'bg-emerald-50 text-emerald-600 scale-100'))}
           `}>
             <span className="text-7xl font-black tabular-nums tracking-tighter">
               {timeLeft}
             </span>
             <span className="font-bold text-xl opacity-50">s</span>
           </div>
           
           <div className={`h-6 text-xs font-bold uppercase tracking-widest animate-pulse ${isRest ? 'text-blue-400' : 'text-emerald-400'}`}>
             {isSpeaking ? 'Listen...' : (isActive && !isPaused ? 
                 (isWaitingForManualNext ? (localTransitionMode === StepTransitionMode.MANUAL ? 'Tap Next' : 'Done') : (isRest ? 'Resting' : 'Practicing')) 
                 : 'Paused')}
           </div>
        </div>

        {/* Controls */}
        <div className="w-full grid grid-cols-3 gap-6 mb-6">
           <button 
             onClick={handlePrev}
             disabled={cursor === 0}
             className="flex flex-col items-center justify-center p-5 bg-white rounded-3xl shadow-sm disabled:opacity-30 active:scale-95 transition-transform"
           >
             <SkipBack size={28} className="text-gray-400 mb-1" fill="currentColor"/>
           </button>

           <button 
             onClick={togglePause}
             className={`flex flex-col items-center justify-center p-5 rounded-3xl shadow-lg shadow-emerald-100 active:scale-95 transition-all ${isPaused ? 'bg-emerald-100' : (isRest ? 'bg-blue-100' : 'bg-orange-100')}`}
           >
             {isPaused ? <Play size={32} className="text-emerald-600 mb-1" fill="currentColor"/> : <Pause size={32} className={isRest ? 'text-blue-500' : 'text-orange-500'} fill="currentColor"/>}
           </button>

           <button 
             onClick={() => handleNext()}
             className={`flex flex-col items-center justify-center p-5 rounded-3xl shadow-sm active:scale-95 transition-all group ${isWaitingForManualNext ? 'bg-emerald-100 ring-4 ring-emerald-50' : 'bg-white'}`}
           >
             <SkipForward size={28} className={`mb-1 transition-colors ${isWaitingForManualNext ? 'text-emerald-600' : 'text-gray-400 group-hover:text-emerald-500'}`} fill="currentColor"/>
           </button>
        </div>

        <button 
           onClick={handleReplayVoice}
           className={`font-bold text-xs flex items-center gap-2 py-3 px-6 rounded-full transition-colors bg-white shadow-sm ${isRest ? 'text-blue-400 hover:text-blue-600' : 'text-emerald-400 hover:text-emerald-600'}`}
        >
           <Volume2 size={16} /> Replay
        </button>
      </div>
    </div>
  );
};