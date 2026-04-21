export class AudioSystem {
  constructor() {
    this.ctx = null;
    this.sirenNode = null;
    this.sirenT = 0;
  }

  init() {
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }

  createEngine() {
    if (!this.ctx) return null;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 700;
    osc.type = 'sawtooth';
    osc.connect(filt); filt.connect(gain); gain.connect(this.ctx.destination);
    gain.gain.value = 0;
    osc.start();
    return { osc, gain };
  }

  driveEngine(node, speed, active) {
    if (!node || !this.ctx) return;
    node.osc.frequency.setTargetAtTime(90 + Math.abs(speed) * 2.2, this.ctx.currentTime, 0.08);
    node.gain.gain.setTargetAtTime(active ? 0.055 : 0, this.ctx.currentTime, 0.08);
  }

  beep(freq = 440, dur = 0.15, vol = 0.18) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.connect(g); g.connect(this.ctx.destination);
    o.frequency.value = freq; g.gain.value = vol; o.start();
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.stop(this.ctx.currentTime + dur);
  }

  updateSiren(active, dt) {
    if (!this.ctx) return;
    if (active && !this.sirenNode) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square'; o.connect(g); g.connect(this.ctx.destination);
      g.gain.value = 0.07; o.start();
      this.sirenNode = { osc: o, gain: g };
    }
    if (!active && this.sirenNode) {
      this.sirenNode.osc.stop(); this.sirenNode = null; this.sirenT = 0;
    }
    if (this.sirenNode) {
      this.sirenT += dt;
      const f = 480 + Math.sin(this.sirenT * Math.PI * 1.8) * 280;
      this.sirenNode.osc.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.05);
    }
  }
}
