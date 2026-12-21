// The death or escape screen, and the cards between nights. Caught: the Unlit's reaching shape
// fills the dark, the house tells you where your light had faded, and what it had learned of
// you. Escaped: the porch light, the open door, and the count of the night. Between nights:
// the night's name and the new thing in the house.

const CSS = `
.endcard { position: fixed; inset: 0; display: none; align-items: center; justify-content: center; flex-direction: column; background: radial-gradient(ellipse at 50% 60%, #04100b 0%, #000 70%); color: #d7f6e7; font-family: Georgia, 'Times New Roman', serif; text-align: center; z-index: 20; }
.endcard.show { display: flex; }
.endcard.outside { background: linear-gradient(90deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 40%, rgba(0,0,0,0.15) 75%), #000 url(./assets/pictures/house-night.jpg) right center / cover; align-items: flex-start; text-align: left; }
.endcard.outside .text { margin-left: 6vw; max-width: 46vw; }
.endcard.outside .stats { justify-content: flex-start; gap: 26px; }
.endcard .stats div { white-space: nowrap; }
.endcard .figure { position: absolute; left: 50%; bottom: -4%; height: 104%; transform: translateX(-50%); opacity: 0.9; filter: brightness(0.8) contrast(1.1) drop-shadow(0 0 30px rgba(140,255,192,0.3)); }
.endcard .text { background: radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 75%); padding: 26px 60px; }
.endcard .text { position: relative; z-index: 2; max-width: 980px; padding: 0 40px; }
.endcard .kicker { font-size: 18px; letter-spacing: 8px; color: #8cffc0; }
.endcard h1 { font-size: 64px; letter-spacing: 6px; margin: 10px 0 8px; font-weight: normal; text-shadow: 0 0 18px #000; }
.endcard .line { font-size: 22px; letter-spacing: 2px; color: #bfe3d2; margin: 6px 0; text-shadow: 0 0 10px #000; }
.endcard .stats { margin-top: 26px; display: flex; gap: 34px; justify-content: center; font-size: 15px; letter-spacing: 3px; color: #8fb9a6; }
.endcard .stats b { display: block; font-size: 30px; color: #e9fff4; letter-spacing: 1px; font-weight: normal; }
.endcard .learned { margin-top: 16px; font-size: 16px; letter-spacing: 3px; color: #8cffc0; line-height: 1.7; }
.endcard.withmap { justify-content: flex-start; padding-top: 3vh; }
.endcard .nightmap { position: absolute; right: 2vw; bottom: 2vh; width: 300px; z-index: 3; padding: 10px; background: rgba(1,6,4,0.78); border: 1px solid rgba(140,255,192,0.35); }
.endcard .nightmap canvas { position: static; inset: auto; display: block; width: 300px; height: 220px; }
.endcard .lesson { margin-top: 18px; font-size: 17px; letter-spacing: 1px; color: #e9fff4; text-shadow: 0 0 10px #000; }
.endcard .lesson b { color: #8cffc0; font-weight: normal; letter-spacing: 4px; margin-right: 8px; }
.endcard .newthings { position: absolute; left: 0; right: 0; bottom: -2%; display: flex; justify-content: center; gap: 8vw; pointer-events: none; }
.endcard .newthings img { height: 52vh; opacity: 0.5; filter: brightness(0.55) drop-shadow(0 0 24px rgba(140,255,192,0.25)); }
.endcard .again { margin-top: 20px; font-size: 16px; letter-spacing: 5px; color: #9fd0b9; }
`;

export class EndScreens {
  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el = document.createElement('div');
    this.el.className = 'endcard';
    document.body.appendChild(this.el);
    this.onDismiss = null;
    this.el.addEventListener('click', () => {
      if (this.onDismiss) this.onDismiss();
    });
  }

  hide() {
    this.el.classList.remove('show', 'outside', 'withmap');
  }

  get showing() {
    return this.el.classList.contains('show');
  }

  stats(s) {
    return `<div class="stats">
      <div><b>${s.time}</b>SURVIVED</div>
      <div><b>${s.battery}</b>BATTERY USED</div>
      <div><b>${s.painted}</b>M² OF PAINT LIT</div>
      <div><b>${s.rooms}/${s.roomsInAll}</b>ROOMS ENTERED</div>
    </div>`;
  }

  learnedList(list) {
    if (!list.length) return '<div class="learned">IT HAS NOT LEARNED YOU YET</div>';
    return `<div class="learned">IT HAS LEARNED:<br>${list.map((h) => h.words).join('<br>')}</div>`;
  }

  /** Caught in the dark: by the Unlit where the paint had faded, or by the Still One. */
  caught({ night, nightName, headline, line, stats, learned, figureUrl, lesson, drawNight }) {
    this.el.innerHTML = `
      ${drawNight ? '<div class="nightmap"><canvas width="300" height="220"></canvas></div>' : ''}
      ${figureUrl ? `<img class="figure" src="${figureUrl}" alt="">` : ''}
      <div class="text">
        <div class="kicker">NIGHT ${night + 1} · ${nightName.toUpperCase()}</div>
        <h1>${headline}</h1>
        <div class="line">${line}</div>
        ${this.stats(stats)}
        ${this.learnedList(learned)}
        ${lesson ? `<div class="lesson"><b>NEXT TIME</b> ${lesson}</div>` : ''}
        <div class="again">CLICK TO TRY THE NIGHT AGAIN · IT WILL REMEMBER</div>
      </div>`;
    this.el.classList.toggle('withmap', !!drawNight);
    if (drawNight) drawNight(this.el.querySelector('.nightmap canvas'));
    this.el.classList.add('show');
  }

  /** Out of the front door on the last night. */
  escaped({ stats, learned, drawNight }) {
    this.el.innerHTML = `
      ${drawNight ? '<div class="nightmap"><canvas width="300" height="220"></canvas></div>' : ''}
      <div class="text">
        <div class="kicker">THE THIRD NIGHT · THE DOOR</div>
        <h1>YOU LEFT THE HOUSE</h1>
        <div class="line">The porch light caught you on the step. Behind you, every star on the ceiling went out at once.</div>
        ${this.stats(stats)}
        ${this.learnedList(learned)}
        <div class="again">CLICK TO WALK BACK IN</div>
      </div>`;
    if (drawNight) drawNight(this.el.querySelector('.nightmap canvas'));
    this.el.classList.add('show', 'outside');
  }

  /** Between nights: what tonight is, and what is new in the dark. */
  nightCard({ night, nightName, newThing, rule, figures = [], learned = [] }) {
    this.el.innerHTML = `
      ${figures.length ? `<div class="newthings">${figures.map((u) => `<img src="${u}" alt="">`).join('')}</div>` : ''}
      <div class="text">
        <div class="kicker">NIGHT ${night + 1} OF 3</div>
        <h1>${nightName.toUpperCase()}</h1>
        ${newThing ? `<div class="line">${newThing}</div>` : ''}
        ${rule ? `<div class="line" style="color:#8cffc0">${rule}</div>` : ''}
        ${learned.length ? this.learnedList(learned) : ''}
        <div class="again">CLICK TO BEGIN</div>
      </div>`;
    this.el.classList.add('show');
  }
}
