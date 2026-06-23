/** 8-bit 风格音效与 BGM（Web Audio API 合成，无需外部文件） */
export class MarioAudio {
  constructor() {
    this.ctx = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.muted = false;
    this.bgmGain = null;
    this.sfxGain = null;
  }

  init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.bgmGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.12;
    this.sfxGain.gain.value = 0.25;
    this.bgmGain.connect(this.ctx.destination);
    this.sfxGain.connect(this.ctx.destination);
  }

  resume() {
    this.init();
    if (this.ctx.state === "suspended") this.ctx.resume();
  }

  tone(freq, dur, type = "square", gain = 0.15, dest = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(t);
    osc.stop(t + dur);
  }

  noise(dur, gain = 0.08) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * dur;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  playJump() {
    this.resume();
    this.tone(300, 0.08, "square", 0.12);
    setTimeout(() => this.tone(450, 0.1, "square", 0.1), 40);
  }

  playCoin() {
    this.resume();
    this.tone(988, 0.05, "square", 0.12);
    setTimeout(() => this.tone(1319, 0.08, "square", 0.12), 50);
  }

  playPowerUp() {
    this.resume();
    [262, 330, 392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.09, "square", 0.14), i * 70);
    });
  }

  playStomp() {
    this.resume();
    this.tone(180, 0.06, "triangle", 0.2);
  }

  playDeath() {
    this.resume();
    this.stopBGM();
    [400, 350, 300, 250, 200, 150, 100].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.15, "square", 0.18), i * 120);
    });
  }

  playClear() {
    this.resume();
    this.stopBGM();
    const melody = [523, 659, 784, 1047, 784, 1047, 1319];
    melody.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, "square", 0.16), i * 140);
    });
  }

  playFireball() {
    this.resume();
    this.tone(600, 0.04, "square", 0.08);
  }

  playPipe() {
    this.resume();
    this.tone(220, 0.05, "triangle", 0.1);
  }

  /** 过关 BGM 简化版（Overworld 主旋律片段循环） */
  startBGM() {
    this.resume();
    this.stopBGM();
    const notes = [
      659, 659, 0, 659, 0, 523, 659, 0, 784, 0, 0, 392,
      523, 0, 0, 392, 0, 0, 330, 0, 0, 440, 0, 494,
      466, 440, 0, 392, 659, 784, 880, 0, 698, 784, 0, 659,
      523, 587, 494, 0, 0, 0, 784, 0, 740, 698, 0, 659,
    ];
    const beat = 0.18;
    this.bgmStep = 0;
    this.bgmTimer = setInterval(() => {
      const f = notes[this.bgmStep % notes.length];
      if (f > 0) this.tone(f, beat * 0.9, "square", 0.06, this.bgmGain);
      this.bgmStep++;
    }, beat * 1000);
  }

  stopBGM() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audio = new MarioAudio();
