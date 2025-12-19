import { ExerciseSession, DailySleepLog, NightAwakening, AppSettings } from '../types';
import { DEFAULT_SETTINGS } from '../constants';

const KEYS = {
  SESSIONS: 'myocoach_sessions',
  SLEEP_LOGS: 'myocoach_sleep_logs',
  AWAKENINGS: 'myocoach_awakenings',
  SETTINGS: 'myocoach_settings',
};

export const StorageService = {
  getSessions: (): ExerciseSession[] => {
    const data = localStorage.getItem(KEYS.SESSIONS);
    return data ? JSON.parse(data) : [];
  },
  saveSession: (session: ExerciseSession) => {
    const sessions = StorageService.getSessions();
    sessions.push(session);
    localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
  },
  
  getSleepLogs: (): DailySleepLog[] => {
    const data = localStorage.getItem(KEYS.SLEEP_LOGS);
    return data ? JSON.parse(data) : [];
  },
  saveSleepLog: (log: DailySleepLog) => {
    const logs = StorageService.getSleepLogs();
    const index = logs.findIndex(l => l.date === log.date);
    if (index >= 0) {
      logs[index] = log;
    } else {
      logs.push(log);
    }
    localStorage.setItem(KEYS.SLEEP_LOGS, JSON.stringify(logs));
  },

  getAwakenings: (): NightAwakening[] => {
    const data = localStorage.getItem(KEYS.AWAKENINGS);
    return data ? JSON.parse(data) : [];
  },
  saveAwakening: (awakening: NightAwakening) => {
    const items = StorageService.getAwakenings();
    const index = items.findIndex(a => a.id === awakening.id);
    if (index >= 0) {
      items[index] = awakening;
    } else {
      items.push(awakening);
    }
    localStorage.setItem(KEYS.AWAKENINGS, JSON.stringify(items));
  },
  deleteAwakening: (id: string) => {
    const items = StorageService.getAwakenings();
    const newItems = items.filter(a => a.id !== id);
    localStorage.setItem(KEYS.AWAKENINGS, JSON.stringify(newItems));
  },

  getSettings: (): AppSettings => {
    const data = localStorage.getItem(KEYS.SETTINGS);
    if (!data) return DEFAULT_SETTINGS;
    
    const parsed = JSON.parse(data);
    // Merge with defaults to handle new fields like pitch/voiceURI
    return { ...DEFAULT_SETTINGS, ...parsed };
  },
  saveSettings: (settings: AppSettings) => {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },

  exportAllData: () => {
    const data = {
      sessions: StorageService.getSessions(),
      sleepLogs: StorageService.getSleepLogs(),
      awakenings: StorageService.getAwakenings(),
      settings: StorageService.getSettings(),
      exportDate: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  }
};