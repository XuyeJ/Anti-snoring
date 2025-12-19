export const getAvailableVoices = (): Promise<SpeechSynthesisVoice[]> => {
  return new Promise((resolve) => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      resolve(voices);
      return;
    }
    
    // Chrome requires onvoiceschanged
    window.speechSynthesis.onvoiceschanged = () => {
      resolve(window.speechSynthesis.getVoices());
    };
    
    // Fallback if it takes too long
    setTimeout(() => {
      resolve(window.speechSynthesis.getVoices());
    }, 1000);
  });
};

export const speakText = (
  text: string, 
  lang: 'en-US' | 'zh-CN' = 'en-US', 
  rate: number = 1.0,
  pitch: number = 1.0,
  voiceURI: string | null = null
): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      resolve();
      return;
    }

    // Cancel existing only if we want immediate override, but for sequencing we usually manage cancellation in the component.
    // However, to be safe against overlapping calls from different sources:
    // window.speechSynthesis.cancel(); 

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;

    // Attempt to set specific voice
    if (voiceURI) {
      const voices = window.speechSynthesis.getVoices();
      const specificVoice = voices.find(v => v.voiceURI === voiceURI);
      if (specificVoice) {
        utterance.voice = specificVoice;
      }
    }

    utterance.onend = () => resolve();
    utterance.onerror = (e) => {
      // Resolve anyway to prevent flow blocking
      resolve(); 
    };

    window.speechSynthesis.speak(utterance);
  });
};

export const stopSpeaking = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};