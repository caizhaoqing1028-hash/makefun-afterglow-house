// The resource readout, top left and always legible even when the frame is shrunk: your pulse
// (it climbs as something nears you in the dark), battery as
// a bar and a percent, how far the beam still reaches, spare batteries and tins of paint, how much paint around you
// still holds light, the night and the room. Centre screen it prints what the Unlit has learned,
// and the line the house wants you to read. Plain HTML over the canvas, so text stays sharp.

const CSS = `
.hud { position: fixed; inset: 0; pointer-events: none; font-family: Georgia, 'Times New Roman', serif; color: #cfeee0; text-shadow: 0 0 6px #000, 0 0 2px #000; }
.hud .panel { position: absolute; left: 22px; top: 86px; padding: 9px 13px 9px 12px; background: rgba(2,6,5,0.42); border-left: 3px solid #8cffc0; min-width: 230px; }
.hud .row { display: flex; align-items: center; gap: 9px; font-size: 17px; letter-spacing: 1px; margin: 2px 0; }
.hud .label { width: 100px; font-size: 12.5px; letter-spacing: 3px; color: #8fb9a6; }
.hud .bar { position: relative; width: 124px; height: 12px; border: 1px solid #8cffc0; }
.hud .bar i { position: absolute; left: 0; top: 0; bottom: 0; background: #8cffc0; box-shadow: 0 0 10px #8cffc0; }
.hud .big { font-size: 22px; font-weight: bold; color: #e9fff4; }
.hud .where { position: absolute; left: 24px; bottom: 18px; font-size: 18px; letter-spacing: 3px; color: #a8cbbb; }
.hud .goal { position: absolute; right: 26px; top: 88px; max-width: 440px; text-align: right; font-size: 19px; color: #cfeee0; letter-spacing: 1px; }
.hud .goal b { display: block; font-size: 14px; letter-spacing: 4px; color: #8cffc0; margin-bottom: 4px; }
.hud .learned { position: absolute; left: 50%; top: 70%; transform: translateX(-50%); text-align: center; font-size: 30px; letter-spacing: 3px; color: #b8ffd8; opacity: 0; transition: opacity 0.8s; white-space: nowrap; }
.hud .learned small { display: block; font-size: 15px; letter-spacing: 6px; color: #8cffc0; margin-bottom: 6px; }
.hud .prompt { position: absolute; left: 50%; bottom: 18%; transform: translateX(-50%); font-size: 20px; letter-spacing: 2px; color: #e2fff1; opacity: 0; transition: opacity 0.3s; }
.hud .rule { position: absolute; left: 0; right: 0; top: 0; padding: 14px 0 12px; text-align: center; font-size: 24px; letter-spacing: 6px; color: #b8ffd8; background: linear-gradient(rgba(0,0,0,0.75), rgba(0,0,0,0)); white-space: nowrap; }
.hud .rule small { display: block; margin-top: 5px; font-size: 13px; letter-spacing: 5px; color: #7fae98; }
.hud .mini { position: absolute; left: auto; top: auto; right: 22px; bottom: 44px; width: 210px; height: 210px; border: 1px solid rgba(140,255,192,0.5); }
.hud .keystrip { position: absolute; right: 22px; bottom: 16px; font-size: 12px; letter-spacing: 1px; color: #8fb9a6; }
.hud .keystrip b { color: #e9fff4; font-weight: normal; border: 1px solid #4b7a66; padding: 0 4px; margin: 0 2px; }
@media (max-width: 1240px) { .hud .where { bottom: 40px; font-size: 15px; } .hud .mini { width: 170px; height: 170px; } .hud .learned { font-size: 22px; max-width: 70vw; white-space: normal; } }
.hud.minimal .panel, .hud.minimal .goal, .hud.minimal .rule, .hud.minimal .mini, .hud.minimal .keystrip { display: none; }
.hud .tag { position: absolute; padding: 4px 10px 5px 11px; border-left: 2px solid #8cffc0; background: rgba(0,0,0,0.62); font-size: 17px; letter-spacing: 1px; color: #e2fff1; white-space: nowrap; }
.hud .tag b { color: #8cffc0; font-weight: normal; letter-spacing: 3px; }
.hud .tag small { display: block; font-size: 14px; color: #bfe0d0; letter-spacing: 0.5px; }
.hud .tag.lit { border-left: 2px dashed #8cffc0; background: rgba(0,20,10,0.6); }
.hud .tag.lit::before { content: ''; position: absolute; left: -9px; bottom: -9px; width: 8px; height: 8px; border-radius: 50%; background: #8cffc0; box-shadow: 0 0 10px #8cffc0; }
.hud .goal i { display: block; font-style: normal; font-size: 14px; letter-spacing: 4px; color: #8cffc0; margin: 12px 0 4px; }
.hud .goal em { display: block; font-style: normal; font-size: 14px; color: #b8ffd8; white-space: nowrap; }
.hud .reticle { position: absolute; left: 50%; top: 50%; width: 4px; height: 4px; margin: -2px; border-radius: 50%; background: rgba(200,255,225,0.5); }
`;

