// The title screen: the name of the house, its one rule, the controls, and a click to go in.

const CSS = `
.title { position: fixed; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding-left: 6vw; background: linear-gradient(90deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.72) 38%, rgba(0,0,0,0.1) 72%), #000 url(./assets/pictures/house-night.jpg) right center / cover; color: #d7f6e7; font-family: Georgia, 'Times New Roman', serif; text-align: left; z-index: 30; cursor: pointer; }
.title.hidden { display: none; }
.title h1 { font-size: 84px; line-height: 1.02; letter-spacing: 12px; font-weight: normal; margin: 0; color: #e9fff4; text-shadow: 0 0 26px rgba(140,255,192,0.45); }
.title .rule { font-size: 22px; letter-spacing: 5px; color: #8cffc0; margin-top: 18px; max-width: 46vw; line-height: 1.4; }
.title .story { max-width: 44vw; font-size: 19px; line-height: 1.6; color: #b9d9ca; margin-top: 26px; }
.title .keys { display: grid; grid-template-columns: repeat(2, minmax(0, 300px)); column-gap: 24px; margin-top: 26px; font-size: 14px; letter-spacing: 2px; color: #8fb9a6; line-height: 2.1; }
.title .keys span { white-space: nowrap; }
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
      <h1>AFTERGLOW<br>HOUSE</h1>
      <div class="rule">IT CAN ONLY STAND WHERE YOUR LIGHT HAS FADED</div>
      <div class="story">Father painted every wall of the house with luminous paint, so that Ivy would never be in the dark.
        Shine the torch and the paint drinks the light, then gives it back as a green glow that slowly dies.
        Something tall lives in the house. It cannot step where the paint still glows. Three more things came after it.</div>
      <div class="keys"><span><b>WASD</b> walk</span><span><b>MOUSE</b> look · drag · <b>← →</b></span><span><b>F</b> torch on and off</span><span><b>RIGHT MOUSE</b> narrow the beam</span><span><b>SHIFT</b> hurry · <b>CTRL</b> creep</span><span><b>E</b> take · hold · hide</span><span><b>R</b> change battery</span><span><b>Q</b> daub paint</span><span><b>M</b> the house plan</span><span><b>H</b> hide the readout</span></div>
      <div class="go">CLICK TO GO IN</div>
      <div class="scale">13 ROOMS × 3 NIGHTS × 4 THINGS IN THE DARK × 4 HABITS IT LEARNS</div>`;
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
