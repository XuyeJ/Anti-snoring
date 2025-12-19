export interface ExerciseStep {
  stepId: number;
  title: string;
  shortInstruction: string;
  durationSeconds: number;
  voiceScriptCN: string;
  voiceScriptEN: string;
}

export enum CompletionLevel {
  FULL = '100%',
  HIGH = '75%',
  HALF = '50%',
  LOW = '25%',
  ABANDONED = 'Abandoned',
}

export enum ExerciseMode {
  STANDARD = 'Standard',
  WORKOUT = 'Workout',
}

export interface ExerciseSession {
  id: string;
  startDateTime: string; // ISO string
  endDateTime: string; // ISO string
  completedLevel: CompletionLevel;
  stepsCompletedCount: number;
  note: string;
  totalSeconds: number;
  // New fields for Workout Mode
  exerciseMode: ExerciseMode;
  roundsPlanned?: number;
  roundsCompleted?: number;
  workSeconds?: number;
  restSeconds?: number;
  relaxationSeconds?: number; // Added
  totalWorkSeconds?: number;
  totalRestSeconds?: number;
  totalRelaxSeconds?: number; // Added
}

export enum SideSleepStatus {
  YES = 'Yes',
  NO = 'No',
  UNSURE = 'Unsure',
}

export interface DailySleepLog {
  date: string; // YYYY-MM-DD
  sideSleepStatus: SideSleepStatus;
  method: string;
  note: string;
}

export enum AwakeningReason {
  BATHROOM = 'Bathroom',
  THIRST = 'Thirst',
  NOISE = 'Noise',
  NIGHTMARE = 'Nightmare',
  BREATHING = 'Breathing discomfort',
  TURNING = 'Turning over',
  OTHER = 'Other',
}

export interface NightAwakening {
  id: string;
  date: string; // YYYY-MM-DD
  timeHHmm: string;
  reason: AwakeningReason;
  note: string;
}

export enum StepTransitionMode {
  MANUAL = 'Manual',
  AUTO = 'Auto',
}

export interface WorkoutConfig {
  workSeconds: number; // Default 20
  restSeconds: number; // Default 10
  rounds: number;      // Default 3
}

export interface AppSettings {
  autoPlayVoice: boolean;
  speechRate: number; // 0.5 to 2.0
  speechPitch: number; // 0.5 to 2.0
  voiceURI_CN: string | null; // Specific voice ID
  voiceURI_EN: string | null; // Specific voice ID
  countdownSound: boolean; // New: Tick sound ON/OFF
  soundVolume: number; // 0.0 to 1.0 (formerly beepVolume)
  handsFreeMode: boolean; // Deprecated
  stepTransitionMode: StepTransitionMode;
  exerciseMode: ExerciseMode; // Default mode preference
  workoutConfig: WorkoutConfig;
}