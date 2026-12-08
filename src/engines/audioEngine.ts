import type { AudioSettings, MascotId } from '../types/app';
import { MASCOTS } from '../data/mascots';

export type SceneMusicTheme = 'landing' | 'world1' | 'world2' | 'world3' | 'lab' | 'farm' | 'factory' | 'graduation' | 'silent';
export type SfxType =
  | 'click'
  | 'hover'
  | 'pickup'
  | 'drop'
  | 'connect'
  | 'scan'
  | 'shutter'
  | 'servo'
  | 'water_splash'
  | 'success'
  | 'gentle_try'
  | 'star'
  | 'unlock'
  | 'celebrate'
  | 'celebration'
  | 'fanfare'
  | 'stamp'
  | 'portal'
  | 'correct'
  | 'wrong'
  | 'shield';

export type SubtitleListener = (caption: { mascotId: MascotId; text: string } | null) => void;

class SoundManager {
  private ctx: AudioContext | null = null;
  private unlocked = false;
  private settings: AudioSettings = {
    muted: false,
    voiceOnly: false,
    captionsEnabled: true,
    masterVolume: 0.7,
    musicVolume: 0.4,
    ambientVolume: 0.3,
    sfxVolume: 0.75,
    voiceVolume: 0.9,
  };

  private currentTheme: SceneMusicTheme = 'silent';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private simLoopGain: GainNode | null = null;
  private simLoopOsc: OscillatorNode | null = null;
  private isDucking = false;
  private lastSpoken: { mascotId: MascotId; text: string } | null = null;
  private subtitleListeners = new Set<SubtitleListener>();
  private captionTimeout: number | null = null;

