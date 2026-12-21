// The resource readout, top left and always legible even when the frame is shrunk: battery as
// a bar and a percent, how far the beam still reaches, spare batteries and tins of paint, how much paint around you
// still holds light, the night and the room. Centre screen it prints what the Unlit has learned,
// and the line the house wants you to read. Plain HTML over the canvas, so text stays sharp.

const CSS = `
.hud { position: fixed; inset: 0; pointer-events: none; font-family: Georgia, 'Times New Roman', serif; color: #cfeee0; text-shadow: 0 0 6px #000, 0 0 2px #000; }
.hud .panel { position: absolute; left: 22px; top: 64px; padding: 12px 16px 12px 14px; background: rgba(2,6,5,0.55); border-left: 3px solid #8cffc0; min-width: 270px; }
.hud .row { display: flex; align-items: center; gap: 10px; font-size: 20px; letter-spacing: 1px; margin: 3px 0; }
.hud .label { width: 118px; font-size: 14px; letter-spacing: 3px; color: #8fb9a6; }
.hud .bar { position: relative; width: 150px; height: 14px; border: 1px solid #8cffc0; }
.hud .bar i { position: absolute; left: 0; top: 0; bottom: 0; background: #8cffc0; box-shadow: 0 0 10px #8cffc0; }
.hud .big { font-size: 26px; font-weight: bold; color: #e9fff4; }
.hud .where { position: absolute; left: 24px; bottom: 20px; font-size: 22px; letter-spacing: 4px; color: #a8cbbb; }
.hud .goal { position: absolute; right: 26px; top: 66px; max-width: 440px; text-align: right; font-size: 19px; color: #cfeee0; letter-spacing: 1px; }
.hud .goal b { display: block; font-size: 14px; letter-spacing: 4px; color: #8cffc0; margin-bottom: 4px; }
.hud .learned { position: absolute; left: 50%; top: 58%; transform: translateX(-50%); text-align: center; font-size: 30px; letter-spacing: 3px; color: #b8ffd8; opacity: 0; transition: opacity 0.8s; white-space: nowrap; }
.hud .learned small { display: block; font-size: 15px; letter-spacing: 6px; color: #8cffc0; margin-bottom: 6px; }
.hud .prompt { position: absolute; left: 50%; bottom: 18%; transform: translateX(-50%); font-size: 20px; letter-spacing: 2px; color: #e2fff1; opacity: 0; transition: opacity 0.3s; }
.hud .rule { position: absolute; left: 0; right: 0; top: 0; padding: 14px 0 12px; text-align: center; font-size: 24px; letter-spacing: 6px; color: #b8ffd8; background: linear-gradient(rgba(0,0,0,0.75), rgba(0,0,0,0)); white-space: nowrap; }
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
      <div class="rule">IT CAN ONLY STAND WHERE YOUR LIGHT HAS FADED</div>
      <div class="panel">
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
      <div class="reticle"></div>`;
    document.body.appendChild(this.root);
    this.k = {};
    for (const el of this.root.querySelectorAll('[data-k]')) this.k[el.dataset.k] = el;
    this.learnedTimer = 0;
  }

  show(on) {
    this.root.style.display = on ? '' : 'none';
  }

  update(dt, { noise = 0, battery, torch, paint, glowAround, night, nightName, roomName, goal, prompt }) {
    const pct = battery.percent;
    this.k.battery.style.width = `${pct}%`;
    this.k.pct.textContent = `${pct}%`;
    this.k.reach.textContent = torch.on && pct > 0 ? `${torch.reach().toFixed(1)} m` : 'DARK';
    this.k.beam.textContent = !torch.on ? 'OFF' : torch.narrow ? 'NARROW' : 'WIDE';
    this.k.glow.style.width = `${Math.round(glowAround * 100)}%`;
    this.k.glowpct.textContent = `${Math.round(glowAround * 100)}%`;
    this.k.spares.textContent = battery.spares > 0 ? '▮ '.repeat(battery.spares).trim() : 'NONE';
    this.k.noise.style.width = `${Math.round(noise * 100)}%`;
    this.k.noiseword.textContent = noise > 0.6 ? 'LOUD' : noise > 0.15 ? 'HEARD' : 'QUIET';
    if (paint) {
      this.k.paint.textContent = paint.tins > 0 ? '◆ '.repeat(paint.tins).trim() : 'NONE';
      const fresh = paint.fresh();
      this.k.daub.textContent = fresh.length ? `Q · WET ${Math.ceil(Math.max(...fresh.map((d) => d.left)))}s` : 'Q TO DAUB';
    }
    this.k.where.textContent = `NIGHT ${night + 1} · ${nightName.toUpperCase()} · ${roomName.toUpperCase()}`;
    this.k.goal.innerHTML = goal ? `<b>TONIGHT</b>${goal}` : '';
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
