// Every sound in the house is made here from oscillators and filtered noise (no recordings):
// footfalls on boards, the torch's click and whine, breath that quickens, a room tone that
// thins to almost nothing, and the sounds of the thing, placed in 3D around the listener
// with HRTF panning so a creak behind the left shoulder is heard behind the left shoulder.

export class HouseSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.tone = null;
    this.breathGain = null;
    this.heartTimer = 0;
    this.heartRate = 0;
    this.listener = null;
  }

  /** Audio starts on the first click (browsers require a gesture). */
  start() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    this.master.connect(comp).connect(ctx.destination);
    this.reverb = this.makeRoomReverb();
    this.reverb.connect(this.master);
    // A seconds-long buffer of white noise every noisy sound reads from.
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = Math.random() * 2 - 1;
    this.startRoomTone();
    this.startBreath();
  }

  /** A short dark reverb: an impulse of decaying filtered noise, so rooms sound like rooms. */
  makeRoomReverb() {
    const ctx = this.ctx;
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.6);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i += 1) {
        lp += ((Math.random() * 2 - 1) - lp) * 0.25;
        data[i] = lp * (1 - i / len) ** 2.4;
      }
    }
    conv.buffer = ir;
    const g = ctx.createGain();
    g.gain.value = 0.35;
    conv.connect(g);
    conv.output = g;
    return { connect: (n) => g.connect(n), input: conv };
  }

  noiseSource(loop = false) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = loop;
    src.loopStart = Math.random();
    return src;
  }

  /** The house's room tone: a low filtered rumble whose level the tension sets. */
  startRoomTone() {
    const ctx = this.ctx;
    const src = this.noiseSource(true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 140;
    const g = ctx.createGain();
    g.gain.value = 0.18;
    const hum = ctx.createOscillator();
    hum.frequency.value = 49;
    const hg = ctx.createGain();
    hg.gain.value = 0.012;
    hum.connect(hg).connect(this.master);
    src.connect(lp).connect(g).connect(this.master);
    src.start();
    hum.start();
    this.tone = { gain: g, filter: lp, hum: hg };
  }

  /** Breath: band-passed noise swelling in and out; its rate and loudness follow fear. */
  startBreath() {
    const ctx = this.ctx;
    const src = this.noiseSource(true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(bp).connect(g).connect(this.master);
    src.start();
    this.breathGain = g;
    this.breathFilter = bp;
    this.breathPhase = 0;
  }

  /** Sets how afraid the body is (0 calm, 1 terrified) and how quiet the frame is (0 hush, 1 loud). */
  update(dt, fear, hush, listenerPos, listenerYaw) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.breathPhase += dt * (0.28 + fear * 0.9);
    const swell = Math.max(0, Math.sin(this.breathPhase * Math.PI * 2)) ** 2;
    this.breathGain.gain.setTargetAtTime((0.015 + fear * 0.08) * swell, t, 0.05);
    this.breathFilter.frequency.setTargetAtTime(700 + fear * 900, t, 0.2);
    this.tone.gain.gain.setTargetAtTime(0.05 + hush * 0.22, t, 0.4);
    this.tone.filter.frequency.setTargetAtTime(90 + hush * 160, t, 0.4);
    if (fear > 0.35) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = 60 / (70 + fear * 80);
        this.heartbeat(0.25 + fear * 0.5);
      }
    }
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.setValueAtTime(listenerPos.x, t);
      l.positionY.setValueAtTime(listenerPos.y, t);
      l.positionZ.setValueAtTime(listenerPos.z, t);
      l.forwardX.setValueAtTime(-Math.sin(listenerYaw), t);
      l.forwardY.setValueAtTime(0, t);
      l.forwardZ.setValueAtTime(-Math.cos(listenerYaw), t);
      l.upX.setValueAtTime(0, t);
      l.upY.setValueAtTime(1, t);
      l.upZ.setValueAtTime(0, t);
    }
  }

  heartbeat(level) {
    const ctx = this.ctx;
    for (const [delay, gainScale] of [[0, 1], [0.16, 0.7]]) {
      const o = ctx.createOscillator();
      o.frequency.value = 52;
      const g = ctx.createGain();
      const t = ctx.currentTime + delay;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level * gainScale * 0.5, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.2);
    }
  }

  /** A footfall on old boards: a thump and a short creak, softer when creeping. */
  footstep(pace) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const level = pace === 'hurry' ? 0.5 : pace === 'creep' ? 0.08 : 0.22;
    const t = ctx.currentTime;
    const src = this.noiseSource();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380 + Math.random() * 120;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(lp).connect(g).connect(this.master);
    g.connect(this.reverb.input);
    src.start(t);
    src.stop(t + 0.15);
    if (Math.random() < 0.18) this.creak(null, level * 0.6);
  }

  /** A board or hinge creak: a slowly swept resonant noise. Placed in space when `at` is given. */
  creak(at, level = 0.3) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = this.noiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 18;
    bp.frequency.setValueAtTime(320 + Math.random() * 200, t);
    bp.frequency.linearRampToValueAtTime(180 + Math.random() * 140, t + 0.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.08);
    g.gain.linearRampToValueAtTime(0, t + 0.55);
    src.connect(bp).connect(g);
    this.route(g, at);
    src.start(t);
    src.stop(t + 0.6);
  }

  /** Connects a sound either straight to the ears or through a 3D panner at `at`. */
  route(node, at) {
    if (!at) {
      node.connect(this.master);
      node.connect(this.reverb.input);
      return;
    }
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = 1.2;
    p.rolloffFactor = 1.4;
    p.positionX.value = at.x;
    p.positionY.value = at.y ?? 1.2;
    p.positionZ.value = at.z;
    node.connect(p);
    p.connect(this.master);
    p.connect(this.reverb.input);
  }

  /** One clock's tick at its place on the wall: a short dry knock, pitched by the clock. */
  clockTick(at, level = 0.2) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + Math.random() * 0.06;
    const src = this.noiseSource();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800 + ((at.x * 997 + at.z * 431) % 1400);
    bp.Q.value = 9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    src.connect(bp).connect(g);
    this.route(g, at);
    src.start(t);
    src.stop(t + 0.05);
  }

  /** A clock stopping: its last tick catches, the spring lets go with a soft whirr. */
  clockStop(at) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(30, t + 0.35);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    o.connect(lp).connect(g);
    this.route(g, at);
    o.start(t);
    o.stop(t + 0.45);
  }

  /** The torch switch: two clicks. */
  click() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const src = this.noiseSource();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(hp).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + 0.05);
  }

  /** A low falling tone with a breathy edge: the sting when the quiet ends. */
  sting(level = 0.6) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    for (const f of [73, 77.8, 110]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 2.4);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1800, t);
      lp.frequency.exponentialRampToValueAtTime(200, t + 2.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level * 0.2, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(lp).connect(g).connect(this.master);
      g.connect(this.reverb.input);
      o.start(t);
      o.stop(t + 2.7);
    }
  }

  /** The thing's own sound at a place: a dry tick, like a fingernail on lacquer, or a long exhale. */
  thingSound(at, kind = 'tick', level = 0.35) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (kind === 'tick') {
      for (let i = 0; i < 3; i += 1) {
        const src = this.noiseSource();
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 3200 + Math.random() * 1500;
        bp.Q.value = 6;
        const g = ctx.createGain();
        const ti = t + i * (0.07 + Math.random() * 0.05);
        g.gain.setValueAtTime(level, ti);
        g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.025);
        src.connect(bp).connect(g);
        this.route(g, at);
        src.start(ti);
        src.stop(ti + 0.04);
      }
    } else {
      const src = this.noiseSource();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(500, t);
      bp.frequency.linearRampToValueAtTime(260, t + 1.6);
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.5);
      g.gain.linearRampToValueAtTime(0, t + 1.8);
      src.connect(bp).connect(g);
      this.route(g, at);
      src.start(t);
      src.stop(t + 1.9);
    }
  }

  /** A soft chime for picking something up, pitched to the one colour's cold green. */
  pickup() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [660, 990].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t + i * 0.09);
      g.gain.linearRampToValueAtTime(0.08, t + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 1.2);
      o.connect(g).connect(this.master);
      g.connect(this.reverb.input);
      o.start(t + i * 0.09);
      o.stop(t + i * 0.09 + 1.3);
    });
  }
}
