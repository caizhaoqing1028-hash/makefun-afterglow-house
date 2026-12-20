// The title screen: the name of the house, its one rule, the controls, and a click to go in.

const CSS = `
.title { position: fixed; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; background: radial-gradient(ellipse at 50% 40%, rgba(6,22,16,0.6) 0%, rgba(0,0,0,0.92) 65%); color: #d7f6e7; font-family: Georgia, 'Times New Roman', serif; text-align: center; z-index: 30; cursor: pointer; }
.title.hidden { display: none; }
.title h1 { font-size: 86px; letter-spacing: 14px; font-weight: normal; margin: 0; color: #e9fff4; text-shadow: 0 0 26px rgba(140,255,192,0.45); }
.title .rule { font-size: 24px; letter-spacing: 6px; color: #8cffc0; margin-top: 14px; }
.title .story { max-width: 760px; font-size: 19px; line-height: 1.6; color: #b9d9ca; margin-top: 26px; }
.title .keys { margin-top: 30px; font-size: 15px; letter-spacing: 3px; color: #8fb9a6; line-height: 2; }
.title .keys b { color: #e9fff4; font-weight: normal; border: 1px solid #4b7a66; padding: 1px 8px; margin: 0 4px; }
.title .go { margin-top: 30px; font-size: 18px; letter-spacing: 8px; color: #e9fff4; }
.title .scale { margin-top: 18px; font-size: 14px; letter-spacing: 4px; color: #6f9c88; }
`;

export class TitleScreen {
  constructor() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el = document.createElement('div');
    this.el.className = 'title';
    this.el.innerHTML = `
      <h1>AFTERGLOW HOUSE</h1>
      <div class="rule">IT CAN ONLY STAND WHERE YOUR LIGHT HAS FADED</div>
      <div class="story">Father painted every wall of the house with luminous paint, so that Ivy would never be in the dark.
        Shine the torch and the paint drinks the light, then gives it back as a green glow that slowly dies.
        Something tall lives in the house. It cannot step where the paint still glows.</div>
      <div class="keys"><b>WASD</b> walk <b>MOUSE</b> look <b>F</b> torch <b>RIGHT MOUSE</b> narrow the beam <b>SHIFT</b> hurry <b>CTRL</b> creep<br>
        <b>E</b> take · hold to use <b>R</b> change battery <b>M</b> the house plan</div>
      <div class="go">CLICK TO GO IN</div>
      <div class="scale">8 ROOMS × 3 NIGHTS × 3 THINGS IN THE DARK × 4 HABITS IT LEARNS</div>`;
    document.body.appendChild(this.el);
    this.onEnter = null;
    this.el.addEventListener('click', () => {
      if (this.onEnter) this.onEnter();
    });
  }

  show(on) {
    this.el.classList.toggle('hidden', !on);
  }
}
