import { ExerciseStep, AwakeningReason, AppSettings, StepTransitionMode, ExerciseMode } from './types';

export const EXERCISE_STEPS: ExerciseStep[] = [
  {
    stepId: 1,
    title: "Nasal Breathing Preparation",
    shortInstruction: "Close mouth. Breathe through nose. Relax.",
    durationSeconds: 60,
    voiceScriptCN: "请轻轻闭上嘴巴，用鼻子缓慢呼吸。放松你的下巴和肩膀，准备开始。",
    voiceScriptEN: "Gently close your mouth. Breathe slowly through your nose. Relax your jaw and shoulders. Let's begin."
  },
  {
    stepId: 2,
    title: "Tongue Tip Placement",
    shortInstruction: "Tip on ridge behind upper teeth. Lips closed.",
    durationSeconds: 60,
    voiceScriptCN: "把舌尖轻放在上门牙后面的小突起上。保持嘴唇闭合，继续用鼻子呼吸。",
    voiceScriptEN: "Place your tongue tip on the spot just behind your upper front teeth. Keep lips closed. Breathe through your nose."
  },
  {
    stepId: 3,
    title: "Tongue Suction to Palate",
    shortInstruction: "Press tongue to roof. Create suction.",
    durationSeconds: 60,
    voiceScriptCN: "现在，让整个舌头贴紧上腭。轻轻吸住，保持这种吸附的感觉。",
    voiceScriptEN: "Now, press your whole tongue against the roof of your mouth. Create a gentle suction, and hold it there."
  },
  {
    stepId: 4,
    title: "Tongue Click/Pop",
    shortInstruction: "Click tongue against palate. Steady rhythm.",
    durationSeconds: 30,
    voiceScriptCN: "舌尖轻轻顶在上腭前部，做出清脆的点击声。保持均匀节奏，下颌放松，不要咬牙。",
    voiceScriptEN: "Place the tip of your tongue on the front palate and make gentle clicking pops. Keep a steady rhythm. Relax your jaw—no clenching."
  },
  {
    stepId: 5,
    title: "Tongue Stretch",
    shortInstruction: "Stick tongue out, hold, relax.",
    durationSeconds: 30,
    voiceScriptCN: "把舌头尽量伸出去，保持住。不要耸肩，放松下颌。保持后轻轻收回，继续重复。",
    voiceScriptEN: "Stick your tongue out as far as you comfortably can and hold. Keep your jaw relaxed. Then gently bring it back and repeat."
  },
  {
    stepId: 6,
    title: "Soft Palate Lift",
    shortInstruction: "Lift back of mouth like a yawn.",
    durationSeconds: 60,
    voiceScriptCN: "试着抬起口腔后部，就像要轻轻打哈欠一样。很好，保持鼻呼吸。",
    voiceScriptEN: "Try to lift the back of your mouth, as if you're starting a gentle yawn. Good. Keep breathing calmly."
  },
  {
    stepId: 7,
    title: "Lip and Cheek Engagement",
    shortInstruction: "Engage lips/cheeks. No clenching.",
    durationSeconds: 60,
    voiceScriptCN: "轻闭双唇，微微收紧面颊。注意不要咬紧牙关，保持下颌放松。",
    voiceScriptEN: "Gently close your lips and engage your cheeks slightly. Keep your jaw relaxed. No clenching."
  },
  {
    stepId: 8,
    title: "Relaxation and Nasal Breathing",
    shortInstruction: "Relax face. Calm nasal breathing.",
    durationSeconds: 60,
    voiceScriptCN: "最后，完全放松面部和舌头。回到平稳、安静的鼻呼吸。",
    voiceScriptEN: "Finally, relax your face and tongue completely. Return to slow, calm breathing through your nose."
  }
];

export const WORKOUT_SCRIPTS = {
  REST_CN: "休息十秒，准备下一个动作。",
  REST_EN: "Rest for ten seconds. Get ready for the next move.",
  ROUND_START_CN: (n: number) => `开始第 ${n} 轮。`,
  ROUND_START_EN: (n: number) => `Starting round ${n}.`,
  TRANSITION_TO_RELAX_CN: "三轮完成，进入放松呼吸。",
  TRANSITION_TO_RELAX_EN: "All three rounds complete. Moving to relaxation breathing.",
  RELAXATION_CN: "现在进行一分钟放松呼吸。轻轻闭嘴，用鼻子慢慢呼吸。",
  RELAXATION_EN: "Now one minute of relaxation breathing. Keep your lips closed and breathe slowly through your nose."
};

export const DEFAULT_SETTINGS: AppSettings = {
  autoPlayVoice: true,
  speechRate: 1.0,
  speechPitch: 1.0,
  voiceURI_CN: null,
  voiceURI_EN: null,
  countdownSound: true, // New default
  soundVolume: 0.5,    // New key
  handsFreeMode: false,
  stepTransitionMode: StepTransitionMode.MANUAL,
  exerciseMode: ExerciseMode.STANDARD,
  workoutConfig: {
    workSeconds: 20,
    restSeconds: 10,
    rounds: 3
  }
};

export const REASONS_LIST = Object.values(AwakeningReason);

export const SLEEP_METHODS = [
  "Pillow",
  "Body pillow",
  "Backpack",
  "Other"
];