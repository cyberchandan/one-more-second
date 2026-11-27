import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@one_more_second_state_v1';

export const useGameStore = create((set, get) => ({
  // Player state
  playerName: 'Chandan',
  playerLevel: 12,
  coins: 4250,
  
  // High scores & stats
  bestScore: 8560,
  bestTime: 102, // 102 seconds = 01:42
  totalFragments: 142,
  gamesPlayed: 24,

  // Skins
  equippedSkin: 'cyber-core',
  unlockedSkins: ['cyber-core', 'solar-flare', 'void-crystal'],

  // Powers inventory
  freezeUses: 2,
  rewindUses: 1,
  stealUses: 3,

  // Daily reward
  dailyStreak: 2,
  lastRewardClaimDate: null,
  claimedRewardDays: [1],

  // Settings
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,

  // Active game run state
  gameMode: 'classic', // 'classic' | 'daily' | 'trial' | 'zen'
  currentRun: {
    score: 0,
    timeRemaining: 15,
    survivalTime: 0,
    timeEarned: 0,
    fragments: 0,
    combo: 1,
    freezeRemaining: 0,
    isFrozen: false,
    powersUsed: { freeze: 0, rewind: 0, steal: 0 },
  },

  // Actions
  setPlayerName: (name) => {
    set({ playerName: name });
    get().persist();
  },

  setGameMode: (mode) => set({ gameMode: mode }),

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    get().persist();
    return next;
  },

  toggleMusic: () => {
    const next = !get().musicEnabled;
    set({ musicEnabled: next });
    get().persist();
    return next;
  },

  toggleHaptics: () => {
    const next = !get().hapticsEnabled;
    set({ hapticsEnabled: next });
    get().persist();
    return next;
  },

  addCoins: (amount) => {
    set((state) => ({ coins: Math.max(0, state.coins + amount) }));
    get().persist();
  },

  unlockSkin: (skinId, cost) => {
    const state = get();
    if (state.coins >= cost && !state.unlockedSkins.includes(skinId)) {
      set({
        coins: state.coins - cost,
        unlockedSkins: [...state.unlockedSkins, skinId],
        equippedSkin: skinId,
      });
      get().persist();
      return true;
    }
    return false;
  },

  equipSkin: (skinId) => {
    if (get().unlockedSkins.includes(skinId)) {
      set({ equippedSkin: skinId });
      get().persist();
      return true;
    }
    return false;
  },

  buyPower: (type, cost) => {
    const state = get();
    if (state.coins < cost) return false;
    if (type === 'freeze') {
      set({ coins: state.coins - cost, freezeUses: state.freezeUses + 1 });
    } else if (type === 'rewind') {
      set({ coins: state.coins - cost, rewindUses: state.rewindUses + 1 });
    } else if (type === 'steal') {
      set({ coins: state.coins - cost, stealUses: state.stealUses + 1 });
    }
    get().persist();
    return true;
  },

  claimDailyReward: (day, reward) => {
    const state = get();
    const today = new Date().toISOString().split('T')[0];
    if (state.claimedRewardDays.includes(day)) return false;

    const newClaimed = [...state.claimedRewardDays, day];
    const newStreak = day >= 7 ? 1 : day;

    if (reward.coins) {
      set({ coins: state.coins + reward.coins });
    }
    if (reward.skinId && !state.unlockedSkins.includes(reward.skinId)) {
      set({ unlockedSkins: [...state.unlockedSkins, reward.skinId] });
    }

    set({
      claimedRewardDays: newClaimed,
      dailyStreak: newStreak,
      lastRewardClaimDate: today,
    });
    get().persist();
    return true;
  },

  recordGameFinished: ({ score, survivalTime, timeEarned, fragments }) => {
    const state = get();
    const isNewRecord = survivalTime > state.bestTime || score > state.bestScore;
    const coinsEarned = Math.floor(score / 20) + (fragments * 2);

    set({
      bestScore: Math.max(state.bestScore, score),
      bestTime: Math.max(state.bestTime, survivalTime),
      totalFragments: state.totalFragments + fragments,
      coins: state.coins + coinsEarned,
      gamesPlayed: state.gamesPlayed + 1,
    });
    get().persist();
    return { isNewRecord, coinsEarned };
  },

  // Persistence helpers
  persist: async () => {
    try {
      const state = get();
      const payload = JSON.stringify({
        playerName: state.playerName,
        playerLevel: state.playerLevel,
        coins: state.coins,
        bestScore: state.bestScore,
        bestTime: state.bestTime,
        totalFragments: state.totalFragments,
        gamesPlayed: state.gamesPlayed,
        equippedSkin: state.equippedSkin,
        unlockedSkins: state.unlockedSkins,
        freezeUses: state.freezeUses,
        rewindUses: state.rewindUses,
        stealUses: state.stealUses,
        dailyStreak: state.dailyStreak,
        lastRewardClaimDate: state.lastRewardClaimDate,
        claimedRewardDays: state.claimedRewardDays,
        soundEnabled: state.soundEnabled,
        musicEnabled: state.musicEnabled,
        hapticsEnabled: state.hapticsEnabled,
      });
      await AsyncStorage.setItem(STORAGE_KEY, payload);
    } catch (e) {
      console.warn('Failed to persist store', e);
    }
  },

  loadPersisted: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set(parsed);
      }
    } catch (e) {
      console.warn('Failed to load persisted state', e);
    }
  },
}));
