// 毫秒。所有部件共用描線、停頓與填色時間。
const drawDuration = 2850,
  fillStart = 3000,
  fillDuration = 950;
const logo = document.querySelector("main svg");
const originals = [...logo.querySelectorAll("path")];
const progress = (t, start, length) =>
  Math.min(1, Math.max(0, (t - start) / length));
const smooth = (x) => x * x * (3 - 2 * x);
function svgElement(name, attrs = {}) {
  const el = document.createElementNS(logo.namespaceURI, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

const mask = svgElement("mask", {
  id: "outside",
  maskUnits: "userSpaceOnUse",
  x: 0,
  y: 0,
  width: 989,
  height: 752,
});
mask.append(svgElement("rect", { width: 989, height: 752, fill: "white" }));
logo.querySelector("defs").append(mask);
const outlines = svgElement("g", {
  mask: "url(#outside)",
  "stroke-linejoin": "round",
});
logo.append(outlines);
const strokes = [];
for (const path of originals) {
  const wide = path.hasAttribute("stroke");
  const silhouette = path.cloneNode(false);
  silhouette.setAttribute(wide ? "stroke" : "fill", "black");
  mask.append(silhouette);
  for (const d of path.getAttribute("d").match(/M[^M]+/g)) {
    const line = svgElement("path", {
      d,
      fill: "none",
      stroke: path.getAttribute(wide ? "stroke" : "fill"),
      "stroke-width": Number(path.getAttribute("stroke-width") || 0) + 7,
    });
    outlines.append(line);
    const length = line.getTotalLength() + 0.1;
    line.style.strokeDasharray = length;
    strokes.push({ line, length });
  }
}
function draw(t) {
  const x = progress(t, 0, drawDuration);
  const ink = 0.25 * x + 0.75 * smooth(x);
  const fill = smooth(progress(t, fillStart, fillDuration));
  for (const { line, length } of strokes)
    line.style.strokeDashoffset = length * (1 - ink);
  outlines.style.opacity = 1 - fill * fill;
  for (const path of originals) path.style.opacity = fill;
}
const $ = (s) => document.querySelector(s);
const seek = $("#seek"),
  play = $("#play"),
  loop = $("#loop");
const end = Number(seek.max);
let position = 0,
  running = false,
  last;
function render(t) {
  position = t;
  draw(t);
  seek.value = t;
  $("#time").value = (t / 1000).toFixed(2);
}
function toggle(on) {
  running = on;
  last = performance.now();
  play.title = play.ariaLabel = on ? "暫停" : "播放";
  play
    .querySelector("path")
    .setAttribute("d", on ? "M9 6v12M15 6v12" : "M7 5l11 7-11 7Z");
}
function tick(now) {
  if (running) {
    const t = position + Math.max(0, now - last) * Number($("select").value);
    last = now;
    if (t >= end && loop.ariaPressed === "true") render(t % end);
    else {
      render(Math.min(end, t));
      if (t >= end) toggle(false);
    }
  }
  requestAnimationFrame(tick);
}
function restart() {
  render(0);
  toggle(true);
}
$("#restart").onclick = restart;
play.onclick = () => (position === end ? restart() : toggle(!running));
loop.onclick = () => {
  loop.ariaPressed = String(loop.ariaPressed !== "true");
  if (position === end && loop.ariaPressed === "true") restart();
};
seek.oninput = () => {
  toggle(false);
  render(Number(seek.value));
};
restart();
logo.style.visibility = "visible";
requestAnimationFrame(tick);

const panelToggle = $("#panelToggle");
panelToggle.onclick = () => {
  const panel = $("#panel");
  panel.hidden = !panel.hidden;
  panelToggle.setAttribute("aria-expanded", String(!panel.hidden));
  panelToggle.title = panelToggle.ariaLabel = panel.hidden ? "show" : "hide";
};
