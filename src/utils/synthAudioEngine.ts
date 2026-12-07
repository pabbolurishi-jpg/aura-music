import type { SynthProfile } from '../types/music';

/**
 * Polyphonic Web Audio ambient & melodic demo synthesizer + HTML5 Audio hybrid.
 * Ensures local mock catalog tracks produce real, musical, non-fatiguing audio
 * with live progress, seek, volume, and mute—zero broken MP3 links.
 * Can seamlessly play real audio URLs whenever previewUrl / streamUrl is provided.
 */
class AuraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private stepTimer: number | null = null;
  private currentStep = 0;
  private activeProfile: SynthProfile | null = null;
  private usingHtmlAudio = false;
  private volume = 0.78;
  private isMuted = false;

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 1400;
      this.filterNode.Q.value = 0.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume * 0.22;

      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.isMuted = muted;
    const effective = muted ? 0 : this.volume;

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective * 0.22, this.ctx.currentTime, 0.04);
    }
    if (this.htmlAudio) {
      this.htmlAudio.volume = effective;
      this.htmlAudio.muted = muted;
    }
  }

  public async playHtmlAudio(
    url: string,
    startTimeSec = 0,
    onEnded?: () => void,
    onError?: (err: string) => void
  ): Promise<boolean> {
    this.stopSynth();
    this.usingHtmlAudio = true;

    try {
      if (!this.htmlAudio) {
        this.htmlAudio = new Audio();
        this.htmlAudio.crossOrigin = 'anonymous';
      }
      this.htmlAudio.src = url;
      this.htmlAudio.currentTime = startTimeSec;
      this.htmlAudio.volume = this.isMuted ? 0 : this.volume;
      this.htmlAudio.muted = this.isMuted;

      this.htmlAudio.onended = () => onEnded?.();
      this.htmlAudio.onerror = () => onError?.('Preview stream could not load');

      await this.htmlAudio.play();
      return true;
    } catch {
      this.usingHtmlAudio = false;
      return false;
    }
  }

  public startSynth(profile: SynthProfile): void {
    this.stopHtmlAudio();
    this.stopSynth();
    this.usingHtmlAudio = false;
    this.activeProfile = profile;

    const ctx = this.ensureAudioContext();
    if (!ctx || !this.filterNode) return;

    this.filterNode.frequency.setTargetAtTime(
      650 + profile.padBrightness * 1900,
      ctx.currentTime,
      0.1
    );

    const stepDurationMs = Math.max(180, Math.round((60 / profile.bpm) * 1000));
    this.triggerStep();
    this.stepTimer = window.setInterval(() => {
      this.triggerStep();
    }, stepDurationMs);
  }

  private getScaleSemitones(scale: SynthProfile['scale']): number[] {
    switch (scale) {
      case 'major':
        return [0, 2, 4, 7, 9, 12, 14];
      case 'minor':
        return [0, 3, 5, 7, 10, 12, 15];
      case 'dorian':
        return [0, 2, 3, 7, 9, 12, 14];
      case 'pentatonic':
        return [0, 2, 4, 7, 9, 12, 16];
      case 'ambient':
      default:
        return [0, 4, 7, 11, 12, 14, 19];
    }
  }

  private triggerStep(): void {
    if (!this.ctx || !this.filterNode || !this.activeProfile) return;
    const now = this.ctx.currentTime;
    const { rootHz, scale, waveform, intensity, bpm } = this.activeProfile;
    const intervals = this.getScaleSemitones(scale);
    const beatLength = 60 / bpm;

    // Warm pad chord every 4 steps
    if (this.currentStep % 4 === 0) {
      const chordOffsets = [0, intervals[2], intervals[4]];
      chordOffsets.forEach((semi, idx) => {
        if (!this.ctx || !this.filterNode) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : waveform;
        osc.frequency.value = rootHz * Math.pow(2, semi / 12);

        const peak = 0.085 * (0.45 + intensity * 0.45);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + beatLength * 0.45);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + beatLength * 3.8);

        osc.connect(gain);
        gain.connect(this.filterNode);
        osc.start(now);
        osc.stop(now + beatLength * 3.9);
      });
    }

    // Gentle melodic arpeggio note
    const noteIndex = (this.currentStep * 2 + (this.currentStep % 3)) % intervals.length;
    const semi = intervals[noteIndex];
    const melodyOsc = this.ctx.createOscillator();
    const melodyGain = this.ctx.createGain();
    melodyOsc.type = waveform === 'sawtooth' ? 'triangle' : waveform;
    melodyOsc.frequency.value = rootHz * 2 * Math.pow(2, semi / 12);

    const melodyPeak = 0.07 * intensity;
    melodyGain.gain.setValueAtTime(0.0001, now);
    melodyGain.gain.exponentialRampToValueAtTime(melodyPeak, now + 0.03);
    melodyGain.gain.exponentialRampToValueAtTime(0.0001, now + beatLength * 1.15);

    melodyOsc.connect(melodyGain);
    melodyGain.connect(this.filterNode);
    melodyOsc.start(now);
    melodyOsc.stop(now + beatLength * 1.2);

    this.currentStep += 1;
  }

  public seekHtmlAudio(timeSec: number): void {
    if (this.usingHtmlAudio && this.htmlAudio) {
      this.htmlAudio.currentTime = Math.max(0, timeSec);
    }
  }

  public stopSynth(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.activeProfile = null;
  }

  public stopHtmlAudio(): void {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.onended = null;
      this.htmlAudio.onerror = null;
    }
    this.usingHtmlAudio = false;
  }

  public pause(): void {
    this.stopSynth();
    if (this.htmlAudio && !this.htmlAudio.paused) {
      this.htmlAudio.pause();
    }
  }
}

export const auraAudioEngine = new AuraAudioEngine();
