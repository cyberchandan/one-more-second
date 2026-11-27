import { Platform } from 'react-native';
import { useGameStore } from '../store/gameStore';

// Sound asset files
const SOUND_ASSETS = {
  click: require('../../assets/sounds/click.wav'),
  coin: require('../../assets/sounds/coin.wav'),
  fragment: require('../../assets/sounds/fragment.wav'),
  crash: require('../../assets/sounds/crash.wav'),
  freeze: require('../../assets/sounds/freeze.wav'),
  rewind: require('../../assets/sounds/rewind.wav'),
  steal: require('../../assets/sounds/steal.wav'),
};
const BGM_ASSET = require('../../assets/sounds/bgm.wav');

class AudioService {
  constructor() {
    this.players = {};
    this.bgmPlayer = null;
    this.isInitialized = false;
    this.expoAudio = null;
    this.isBgmPlaying = false;
  }

  async init() {
    if (this.isInitialized) return;
    try {
      if (Platform.OS !== 'web') {
        const expoAudio = require('expo-audio');
        if (expoAudio) {
          this.expoAudio = expoAudio;

          // Configure audio mode for game playback
          if (expoAudio.setAudioModeAsync) {
            try {
              await expoAudio.setAudioModeAsync({
                playsInSilentMode: true,
                shouldPlayInBackground: false,
                interruptionMode: 'mixWithOthers',
              });
            } catch (err) {
              console.warn('AudioMode set warning:', err);
            }
          }

          // Preload sound effects
          if (expoAudio.createAudioPlayer) {
            for (const [key, asset] of Object.entries(SOUND_ASSETS)) {
              try {
                this.players[key] = expoAudio.createAudioPlayer(asset, {
                  downloadFirst: true,
                });
              } catch (err) {
                // Ignore individual sound preload error
              }
            }

            // Preload background music player
            try {
              this.bgmPlayer = expoAudio.createAudioPlayer(BGM_ASSET, {
                downloadFirst: true,
                keepAudioSessionActive: true,
              });
              if (this.bgmPlayer) {
                this.bgmPlayer.loop = true;
                this.bgmPlayer.volume = 0.65;
              }
            } catch (err) {
              console.warn('BGM player preload error:', err);
            }
          }
        }
      }
      this.isInitialized = true;
    } catch (e) {
      console.warn('AudioService init fallback:', e);
      this.isInitialized = true;
    }
  }

  async playSfx(type) {
    const isSoundEnabled = useGameStore.getState().soundEnabled;
    if (!isSoundEnabled) return;

    if (!this.isInitialized) {
      await this.init();
    }

    // Map aliases
    let soundKey = type;
    if (soundKey === 'lane_switch') soundKey = 'click';
    if (soundKey === 'game_over') soundKey = 'crash';

    // 1. Native player via expo-audio
    const player = this.players[soundKey];
    if (player) {
      try {
        if (player.seekTo) {
          player.seekTo(0).catch(() => {});
        }
        player.volume = 0.9;
        player.play();
        return;
      } catch (err) {
        // Fallback
      }
    }

    // Lazy instantiate if player didn't exist
    if (this.expoAudio?.createAudioPlayer && SOUND_ASSETS[soundKey]) {
      try {
        const newPlayer = this.expoAudio.createAudioPlayer(SOUND_ASSETS[soundKey], {
          downloadFirst: true,
        });
        this.players[soundKey] = newPlayer;
        newPlayer.volume = 0.9;
        newPlayer.play();
        return;
      } catch (err) {
        // Fallback to web synth
      }
    }

    // 2. Web Audio Synthesizer (for Web or fallback)
    if (typeof window !== 'undefined' && window.AudioContext) {
      this.playWebSynth(soundKey);
    }
  }

  async startMusic() {
    const isMusicEnabled = useGameStore.getState().musicEnabled;
    if (!isMusicEnabled) return;

    if (!this.isInitialized) {
      await this.init();
    }

    // Lazy instantiate BGM player if needed
    if (!this.bgmPlayer && this.expoAudio?.createAudioPlayer) {
      try {
        this.bgmPlayer = this.expoAudio.createAudioPlayer(BGM_ASSET, {
          downloadFirst: true,
          keepAudioSessionActive: true,
        });
        if (this.bgmPlayer) {
          this.bgmPlayer.loop = true;
          this.bgmPlayer.volume = 0.65;
        }
      } catch (err) {
        console.warn('BGM player creation error:', err);
      }
    }

    if (this.bgmPlayer) {
      try {
        this.bgmPlayer.loop = true;
        this.bgmPlayer.volume = 0.65;
        this.bgmPlayer.play();
        this.isBgmPlaying = true;
        return;
      } catch (err) {
        console.warn('BGM play error:', err);
      }
    }

    // Web Audio Synthesizer looping background music
    if (typeof window !== 'undefined' && window.AudioContext) {
      this.startWebBgm();
      this.isBgmPlaying = true;
    }
  }

  stopMusic() {
    this.isBgmPlaying = false;
    if (this.bgmPlayer) {
      try {
        this.bgmPlayer.pause();
      } catch (err) {
        // ignore
      }
    }
    this.stopWebBgm();
  }

  startWebBgm() {
    if (this.webBgmInterval) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const notes = [110, 130.81, 146.83, 110, 98, 123.47];
      let step = 0;

      this.webBgmInterval = setInterval(() => {
        const isMusicEnabled = useGameStore.getState().musicEnabled;
        if (!isMusicEnabled) {
          this.stopWebBgm();
          return;
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const freq = notes[step % notes.length];
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.5, now + 0.18);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.start(now);
        osc.stop(now + 0.18);

        step++;
      }, 250);
    } catch (e) {
      // ignore
    }
  }

  stopWebBgm() {
    if (this.webBgmInterval) {
      clearInterval(this.webBgmInterval);
      this.webBgmInterval = null;
    }
  }

  playWebSynth(type) {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      switch (type) {
        case 'click':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(750, now);
          osc.frequency.exponentialRampToValueAtTime(350, now + 0.05);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
          osc.start(now);
          osc.stop(now + 0.05);
          break;

        case 'coin':
        case 'fragment':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1100, now);
          osc.frequency.setValueAtTime(1650, now + 0.06);
          osc.frequency.setValueAtTime(2200, now + 0.12);
          gain.gain.setValueAtTime(0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
          break;

        case 'lane_switch':
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(280, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
          break;

        case 'freeze':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1200, now);
          osc.frequency.exponentialRampToValueAtTime(200, now + 0.4);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
          osc.start(now);
          osc.stop(now + 0.4);
          break;

        case 'rewind':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(1400, now + 0.35);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
          break;

        case 'steal':
          osc.type = 'square';
          osc.frequency.setValueAtTime(450, now);
          osc.frequency.setValueAtTime(900, now + 0.08);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
          osc.start(now);
          osc.stop(now + 0.2);
          break;

        case 'crash':
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(40, now + 0.35);
          gain.gain.setValueAtTime(0.5, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
          break;

        case 'game_over':
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.6);
          gain.gain.setValueAtTime(0.4, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
          osc.start(now);
          osc.stop(now + 0.6);
          break;
      }
    } catch (e) {
      // ignore
    }
  }

  getAudioContext() {
    if (typeof window === 'undefined') return null;
    if (!this.webCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.webCtx = new AudioCtx();
    }
    return this.webCtx;
  }
}

export const audio = new AudioService();