export class ResourceReadout {
  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="rule">IT CAN ONLY STAND WHERE YOUR LIGHT HAS FADED<small>13 ROOMS × 3 NIGHTS × 4 THINGS IN THE DARK × 4 HABITS IT LEARNS</small></div>
      <div class="panel">
        <div class="row"><span class="label">PULSE</span><span class="big" data-k="pulse">72</span><span data-k="pulseword" style="font-size:14px;letter-spacing:2px;color:#8fb9a6">BPM · CALM</span></div>
        <div class="row"><span class="label">BATTERY</span><span class="bar"><i data-k="battery"></i></span><span class="big" data-k="pct">100%</span></div>
        <div class="row"><span class="label">REACH</span><span class="big" data-k="reach">6.2 m</span><span data-k="beam" style="font-size:14px;letter-spacing:2px;color:#8fb9a6">WIDE</span></div>
        <div class="row"><span class="label">AFTERGLOW</span><span class="bar"><i data-k="glow"></i></span><span data-k="glowpct">0%</span></div>
        <div class="row"><span class="label">SPARES</span><span data-k="spares" style="font-size:20px">▮</span></div>
        <div class="row"><span class="label">NOISE</span><span class="bar"><i data-k="noise"></i></span><span data-k="noiseword" style="font-size:14px;letter-spacing:2px;color:#8fb9a6">QUIET</span></div>
        <div class="row"><span class="label">PAINT</span><span data-k="paint" style="font-size:20px">◆</span><span data-k="daub" style="font-size:14px;letter-spacing:2px;color:#8fb9a6"></span></div>
      </div>
      <div class="goal" data-k="goal"></div>
      <div class="where" data-k="where"></div>
      <div class="learned" data-k="learned"><small>IT HAS LEARNED</small><span></span></div>
      <div class="prompt" data-k="prompt"></div>
      <div class="reticle"></div>
      <canvas class="mini" width="210" height="210"></canvas>
      <div class="keystrip"><b>WASD</b> walk <b>CTRL</b> creep <b>F</b> torch <b>RMB</b> narrow <b>Q</b> paint <b>E</b> take · hide <b>M</b> plan <b>H</b> readout</div>
      <div data-k="tags"></div>`;
    document.body.appendChild(this.root);
    this.k = {};
    for (const el of this.root.querySelectorAll('[data-k]')) this.k[el.dataset.k] = el;
    this.learnedTimer = 0;
    this.mini = this.root.querySelector('.mini');
  }

  /**
   * Labels on the things you can see right now: what each is, how far, and its rule. `seen` is
   * [{name, rule, distance, sx, sy}] in screen pixels.
   */
  tagThings(seen) {
    // A label sits beside its thing, on whichever side has room.
    this.k.tags.innerHTML = seen.map((t) => {
      const side = t.sx > window.innerWidth * 0.62 ? `right:${Math.round(window.innerWidth - t.sx + 52)}px;border-left:none;border-right:2px solid #8cffc0;text-align:right` : `left:${Math.round(t.sx)}px`;
      return `<div class="tag${t.lit ? ' lit' : ''}" style="${side};top:${Math.round(t.sy)}px"><b>${t.name}</b> · ${t.distance.toFixed(1)} m<small>${t.rule}</small></div>`;
    }).join('');
  }

  show(on) {
    this.root.style.display = on ? '' : 'none';
  }

  /** H: the frame to yourself, only the labels on what you can see and where you are. */
  toggleMinimal() {
    this.root.classList.toggle('minimal');
  }

  update(dt, { noise = 0, pulse = 72, battery, torch, paint, glowAround, night, nightName, roomName, goal, prompt, learned = [] }) {
    const pct = battery.percent;
    this.k.battery.style.width = `${pct}%`;
    this.k.pct.textContent = `${pct}%`;
    this.k.reach.textContent = torch.on && pct > 0 ? `${torch.reach().toFixed(1)} m` : 'DARK';
    this.k.beam.textContent = !torch.on ? 'OFF' : torch.narrow ? 'NARROW' : 'WIDE';
    this.k.glow.style.width = `${Math.round(glowAround * 100)}%`;
    this.k.glowpct.textContent = `${Math.round(glowAround * 100)}%`;
    this.k.spares.textContent = battery.spares > 0 ? '▮ '.repeat(battery.spares).trim() : 'NONE';
    this.k.pulse.textContent = `${Math.round(pulse)}`;
    this.k.pulseword.textContent = `BPM · ${pulse > 125 ? 'IT IS CLOSE' : pulse > 95 ? 'UNEASY' : 'CALM'}`;
    this.k.pulse.style.color = pulse > 125 ? '#b8ffd8' : '#e9fff4';
    this.k.noise.style.width = `${Math.round(noise * 100)}%`;
    this.k.noiseword.textContent = noise > 0.6 ? 'LOUD' : noise > 0.15 ? 'HEARD' : 'QUIET';
    if (paint) {
      this.k.paint.textContent = paint.tins > 0 ? '◆ '.repeat(paint.tins).trim() : 'NONE';
      const fresh = paint.fresh();
      this.k.daub.textContent = fresh.length ? `Q · WET ${Math.ceil(Math.max(...fresh.map((d) => d.left)))}s` : 'Q TO DAUB';
    }
    this.k.where.textContent = `NIGHT ${night + 1} · ${nightName.toUpperCase()} · ${roomName.toUpperCase()}`;
    const habits = learned.length ? learned.map((l) => `<em>${l.words}</em>`).join('') : '<em>nothing yet · it is watching</em>';
    this.k.goal.innerHTML = goal ? `<b>TONIGHT</b>${goal}<i>IT HAS LEARNED</i>${habits}` : '';
    this.k.prompt.textContent = prompt ?? '';
    this.k.prompt.style.opacity = prompt ? 1 : 0;
    if (this.learnedTimer > 0) {
      this.learnedTimer -= dt;
      if (this.learnedTimer <= 0) this.k.learned.style.opacity = 0;
    }
  }

  /** Prints what the Unlit has learned across the middle of the screen. */
  announceLearned(words, seconds = 6) {
    this.k.learned.querySelector('span').textContent = words;
    this.k.learned.style.opacity = 1;
    this.learnedTimer = seconds;
  }
}
