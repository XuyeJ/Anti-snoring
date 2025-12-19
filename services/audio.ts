// Simple Web Audio API wrapper to generate a pleasant tick without external assets
let audioCtx: AudioContext | null = null;

const getAudioContext = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
};

// Generates a short, "woody" tick sound (metronome style)
export const playTick = (volume: number = 0.5) => {
  if (volume <= 0) return;
  
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    // Frequency filter for a softer, woodier sound
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, ctx.currentTime);

    oscillator.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    // "Woodblock" tick settings
    // A sine wave with very fast decay creates a percussive sound
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(800, ctx.currentTime); 
    // Small pitch drop for impact
    oscillator.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.05);

    // Envelope (Short and sharp)
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.06);
  } catch (e) {
    console.warn("Audio playback failed", e);
  }
};

// Alias for backward compatibility if needed, but we should use playTick
export const playBeep = playTick;