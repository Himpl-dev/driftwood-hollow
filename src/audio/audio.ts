import { RNG } from '../core/rng';

const SCALES: Record<string, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], penta: [0, 2, 4, 7, 9, 12, 14], harmonic: [0, 2, 3, 5, 7, 8, 11],
};

type Env = 'pluck' | 'soft' | 'bell' | 'marimba';
interface Theme {
  bpm: number; root: number; scale: string; prog: number[]; lead: OscillatorType; env: Env; leadVol: number;
  bass: OscillatorType; bassVol: number; padVol: number; density: number; arp?: boolean; perc?: boolean; extra?: string[]; swing?: number; octave?: number;
}

const THEMES: Record<string, Theme> = {
  title:      { bpm: 78, root: 60, scale: 'major', prog: [0, 5, 3, 4], lead: 'triangle', env: 'bell', leadVol: 0.16, bass: 'sine', bassVol: 0.18, padVol: 0.05, density: 0.5 },
  station:    { bpm: 92, root: 62, scale: 'major', prog: [0, 3, 4, 0], lead: 'triangle', env: 'pluck', leadVol: 0.16, bass: 'triangle', bassVol: 0.16, padVol: 0.05, density: 0.55, extra: ['birds'] },
  farm:       { bpm: 84, root: 55, scale: 'major', prog: [0, 4, 5, 3], lead: 'triangle', env: 'pluck', leadVol: 0.17, bass: 'triangle', bassVol: 0.17, padVol: 0.05, density: 0.55, extra: ['birds'], swing: 0.08 },
  town:       { bpm: 104, root: 60, scale: 'major', prog: [0, 5, 3, 4], lead: 'square', env: 'pluck', leadVol: 0.07, bass: 'triangle', bassVol: 0.17, padVol: 0.04, density: 0.65, perc: true },
  beach:      { bpm: 76, root: 53, scale: 'major', prog: [0, 3, 0, 4], lead: 'triangle', env: 'pluck', leadVol: 0.17, bass: 'sine', bassVol: 0.2, padVol: 0.05, density: 0.5, extra: ['waves', 'gulls'], swing: 0.12, perc: true },
  forest:     { bpm: 70, root: 57, scale: 'dorian', prog: [0, 6, 5, 6], lead: 'sine', env: 'bell', leadVol: 0.17, bass: 'sine', bassVol: 0.16, padVol: 0.07, density: 0.42, extra: ['birds', 'stream'] },
  mountain:   { bpm: 66, root: 50, scale: 'penta', prog: [0, 3, 4, 2], lead: 'triangle', env: 'soft', leadVol: 0.14, bass: 'sine', bassVol: 0.17, padVol: 0.07, density: 0.4, extra: ['wind'], octave: 1 },
  mine:       { bpm: 60, root: 45, scale: 'minor', prog: [0, 5, 3, 4], lead: 'sine', env: 'bell', leadVol: 0.15, bass: 'sine', bassVol: 0.2, padVol: 0.08, density: 0.3, arp: true, extra: ['drip'] },
  ocean:      { bpm: 88, root: 58, scale: 'lydian', prog: [0, 1, 0, 4], lead: 'triangle', env: 'soft', leadVol: 0.15, bass: 'sine', bassVol: 0.18, padVol: 0.07, density: 0.5, extra: ['waves'] },
  island:     { bpm: 100, root: 60, scale: 'penta', prog: [0, 3, 4, 0], lead: 'sine', env: 'marimba', leadVol: 0.22, bass: 'triangle', bassVol: 0.17, padVol: 0.04, density: 0.62, perc: true, extra: ['waves', 'birds'], swing: 0.1 },
  underwater: { bpm: 54, root: 52, scale: 'lydian', prog: [0, 4, 1, 4], lead: 'sine', env: 'soft', leadVol: 0.12, bass: 'sine', bassVol: 0.14, padVol: 0.1, density: 0.28, arp: true, extra: ['bubbles'] },
  interior:   { bpm: 80, root: 65, scale: 'major', prog: [0, 3, 1, 4], lead: 'sine', env: 'bell', leadVol: 0.15, bass: 'triangle', bassVol: 0.14, padVol: 0.04, density: 0.5, octave: 1 },
  shop:       { bpm: 96, root: 63, scale: 'mixo', prog: [0, 3, 6, 3], lead: 'triangle', env: 'pluck', leadVol: 0.15, bass: 'triangle', bassVol: 0.16, padVol: 0.04, density: 0.58, perc: true, swing: 0.15 },
  home:       { bpm: 72, root: 60, scale: 'major', prog: [0, 2, 3, 4], lead: 'sine', env: 'bell', leadVol: 0.14, bass: 'sine', bassVol: 0.15, padVol: 0.06, density: 0.42, octave: 1 },
  christmas:  { bpm: 96, root: 62, scale: 'major', prog: [0, 3, 4, 0], lead: 'sine', env: 'bell', leadVol: 0.2, bass: 'triangle', bassVol: 0.16, padVol: 0.06, density: 0.6, extra: ['sleigh'], swing: 0.1 },
  halloween:  { bpm: 88, root: 50, scale: 'harmonic', prog: [0, 5, 3, 4], lead: 'triangle', env: 'pluck', leadVol: 0.16, bass: 'sine', bassVol: 0.2, padVol: 0.07, density: 0.5, arp: true, extra: ['owl'], swing: 0.2 },
  festival:   { bpm: 116, root: 62, scale: 'major', prog: [0, 4, 5, 3], lead: 'square', env: 'pluck', leadVol: 0.07, bass: 'triangle', bassVol: 0.18, padVol: 0.04, density: 0.75, perc: true },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class Audio {
  ctx: AudioContext | null = null;
  master!: GainNode; music!: GainNode; sfxBus!: GainNode; reverb!: ConvolverNode; verbSend!: GainNode;
  noiseBuf!: AudioBuffer;
  theme: Theme | null = null; themeKey = ''; nightMode = false; rainMode = false;
  nextTime = 0; step = 0; phrases: (number | null)[][] = []; phraseIdx = 0; rng = new RNG(1);
  ambient: AudioNode[] = []; ambTimer = 0;
  musicVol = 0.8; sfxVol = 0.8; muted = false;

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
    this.music = ctx.createGain(); this.music.gain.value = 0; this.music.connect(this.master);
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = this.sfxVol; this.sfxBus.connect(this.master);
    this.reverb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.reverb.buffer = ir;
    this.verbSend = ctx.createGain(); this.verbSend.gain.value = 0.35;
    this.verbSend.connect(this.reverb); this.reverb.connect(this.master);
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  setVolumes(music: number, sfx: number) {
    this.musicVol = music; this.sfxVol = sfx;
    if (!this.ctx) return;
    if (this.theme) this.music.gain.setTargetAtTime(music * 0.5, this.ctx.currentTime, 0.1);
    this.sfxBus.gain.setTargetAtTime(sfx, this.ctx.currentTime, 0.05);
  }

  setMuted(m: boolean) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.1); }

  override: string | null = null;
  /** A short theme for a villager, generated from their name: used during heart events and story scenes. */
  /** Extra instrument layers (0-3) and festival crowd murmur, set by the game each music update. */
  layers = 0; crowd = false;
  villagerTheme(id: string) {
    if (!this.ctx) return;
    let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const scales = ['major', 'lydian', 'mixo', 'dorian', 'penta'];
    const progs = [[0, 4, 5, 3], [0, 3, 4, 0], [0, 5, 3, 4], [0, 1, 0, 4], [0, 3, 1, 4]];
    const envs: Env[] = ['bell', 'pluck', 'soft', 'marimba'];
    THEMES['npc:' + id] = { bpm: 70 + (h % 30), root: 55 + (h % 10), scale: scales[h % scales.length], prog: progs[(h >>> 3) % progs.length], lead: (h >>> 5) % 2 ? 'sine' : 'triangle', env: envs[(h >>> 7) % envs.length], leadVol: 0.18, bass: 'sine', bassVol: 0.15, padVol: 0.07, density: 0.55, swing: ((h >>> 9) % 3) * 0.06 };
    this.override = 'npc:' + id;
    this.setArea(this.override, false, false);
  }
  clearOverride() { this.override = null; this.themeKey = ''; }

  setArea(key: string, night: boolean, rain: boolean, season = -1) {
    if (!this.ctx) return;
    if (this.override && key !== this.override) return;
    const k = `${key}|${night}|${rain}|${season}`;
    if (k === this.themeKey) return;
    const sameArea = this.themeKey.split('|')[0] === key;
    this.themeKey = k;
    const base = THEMES[key] || THEMES.town;
    let th: Theme = { ...base };
    // seasonal flavour: bright in spring, swinging in summer, mellow in autumn, slow and bell-like in winter
    if (season === 0) { th.density += 0.05; th.extra = [...(th.extra || []), 'birds']; th.octave = (th.octave || 0) + (th.env === 'bell' ? 0 : 0); }
    if (season === 1) { th.swing = (th.swing || 0) + 0.08; th.bpm *= 1.04; th.perc = th.perc || key === 'farm'; }
    if (season === 2) { if (th.scale === 'major') th.scale = 'dorian'; th.bpm *= 0.92; th.padVol *= 1.2; }
    if (season === 3) { th.bpm *= 0.85; th.env = 'bell'; th.padVol *= 1.4; th.density *= 0.85; }
    if (night) { th.bpm *= 0.86; th.density *= 0.62; th.leadVol *= 0.8; th.padVol *= 1.3; th.extra = [...(th.extra || []).filter((e) => e !== 'birds' && e !== 'gulls'), ...(['farm', 'town', 'forest', 'mountain', 'station'].includes(key) ? ['crickets'] : [])]; th.perc = false; }
    if (rain) { th.density *= 0.8; th.extra = [...(th.extra || []).filter((e) => e !== 'birds' && e !== 'gulls'), 'rain']; }
    const now = this.ctx.currentTime;
    this.music.gain.cancelScheduledValues(now);
    this.music.gain.setTargetAtTime(0, now, sameArea ? 0.3 : 0.15);
    const swap = () => {
      this.theme = th; this.step = 0; this.phraseIdx = 0;
      this.rng = new RNG(Math.floor(Math.random() * 1e9));
      this.phrases = [this.genPhrase(), this.genPhrase()];
      this.nextTime = this.ctx!.currentTime + 0.1;
      this.stopAmbient(); this.startAmbient(th.extra || []);
      this.music.gain.setTargetAtTime(this.musicVol * 0.5, this.ctx!.currentTime, 0.6);
    };
    setTimeout(swap, sameArea ? 900 : 500);
  }

  private genPhrase(): (number | null)[] {
    const th = this.theme!; const r = this.rng;
    const notes: (number | null)[] = [];
    let deg = th.prog[0] + 2;
    for (let bar = 0; bar < 4; bar++) {
      const chord = th.prog[bar];
      for (let s = 0; s < 8; s++) {
        const strong = s % 4 === 0;
        const p = th.density * (strong ? 1.35 : s % 2 === 0 ? 0.95 : 0.55);
        if (r.next() < p) {
          if (strong) deg = chord + r.pick([0, 2, 4, 7]);
          else deg += r.pick([-2, -1, -1, 1, 1, 2, 0, 3]);
          deg = Math.max(-2, Math.min(10, deg));
          notes.push(deg);
        } else notes.push(null);
      }
    }
    // gentle cadence: end the phrase on the root
    notes[28] = th.prog[3] + 4; notes[30] = null; notes[31] = null;
    return notes;
  }

  private degToMidi(deg: number, oct = 0) {
    const sc = SCALES[this.theme!.scale]; const n = sc.length;
    const o = Math.floor(deg / n); const i = ((deg % n) + n) % n;
    return this.theme!.root + sc[i] + (o + oct) * 12;
  }

  private voice(t: number, midi: number, dur: number, type: OscillatorType, vol: number, env: Env | 'pad' | 'bass', dest: AudioNode = this.music) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi);
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = type === 'square' ? 1800 : 4000;
    o.connect(f); f.connect(g); g.connect(dest);
    if (dest === this.music) { const s = ctx.createGain(); s.gain.value = env === 'bass' ? 0.1 : 0.5; g.connect(s); s.connect(this.verbSend); }
    let end = t + dur;
    g.gain.setValueAtTime(0.0001, t);
    switch (env) {
      case 'pluck': g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur * 1.6 + 0.2); end = t + dur * 1.6 + 0.25; break;
      case 'marimba': g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.35); end = t + 0.4;
        { const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(midi) * 4; const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.3, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.06); o2.connect(g2); g2.connect(dest); o2.start(t); o2.stop(t + 0.1); }
        break;
      case 'bell': g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur * 2.5 + 0.4); end = t + dur * 2.5 + 0.45;
        { const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(midi) * 2.005; const g2 = ctx.createGain(); g2.gain.setValueAtTime(vol * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.5); o2.connect(g2); g2.connect(dest); o2.start(t); o2.stop(t + 0.55); }
        break;
      case 'soft': g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.35); end = t + dur + 0.4; break;
      case 'pad': g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6); end = t + dur + 0.65; f.frequency.value = 1200; break;
      case 'bass': g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95); end = t + dur; f.frequency.value = 900; break;
    }
    o.start(t); o.stop(end + 0.05);
  }

  private noiseHit(t: number, vol: number, freq: number, dur: number, type: BiquadFilterType = 'highpass', dest: AudioNode = this.music) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.02);
  }

  /** Called every frame; schedules music a little ahead of time. */
  tick(dt: number) {
    if (!this.ctx || !this.theme) return;
    const th = this.theme;
    const eighth = 60 / th.bpm / 2;
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      const t0 = this.nextTime + (this.step % 2 === 1 ? (th.swing || 0) * eighth : 0);
      const bar = Math.floor(this.step / 8) % 4, s = this.step % 8;
      const chord = th.prog[bar];
      if (s === 0) {
        for (const k of [0, 2, 4]) this.voice(t0, this.degToMidi(chord + k, -1), eighth * 8, 'sine', th.padVol, 'pad');
        this.voice(t0, this.degToMidi(chord, -2), eighth * 3, th.bass, th.bassVol, 'bass');
      }
      if (s === 4) this.voice(t0, this.degToMidi(chord + (this.rng.next() < 0.5 ? 4 : 0), -2), eighth * 3, th.bass, th.bassVol * 0.85, 'bass');
      if (th.arp) { const k = [0, 2, 4, 7, 4, 2, 0, 2][s]; this.voice(t0, this.degToMidi(chord + k, 0), eighth * 1.5, 'sine', th.leadVol * 0.45, 'bell'); }
      const ph = this.phrases[[0, 0, 1, 0][this.phraseIdx % 4]];
      const n = ph[(this.step % 32)];
      if (n !== null && n !== undefined && !(th.arp && this.rng.next() < 0.5)) {
        let len = 1; while (len < 3 && ph[(this.step + len) % 32] === null && this.rng.next() < 0.6) len++;
        this.voice(t0, this.degToMidi(n, th.octave || 0), eighth * len, th.lead, th.leadVol, th.env);
      }
      if (th.perc) {
        if (s % 2 === 1) this.noiseHit(t0, 0.035, 6000, 0.05);
        if (s === 0 || s === 4) this.noiseHit(t0, 0.06, 140, 0.12, 'lowpass');
      }
      // dynamic layers: more instruments join as your friendships, farm and town grow (see present4)
      if (this.layers >= 1 && s % 4 === 2) this.voice(t0, this.degToMidi(chord + 2, 0), eighth * 2, 'triangle', th.leadVol * 0.35, 'soft');
      if (this.layers >= 2 && s % 2 === 1) this.noiseHit(t0, 0.018, 9000, 0.03);
      if (this.layers >= 3 && n !== null && n !== undefined && s % 4 === 0) this.voice(t0 + eighth, this.degToMidi(n + 4, (th.octave || 0) + 1), eighth, 'sine', th.leadVol * 0.3, 'bell');
      if (this.crowd && this.rng.next() < 0.35) { const f = 300 + this.rng.next() * 500; this.noiseHit(t0, 0.03 + this.rng.next() * 0.03, f, 0.18, 'bandpass'); }
      if (th.extra?.includes('sleigh')) { this.noiseHit(t0, s % 2 ? 0.02 : 0.035, 8000, 0.08); if (s % 4 === 2) this.voice(t0, 96, 0.05, 'sine', 0.03, 'bell'); }
      this.nextTime += eighth;
      this.step++;
      if (this.step % 32 === 0) {
        this.phraseIdx++;
        if (this.phraseIdx % 8 === 0) this.phrases = [this.genPhrase(), this.genPhrase()];
      }
    }
    // occasional ambient events
    this.ambTimer -= dt;
    if (this.ambTimer <= 0) {
      this.ambTimer = 0.4 + Math.random() * 1.8;
      const ex = th.extra || [];
      const t = this.ctx.currentTime + 0.05;
      if (ex.includes('birds') && Math.random() < 0.5) this.chirp(t);
      if (ex.includes('gulls') && Math.random() < 0.15) this.gull(t);
      if (ex.includes('drip') && Math.random() < 0.5) this.voice(t, 84 + Math.floor(Math.random() * 8), 0.05, 'sine', 0.06, 'bell');
      if (ex.includes('bubbles') && Math.random() < 0.6) for (let i = 0; i < 3; i++) this.blip(t + i * 0.07, 600 + Math.random() * 600, 0.03);
      if (ex.includes('owl') && Math.random() < 0.12) { this.voice(t, 67, 0.25, 'sine', 0.05, 'soft'); this.voice(t + 0.35, 64, 0.4, 'sine', 0.05, 'soft'); }
      if (ex.includes('crickets') && Math.random() < 0.7) for (let i = 0; i < 4; i++) this.voice(t + i * 0.05, 100, 0.02, 'square', 0.008, 'pluck');
    }
  }

  private chirp(t: number) {
    const ctx = this.ctx!;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain();
      const f0 = 2400 + Math.random() * 1600, tt = t + i * 0.11;
      o.frequency.setValueAtTime(f0, tt); o.frequency.exponentialRampToValueAtTime(f0 * 1.4, tt + 0.06);
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.025, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, tt + 0.08);
      o.connect(g); g.connect(this.music); o.start(tt); o.stop(tt + 0.1);
    }
  }
  private gull(t: number) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.type = 'sawtooth'; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500;
    o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(900, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.02, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.4);
    o.connect(f); f.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.45);
  }
  private blip(t: number, f0: number, vol: number, dest: AudioNode = this.music) {
    const ctx = this.ctx!; const o = ctx.createOscillator(); o.type = 'sine'; const g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.8, t + 0.06);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.1);
  }

  private startAmbient(extra: string[]) {
    const ctx = this.ctx!;
    const loop = (freq: number, type: BiquadFilterType, vol: number, lfo = 0) => {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
      const g = ctx.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master);
      if (lfo) { const l = ctx.createOscillator(); l.frequency.value = lfo; const lg = ctx.createGain(); lg.gain.value = vol * 0.8; l.connect(lg); lg.connect(g.gain); l.start(); this.ambient.push(l); }
      src.start(); this.ambient.push(src);
    };
    if (extra.includes('waves')) loop(500, 'lowpass', 0.06, 0.12);
    if (extra.includes('stream')) loop(2200, 'bandpass', 0.018);
    if (extra.includes('wind')) loop(700, 'bandpass', 0.025, 0.07);
    if (extra.includes('rain')) loop(3500, 'highpass', 0.04);
  }
  private stopAmbient() { for (const n of this.ambient) { try { (n as any).stop(); } catch {} } this.ambient = []; }

  /** A tiny procedural "voice" blip per letter while a villager's text types out. Each speaker has their own pitch and timbre. */
  speak(key: string, ch: string, kid = false) {
    if (!this.ctx || this.muted || !/[a-z0-9]/i.test(ch)) return;
    let h = 0; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    const base = (kid ? 300 : 140) + (h % 200);
    const vowel = 'aeiouy'.indexOf(ch.toLowerCase());
    const f = base * (vowel >= 0 ? 1 + vowel * 0.06 : 0.92 + (ch.charCodeAt(0) % 5) * 0.02);
    const t = this.ctx.currentTime + 0.005;
    const o = this.ctx.createOscillator(); o.type = (['square', 'triangle', 'sine', 'sawtooth'] as OscillatorType[])[(h >> 4) & 3];
    const flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1400 + (h % 900);
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (vowel >= 0 ? 1.08 : 0.94), t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.07);
    o.connect(flt); flt.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + 0.09);
  }

  // ======================= SFX =======================
  sfx(name: string) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + 0.01; const d = this.sfxBus;
    const tone = (f: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, f2?: number, at = 0) => {
      const o = this.ctx!.createOscillator(); o.type = type; const g = this.ctx!.createGain();
      o.frequency.setValueAtTime(f, t + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur);
      g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0005, t + at + dur);
      o.connect(g); g.connect(d); o.start(t + at); o.stop(t + at + dur + 0.02);
    };
    switch (name) {
      case 'hoe': this.noiseHit(t, 0.25, 500, 0.12, 'lowpass', d); tone(140, 0.1, 'sine', 0.25, 60); break;
      case 'water': this.noiseHit(t, 0.12, 1500, 0.35, 'bandpass', d); this.noiseHit(t + 0.08, 0.08, 2500, 0.25, 'bandpass', d); break;
      case 'chop': this.noiseHit(t, 0.3, 1200, 0.08, 'bandpass', d); tone(220, 0.08, 'triangle', 0.2, 110); break;
      case 'pick': tone(1500, 0.08, 'square', 0.06, 1200); tone(2400, 0.15, 'sine', 0.08); this.noiseHit(t, 0.15, 3000, 0.05, 'highpass', d); break;
      case 'break': this.noiseHit(t, 0.35, 800, 0.25, 'lowpass', d); tone(180, 0.2, 'triangle', 0.15, 70); break;
      case 'cut': this.noiseHit(t, 0.18, 4000, 0.1, 'highpass', d); break;
      case 'pickup': tone(880, 0.08, 'sine', 0.15, 1320); tone(1320, 0.1, 'sine', 0.1, 1760, 0.06); break;
      case 'coin': tone(988, 0.08, 'square', 0.06); tone(1319, 0.25, 'square', 0.06, undefined, 0.08); break;
      case 'door': tone(160, 0.12, 'triangle', 0.25, 90); this.noiseHit(t, 0.1, 400, 0.1, 'lowpass', d); break;
      case 'star': [0, 4, 7, 12, 16, 19].forEach((n, i) => tone(mtof(84 + n), 0.5, 'sine', 0.1, undefined, i * 0.06)); break;
      case 'cast': this.noiseHit(t, 0.15, 2000, 0.3, 'bandpass', d); break;
      case 'splash': this.noiseHit(t, 0.25, 900, 0.3, 'lowpass', d); break;
      case 'bite': tone(1400, 0.06, 'square', 0.08); tone(1400, 0.06, 'square', 0.08, undefined, 0.1); break;
      case 'catch': [0, 4, 7, 12].forEach((n, i) => tone(mtof(72 + n), 0.25, 'triangle', 0.15, undefined, i * 0.09)); break;
      case 'fail': [7, 4, 0].forEach((n, i) => tone(mtof(64 + n), 0.25, 'triangle', 0.12, undefined, i * 0.12)); break;
      case 'hit': this.noiseHit(t, 0.3, 600, 0.12, 'lowpass', d); tone(300, 0.1, 'square', 0.08, 120); break;
      case 'hurt': tone(400, 0.25, 'square', 0.1, 120); break;
      case 'talk': tone(500 + Math.random() * 300, 0.04, 'triangle', 0.05); break;
      case 'menu': tone(700, 0.05, 'triangle', 0.08); break;
      case 'eat': for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.12, 0.15, 1200, 0.07, 'bandpass', d); break;
      case 'heart': tone(mtof(79), 0.2, 'sine', 0.12); tone(mtof(84), 0.4, 'sine', 0.12, undefined, 0.12); break;
      case 'puzzle': [0, 7, 12].forEach((n, i) => tone(mtof(76 + n), 0.3, 'sine', 0.12, undefined, i * 0.1)); break;
      case 'solve': [0, 4, 7, 11, 12, 16, 19, 24].forEach((n, i) => tone(mtof(72 + n), 0.5, 'sine', 0.1, undefined, i * 0.08)); break;
      case 'wrong': tone(180, 0.3, 'sawtooth', 0.06, 140); break;
      case 'harvest': tone(600, 0.06, 'sine', 0.15, 900); this.noiseHit(t, 0.1, 2000, 0.05, 'bandpass', d); break;
      case 'buy': tone(1200, 0.05, 'square', 0.05); tone(1600, 0.15, 'square', 0.05, undefined, 0.05); break;
      case 'swing': this.noiseHit(t, 0.12, 2500, 0.12, 'bandpass', d); break;
      case 'ladder': [0, 3, 7].forEach((n, i) => tone(mtof(60 - n), 0.15, 'triangle', 0.12, undefined, i * 0.08)); break;
      case 'sleep': [12, 7, 4, 0].forEach((n, i) => tone(mtof(72 + n), 0.6, 'sine', 0.1, undefined, i * 0.25)); break;
      case 'firework': { tone(300 + Math.random() * 300, 0.5, 'sine', 0.05, 1500); this.noiseHit(t + 0.5, 0.25, 600, 0.6, 'lowpass', d); this.noiseHit(t + 0.55, 0.1, 5000, 0.5, 'highpass', d); break; }
      case 'whistle': { for (const [f, at] of [[740, 0], [880, 0.02], [740, 0.55], [880, 0.57]] as [number, number][]) { const o = this.ctx.createOscillator(); o.type = 'triangle'; const gg = this.ctx.createGain(); o.frequency.setValueAtTime(f * 0.97, t + at); o.frequency.linearRampToValueAtTime(f, t + at + 0.08); gg.gain.setValueAtTime(0.0001, t + at); gg.gain.linearRampToValueAtTime(0.035, t + at + 0.06); gg.gain.setValueAtTime(0.035, t + at + 0.35); gg.gain.exponentialRampToValueAtTime(0.0005, t + at + 0.5); o.connect(gg); gg.connect(this.verbSend); gg.connect(d); o.start(t + at); o.stop(t + at + 0.55); } break; }
      case 'cook': this.noiseHit(t, 0.12, 3000, 0.5, 'bandpass', d); tone(880, 0.1, 'sine', 0.1, 1320, 0.4); break;
      case 'craft': tone(500, 0.06, 'square', 0.05); tone(700, 0.06, 'square', 0.05, undefined, 0.08); tone(1000, 0.15, 'triangle', 0.08, undefined, 0.16); break;
      case 'crow': tone(900, 0.15, 'sawtooth', 0.04, 600); tone(850, 0.15, 'sawtooth', 0.04, 550, 0.2); break;
      case 'moo': { const o = this.ctx.createOscillator(); o.type = 'sawtooth'; const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = this.ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.linearRampToValueAtTime(110, t + 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); o.connect(f); f.connect(g); g.connect(d); o.start(t); o.stop(t + 0.75); break; }
      case 'cluck': for (let i = 0; i < 3; i++) tone(700 + i * 80, 0.05, 'square', 0.04, 500, i * 0.08); break;
      case 'meow': tone(700, 0.35, 'triangle', 0.08, 1000); break;
      case 'bark': tone(300, 0.08, 'sawtooth', 0.08, 200); tone(320, 0.08, 'sawtooth', 0.08, 200, 0.15); break;
    }
  }
}
