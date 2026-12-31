class Fireworks {
  constructor(scene) {
    const layer = document.createElement("div");
    layer.className = "fireworks";
    layer.setAttribute("aria-hidden", "true");
    const positions = [
      "upper-left",
      "far-right",
      "lower-right",
      "high-left",
      "upper-right",
      "far-left",
      "lower-left",
      "high-right",
    ];
    const skyPositions = [
      [16, 19],
      [81, 86],
      [47, 7],
      [12, 82],
      [85, 16],
      [54, 94],
    ];
    positions.forEach((position, index) => {
      this.addBurst(layer, position, index / positions.length);
    });
    skyPositions.forEach(([x, y], index) => {
      const burst = this.addBurst(
        layer,
        "sky-burst",
        (index + 0.37) / skyPositions.length,
      );
      burst.style.left = x + "%";
      burst.style.top = y + "%";
    });
    scene.querySelector(".machine").before(layer);
  }
  addBurst(layer, position, phase) {
    const burst = document.createElement("div");
    burst.className = "burst " + position;
    burst.style.setProperty("--delay", -phase * 5.4 + "s");
    for (let ray = 0; ray < 36; ray++) {
      const spark = document.createElement("i");
      spark.style.setProperty("--angle", ray * 10 + "deg");
      spark.style.setProperty("--reach", (ray % 2 ? 0.56 : 1).toString());
      spark.style.setProperty("--glint", ray % 3 === 0 ? "0.95" : "0.24");
      spark.style.setProperty("--afterglow", ray % 3 === 0 ? "0.18" : "0.76");
      burst.append(spark);
    }
    let hue = (phase * 1100) % 360;
    const updateColor = () => {
      burst.style.color = `hsl(${hue} 95% 72%)`;
      hue = (hue + 90 + Math.random() * 180) % 360;
    };
    updateColor();
    burst.addEventListener("animationiteration", (event) => {
      if (event.animationName === "explosion-glow") updateColor();
    });
    layer.append(burst);
    return burst;
  }
}
class NewYearCard {
  constructor(scene) {
    this.paper = scene.querySelector(".paper");
    this.cover = scene.querySelector(".cover");
    this.letter = scene.querySelector(".letter");
    this.button = scene.querySelector("button");
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)");
    this.paragraphs = [...this.letter.querySelectorAll("p")].map((element) => ({
      element,
      text: element.textContent,
    }));
    this.decorate(scene);
    new Fireworks(scene);
    this.button.addEventListener("click", () => this.turn());
  }
  decorate(scene) {
    const points = [];
    for (let side = 0; side < 4; side++) {
      const count = side % 2 ? 48 : 38;
      for (let i = 0; i < count; i++) {
        const along = (100 * i) / count;
        const depth =
          i % 2 ? 1.5 + Math.abs(Math.sin(i * 7 + side)) * 1.6 : 0.4;
        const [x, y] = [
          [along, depth],
          [100 - depth, along],
          [100 - along, 100 - depth],
          [depth, 100 - along],
        ][side];
        points.push(x + "% " + y + "%");
      }
    }
    this.paper.style.setProperty("--edge", "polygon(" + points.join(",") + ")");
    const lights = scene.querySelector(".lights");
    for (let i = 0; i < 65; i++) {
      const light = document.createElement("i");
      const size = 4 + Math.random() * 20;
      Object.assign(light.style, {
        left: Math.random() * 100 + "%",
        top: Math.random() * 100 + "%",
        width: size + "px",
        height: size + "px",
        opacity: Math.random() * 0.045,
        animationDelay: -Math.random() * 9 + "s",
      });
      lights.append(light);
    }
  }
  async turn() {
    if (this.busy) return;
    this.busy = true;
    cancelAnimationFrame(this.frame);
    this.paper.classList.add("retract");
    await Promise.all(
      this.paper.getAnimations().map((animation) => animation.finished),
    );
    const opening = this.letter.hidden;
    this.letter.hidden = !opening;
    this.cover.hidden = opening;
    this.button.title = opening ? "Replay the card" : "Open the letter";
    this.button.setAttribute("aria-label", this.button.title);
    this.paper.classList.remove("retract");
    if (opening) this.typeLetter();
    this.busy = false;
  }
  typeLetter() {
    const lines = this.paragraphs.map(({ element, text }) => {
      element.setAttribute("aria-label", text);
      const visible = document.createTextNode("");
      const rest = document.createElement("span");
      rest.setAttribute("aria-hidden", "true");
      rest.textContent = text;
      element.replaceChildren(visible, rest);
      return { text, visible, rest };
    });
    const start = performance.now();
    const draw = (now) => {
      let remaining = this.reduced.matches
        ? Infinity
        : Math.max(0, Math.floor((now - start - 300) / 13));
      for (const { text, visible, rest } of lines) {
        visible.data = text.slice(0, remaining);
        rest.textContent = text.slice(remaining);
        remaining = Math.max(0, remaining - text.length);
      }
      if (lines.some((line) => line.rest.textContent))
        this.frame = requestAnimationFrame(draw);
    };
    draw(start);
  }
}
new NewYearCard(document.querySelector(".scene"));