  constructor() {
    try {
      const saved = localStorage.getItem('ai_lab_3d_audio_settings');
      if (saved) {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...partial };
    try {
      localStorage.setItem('ai_lab_3d_audio_settings', JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    if (this.settings.muted || this.settings.voiceOnly) {
      this.stopMusicLoop();
      this.stopAmbient();
      this.stopSimulationSound();
      if (this.settings.muted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else if (this.unlocked && this.currentTheme !== 'silent') {
      this.startMusicLoop(this.currentTheme);
      this.startAmbient(this.currentTheme);
    }
    this.updateAmbientVolume();
  }

  public onSubtitle(listener: SubtitleListener): () => void {
    this.subtitleListeners.add(listener);
    return () => {
      this.subtitleListeners.delete(listener);
    };
  }

  private emitSubtitle(payload: { mascotId: MascotId; text: string } | null) {
    this.subtitleListeners.forEach((fn) => fn(payload));
  }

  public unlockAudio() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (!this.settings.muted && !this.settings.voiceOnly && this.currentTheme !== 'silent') {
      this.startMusicLoop(this.currentTheme);
      this.startAmbient(this.currentTheme);
    }
  }

  public unlock() {
    this.unlockAudio();
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public setSceneTheme(theme: SceneMusicTheme) {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    this.stopMusicLoop();
    this.stopAmbient();
    this.stopSimulationSound();
    if (this.unlocked && !this.settings.muted && !this.settings.voiceOnly && theme !== 'silent') {
      this.startMusicLoop(theme);
      this.startAmbient(theme);
    }
  }

  private effectiveGain(channel: 'music' | 'ambient' | 'sfx'): number {
    if (this.settings.muted) return 0;
    if (this.settings.voiceOnly) return 0;
    const duckFactor = this.isDucking && channel !== 'sfx' ? 0.35 : 1.0;
    const chVol =
      channel === 'music'
        ? this.settings.musicVolume
        : channel === 'ambient'
          ? this.settings.ambientVolume
          : this.settings.sfxVolume;
    return Math.max(0, Math.min(1, this.settings.masterVolume * chVol * duckFactor));
  }

  private startMusicLoop(theme: SceneMusicTheme) {
    this.stopMusicLoop();
    if (!this.ctx || theme === 'silent') return;

    // Distinct cheerful kid-friendly pentatonic / major melodies per scene
    const melodies: Record<Exclude<SceneMusicTheme, 'silent'>, number[]> = {
      landing: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33],
      world1: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0],
      world2: [440.0, 523.25, 659.25, 587.33, 659.25, 783.99, 659.25, 523.25],
      world3: [587.33, 739.99, 880.0, 1174.66, 880.0, 739.99, 659.25, 587.33],
      lab: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0],
      farm: [349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 392.0, 349.23],
      factory: [329.63, 392.0, 493.88, 523.25, 493.88, 392.0, 329.63, 293.66],
      graduation: [523.25, 659.25, 783.99, 1046.5, 987.77, 880.0, 783.99, 1046.5],
    };

    const notes = melodies[theme] ?? melodies.landing;
    const tempoMs = theme === 'graduation' ? 380 : theme === 'factory' ? 420 : 520;
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const vol = this.effectiveGain('music') * 0.08;
      if (vol <= 0.001) return;

      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = theme === 'world3' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + tempoMs / 1000 * 0.9);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + tempoMs / 1000);
    }, tempoMs);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startAmbient(theme: SceneMusicTheme) {
    this.stopAmbient();
    if (!this.ctx || theme === 'silent') return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const baseFreq = theme === 'farm' ? 110 : theme === 'world3' ? 146.8 : theme === 'factory' ? 92 : 130.8;
    osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
    gain.gain.setValueAtTime(this.effectiveGain('ambient') * 0.02, this.ctx.currentTime);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.ambientOsc = osc;
    this.ambientGain = gain;
  }

  private updateAmbientVolume() {
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(
        this.effectiveGain('ambient') * 0.02,
        this.ctx.currentTime,
        0.15,
      );
    }
  }

  private stopAmbient() {
    try {
      this.ambientOsc?.stop();
      this.ambientOsc?.disconnect();
    } catch {
      // ignore
    }
    this.ambientOsc = null;
    this.ambientGain = null;
  }

  public startSimulationSound(kind: 'pump' | 'conveyor' | 'compute') {
    this.stopSimulationSound();
    if (!this.unlocked) this.unlockAudio();
    if (!this.ctx || this.settings.muted || this.settings.voiceOnly) return;
    const vol = this.effectiveGain('sfx') * 0.05;
    if (vol <= 0.001) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = kind === 'pump' ? 'sine' : kind === 'conveyor' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(kind === 'pump' ? 165 : kind === 'conveyor' ? 110 : 280, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol, this.ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    this.simLoopOsc = osc;
    this.simLoopGain = gain;
  }

  public stopSimulationSound() {
    if (this.simLoopGain && this.ctx) {
      try {
        this.simLoopGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);
      } catch {
        // ignore
      }
    }
    const osc = this.simLoopOsc;
    this.simLoopOsc = null;
    this.simLoopGain = null;
    if (osc) {
      window.setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }, 90);
    }
  }

  public playSfx(type: SfxType) {
    if (!this.unlocked) this.unlockAudio();
    if (!this.ctx || this.settings.muted || this.settings.voiceOnly) return;
    const vol = this.effectiveGain('sfx') * 0.16;
    if (vol <= 0.001) return;

    const now = this.ctx.currentTime;
    const playTone = (freq: number, startOffset: number, dur: number, wave: OscillatorType = 'sine', endFreq?: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + startOffset + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    switch (type) {
      case 'click':
        playTone(620, 0, 0.07, 'triangle', 760);
        break;
      case 'hover':
        playTone(480, 0, 0.04, 'sine', 520);
        break;
      case 'pickup':
        playTone(420, 0, 0.08, 'triangle', 680);
        break;
      case 'drop':
        playTone(540, 0, 0.09, 'triangle', 360);
        break;
      case 'connect':
        playTone(523, 0, 0.07, 'sine');
        playTone(784, 0.06, 0.1, 'sine');
        break;
      case 'scan':
        playTone(660, 0, 0.12, 'sine', 1120);
        break;
      case 'shutter':
        playTone(900, 0, 0.04, 'square', 240);
        playTone(1200, 0.05, 0.05, 'triangle', 600);
        break;
      case 'servo':
        playTone(220, 0, 0.14, 'sawtooth', 330);
        break;
      case 'water_splash':
        playTone(340, 0, 0.12, 'sine', 620);
        playTone(480, 0.08, 0.12, 'sine', 740);
        break;
      case 'success':
      case 'correct':
        playTone(523.25, 0, 0.11, 'triangle');
        playTone(659.25, 0.09, 0.11, 'triangle');
        playTone(783.99, 0.18, 0.22, 'triangle');
        break;
      case 'gentle_try':
      case 'wrong':
        // Friendly encouraging chime, never harsh buzzer
        playTone(440, 0, 0.12, 'sine', 392);
        playTone(392, 0.11, 0.16, 'sine', 440);
        break;
      case 'star':
      case 'stamp':
        playTone(880, 0, 0.08, 'triangle');
        playTone(1174.66, 0.07, 0.18, 'triangle');
        break;
      case 'unlock':
      case 'portal':
        playTone(440, 0, 0.1, 'triangle');
        playTone(554.37, 0.08, 0.1, 'triangle');
        playTone(659.25, 0.16, 0.12, 'triangle');
        playTone(880, 0.24, 0.28, 'triangle');
        break;
      case 'celebrate':
      case 'celebration':
      case 'fanfare':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, idx) => {
          playTone(f, idx * 0.1, idx === 5 ? 0.35 : 0.12, 'triangle');
        });
        break;
      case 'shield':
        playTone(392, 0, 0.14, 'sine', 587.33);
        playTone(587.33, 0.1, 0.2, 'sine', 783.99);
        break;
    }
  }

  public speakMascot(mascotId: MascotId, text: string) {
    this.lastSpoken = { mascotId, text };

    // Always emit Thai captions when enabled
    if (this.settings.captionsEnabled) {
      this.emitSubtitle({ mascotId, text });
      if (this.captionTimeout !== null) clearTimeout(this.captionTimeout);
      this.captionTimeout = window.setTimeout(() => {
        this.emitSubtitle(null);
      }, Math.max(4200, text.length * 85));
    }

    if (this.settings.muted || !this.unlocked) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const mascot = MASCOTS[mascotId];
      utter.lang = 'th-TH';
      utter.pitch = mascot.voicePitch;
      utter.rate = mascot.voiceRate;
      utter.volume = Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.voiceVolume));

      const voices = window.speechSynthesis.getVoices();
      const thaiVoice = voices.find((v) => v.lang.toLowerCase().includes('th'));
      if (thaiVoice) {
        utter.voice = thaiVoice;
      }

      utter.onstart = () => {
        this.isDucking = true;
        this.updateAmbientVolume();
      };
      utter.onend = () => {
        this.isDucking = false;
        this.updateAmbientVolume();
      };
      utter.onerror = () => {
        this.isDucking = false;
        this.updateAmbientVolume();
      };

      window.speechSynthesis.speak(utter);
    } catch {
      // SpeechSynthesis unavailable: caption fallback already active
    }
  }

  public replayLastVoice() {
    if (this.lastSpoken) {
      if (!this.unlocked) this.unlockAudio();
      this.speakMascot(this.lastSpoken.mascotId, this.lastSpoken.text);
    }
  }
}

export const audioEngine = new SoundManager();
