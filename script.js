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
    this.card = scene.querySelector(".machine");
    this.card.before(layer);
    const sequence = positions.flatMap((position, index) =>
      index % 4 === 3 ? [position] : [position, "sky-burst"],
    );
    sequence.forEach((position, index) => {
      this.addBurst(layer, position, index / sequence.length);
    });
  }
  placeSkyBurst(layer, burst) {
    const sky = layer.getBoundingClientRect();
    const card = this.card.getBoundingClientRect();
    const { width, height } = sky;
    // Each rectangle is an open strip above, below, or beside the card.
    const strips = [
      [0, 0, width, card.top - sky.top],
      [0, card.bottom - sky.top, width, sky.bottom - card.bottom],
      [0, 0, card.left - sky.left, height],
      [card.right - sky.left, 0, sky.right - card.right, height],
    ];
    const minimumSpace = Math.min(
      64,
      Math.max(...strips.map(([, , w, h]) => Math.min(w, h))),
    );
    const available = strips.filter(
      ([, , w, h]) => Math.min(w, h) >= minimumSpace,
    );
    const [left, top, w, h] =
      available[Math.floor(Math.random() * available.length)];
    const limit = Math.min(115, w * 0.45, h * 0.35);
    const radius = limit * (0.4 + Math.random() * 0.6);
    const fall = Math.min(
      h - 2 * radius,
      Math.max(18, Math.min(38, Math.min(width, height) * 0.04)),
    );
    burst.style.left = left + radius + Math.random() * (w - 2 * radius) + "px";
    burst.style.top =
      top + radius + Math.random() * (h - 2 * radius - fall) + "px";
    burst.style.setProperty("--radius", radius + "px");
  }
  addBurst(layer, position, phase) {
    const burst = document.createElement("div");
    burst.className = "burst " + position;
    burst.style.setProperty("--phase", -phase);
    for (let ray = 0; ray < 36; ray++) {
      const spark = document.createElement("i");
      spark.style.setProperty("--angle", ray * 10 + "deg");
      spark.style.setProperty("--reach", (ray % 2 ? 0.56 : 1).toString());
      spark.style.setProperty("--glint", ray % 3 === 0 ? "0.95" : "0.24");
      spark.style.setProperty("--afterglow", ray % 3 === 0 ? "0.18" : "0.76");
      burst.append(spark);
    }
    let hue = (phase * 1100) % 360;
    const prepareBurst = () => {
      if (position === "sky-burst") this.placeSkyBurst(layer, burst);
      burst.style.color = `hsl(${hue} 95% 72%)`;
      hue = (hue + 90 + Math.random() * 180) % 360;
    };
    prepareBurst();
    burst.addEventListener("animationiteration", (event) => {
      if (event.animationName === "explosion-glow") prepareBurst();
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
    await Promise.all(
      this.paper.getAnimations().map((animation) => animation.finished),
    );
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
    await Promise.all(
      this.paper.getAnimations().map((animation) => animation.finished),
    );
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
