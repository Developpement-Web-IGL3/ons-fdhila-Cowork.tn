// Génère une illustration SVG distincte pour chaque salle (type de pièce + décor propre à la ville + palette).
const fs = require("fs"), path = require("path");
const SALLES = require("./data");
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

// PRNG déterministe
const rng = (seed) => { let s = seed * 2654435761 % 4294967296; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)];

const WALLS = [["#f4ece1","#e9dcc9"],["#e8efe6","#d3e1cf"],["#e6ecf3","#cfdbe8"],["#f6e4da","#ecc9b7"],["#efe9f5","#ddd0ea"],["#f3efe0","#e4dcb8"],["#e3f0ee","#c7e2dd"],["#f5e6e6","#e8cccc"]];
const SKIES = [["#bfe3f5","#fbefd5"],["#f7c8a0","#fde9c8"],["#9fd0ee","#e9f6fb"],["#f0b9a8","#ffe3c7"],["#a9c8f0","#e6efff"]];
const WOODS = [["#c89b6d","#b0834f"],["#d9b98a","#c19c6a"],["#a8764a","#8f6038"],["#cfae86","#b99468"]];
const ACC = ["#d97757","#2f7d6d","#3b6fb6","#c2478f","#e0a526","#6a5acd"];

function skyline(scene, r, x, y, w, h) {
  // dessine un paysage dans une fenêtre (x,y,w,h)
  const g = [];
  const base = y + h;
  const sea = (top, c1 = "#5aa6c8", c2 = "#8cc7de") => `<rect x="${x}" y="${top}" width="${w}" height="${base - top}" fill="url(#sea)"/>`;
  switch (scene) {
    case "lac": {
      const hz = y + h * 0.72; g.push(`<rect x="${x}" y="${hz}" width="${w}" height="${base - hz}" fill="url(#sea)"/>`);
      for (let i = 0, cx = x + 6; cx < x + w - 14; i++) { const bw = 16 + r() * 22, bh = 30 + r() * (h * 0.5); g.push(`<rect x="${cx}" y="${hz - bh}" width="${bw}" height="${bh}" fill="${pick(r, ["#4a6a8a","#5e7d9c","#3e5876"])}" opacity=".92"/>`);
        for (let k = 0; k < bh / 9 - 1; k++) g.push(`<rect x="${cx + 3}" y="${hz - bh + 5 + k * 9}" width="${bw - 6}" height="2" fill="#dff1fa" opacity=".6"/>`); cx += bw + 4; }
      g.push(`<path d="M${x} ${hz + 8} h${w} M${x + 20} ${hz + 16} h${w - 40}" stroke="#ffffff" stroke-opacity=".5" stroke-width="2"/>`); break; }
    case "tunis": {
      const hz = base - 10; let cx = x + 4;
      while (cx < x + w - 10) { const bw = 18 + r() * 24, bh = 24 + r() * (h * 0.45); g.push(`<rect x="${cx}" y="${hz - bh}" width="${bw}" height="${bh}" fill="${pick(r, ["#a9b7c6","#98a8ba","#8a9bb0"])}"/>`); cx += bw + 3; }
      const tx = x + w * 0.62; g.push(`<rect x="${tx}" y="${y + 8}" width="14" height="${h - 18}" fill="#6c7f98"/><rect x="${tx - 6}" y="${y + 8}" width="26" height="22" fill="#586b86"/>`);
      const mx = x + w * 0.2; g.push(`<rect x="${mx}" y="${y + h * 0.35}" width="9" height="${h * 0.55}" fill="#e8dfd0"/><path d="M${mx - 3} ${y + h * 0.35} l7.5 -14 l7.5 14z" fill="#3e8f86"/>`); break; }
    case "marsa": {
      g.push(sea(y + h * 0.6));
      let cx = x + 2; while (cx < x + w - 14) { const bw = 22 + r() * 16, bh = 22 + r() * 30, by = y + h * 0.6;
        g.push(`<rect x="${cx}" y="${by - bh}" width="${bw}" height="${bh + 6}" fill="#fbfbf7"/>`);
        if (r() > 0.5) g.push(`<path d="M${cx + 2} ${by - bh} a${bw / 2 - 2} ${bw / 2 - 2} 0 0 1 ${bw - 4} 0z" fill="#2c6fb7"/>`);
        g.push(`<rect x="${cx + bw / 2 - 3}" y="${by - 14}" width="6" height="14" rx="3" fill="#2c6fb7"/><rect x="${cx + 4}" y="${by - bh + 8}" width="5" height="7" fill="#2c6fb7"/>`); cx += bw + 3; } break; }
    case "carthage": {
      g.push(sea(y + h * 0.66));
      const by = y + h * 0.66; for (let i = 0; i < 5; i++) { const cx = x + 20 + i * (w - 50) / 4;
        g.push(`<rect x="${cx}" y="${by - 52}" width="9" height="52" fill="#efe3cf"/><rect x="${cx - 3}" y="${by - 58}" width="15" height="7" fill="#e3d3b8"/><rect x="${cx - 3}" y="${by - 3}" width="15" height="5" fill="#e3d3b8"/>`); }
      g.push(`<rect x="${x + 10}" y="${by - 64}" width="${w - 20}" height="6" fill="#e3d3b8"/>`); break; }
    case "ariana": {
      const hz = base - 6; let cx = x + 4;
      while (cx < x + w - 10) { const bw = 20 + r() * 20, bh = 22 + r() * (h * 0.4); g.push(`<rect x="${cx}" y="${hz - bh}" width="${bw}" height="${bh}" fill="${pick(r, ["#d8cdbd","#c9bfb0","#e2d8ca"])}"/><rect x="${cx + 3}" y="${hz - bh + 5}" width="${bw - 6}" height="3" fill="#9fb4c4"/>`); cx += bw + 4; }
      for (let i = 0; i < 3; i++) { const px = x + 14 + r() * (w - 30), ph = 26 + r() * 18; g.push(`<rect x="${px}" y="${hz - ph}" width="3" height="${ph}" fill="#7a5c3a"/><path d="M${px + 1.5} ${hz - ph} q-14 -4 -18 8 M${px + 1.5} ${hz - ph} q14 -4 18 8 M${px + 1.5} ${hz - ph} q-4 -12 -14 -10 M${px + 1.5} ${hz - ph} q4 -12 14 -10" stroke="#3d8a52" stroke-width="3" fill="none" stroke-linecap="round"/>`); } break; }
    case "sousse": {
      g.push(sea(y + h * 0.7));
      const by = y + h * 0.7; g.push(`<rect x="${x}" y="${by - 26}" width="${w}" height="26" fill="#efe5d2"/>`);
      for (let cx = x + 2; cx < x + w - 8; cx += 14) g.push(`<rect x="${cx}" y="${by - 33}" width="8" height="8" fill="#efe5d2"/>`);
      const tx = x + w * 0.55; g.push(`<rect x="${tx}" y="${by - 74}" width="22" height="50" fill="#e6d9bf"/><rect x="${tx - 3}" y="${by - 80}" width="28" height="8" fill="#d8c8a8"/><path d="M${tx + 4} ${by - 52} h6 v14 h-6z" fill="#8a6f4c"/>`); break; }
    case "sfax": {
      g.push(sea(y + h * 0.68));
      const by = y + h * 0.68; g.push(`<rect x="${x}" y="${by - 18}" width="${w * 0.55}" height="18" fill="#e9dcc3"/>`);
      for (let cx = x + 2; cx < x + w * 0.55 - 6; cx += 12) g.push(`<rect x="${cx}" y="${by - 24}" width="7" height="7" fill="#e9dcc3"/>`);
      for (let i = 0; i < 2; i++) { const cx = x + w * 0.62 + i * 34; g.push(`<path d="M${cx} ${by} v-52 h30 M${cx + 30} ${by - 52} l-4 12" stroke="#c0503a" stroke-width="3" fill="none"/><rect x="${cx - 5}" y="${by - 5}" width="14" height="5" fill="#586b86"/>`); }
      g.push(`<path d="M${x + 14} ${by + 14} h26 l-6 8 h-14z" fill="#f2efe8"/>`); break; }
    case "monastir": {
      g.push(sea(y + h * 0.68));
      const by = y + h * 0.68; g.push(`<rect x="${x + 6}" y="${by - 30}" width="${w * 0.5}" height="30" fill="#ece0c8"/>`);
      for (let cx = x + 8; cx < x + 6 + w * 0.5 - 8; cx += 12) g.push(`<rect x="${cx}" y="${by - 36}" width="7" height="7" fill="#ece0c8"/>`);
      g.push(`<rect x="${x + 20}" y="${by - 66}" width="20" height="40" fill="#e2d3b3"/><rect x="${x + 17}" y="${by - 72}" width="26" height="7" fill="#d3c19a"/>`);
      const dx = x + w * 0.72; g.push(`<rect x="${dx - 22}" y="${by - 34}" width="44" height="34" fill="#f3eee2"/><path d="M${dx - 22} ${by - 34} a22 22 0 0 1 44 0z" fill="#3b9a8c"/><rect x="${dx - 1}" y="${by - 64}" width="2" height="10" fill="#b0893a"/>`); break; }
    default: { // banlieue
      g.push(`<path d="M${x} ${base - 24} q${w * 0.2} -${h * 0.5} ${w * 0.4} -${h * 0.1} q${w * 0.2} -${h * 0.3} ${w * 0.6} ${h * 0.15} v${h} h-${w}z" fill="#9fb59a"/>`);
      let cx = x + 4; while (cx < x + w - 10) { const bw = 20 + r() * 18, bh = 14 + r() * 18; g.push(`<rect x="${cx}" y="${base - bh - 4}" width="${bw}" height="${bh}" fill="${pick(r, ["#f0e6d6","#e6d9c3","#f6f1e7"])}"/><rect x="${cx + bw / 2 - 3}" y="${base - 12}" width="6" height="8" fill="#b97a50"/>`); cx += bw + 5; } }
  }
  return g.join("");
}

function plant(x, y, s, r) { const c = pick(r, ["#3d8a52","#2f7d6d","#5a9a4a"]);
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 h28 l-5 30 h-18z" fill="#c8704e"/><path d="M0 0 q-26 -18 -22 -50 q16 14 22 50z M0 0 q24 -22 18 -56 q-18 18 -18 56z M0 0 q-6 -30 6 -62 q10 30 -6 62z" fill="${c}"/></g>`; }
function pendant(x, len, c) { return `<g><line x1="${x}" y1="0" x2="${x}" y2="${len}" stroke="#3a342d" stroke-width="2"/><path d="M${x - 22} ${len + 18} a22 18 0 0 1 44 0z" fill="${c}"/><ellipse cx="${x}" cy="${len + 19}" rx="22" ry="3" fill="#fff3c9"/><path d="M${x - 20} ${len + 22} L${x - 56} 420 L${x + 56} 420 L${x + 20} ${len + 22}z" fill="#fff3c9" opacity=".12"/></g>`; }
function tileBand(r, acc) { const c = [acc, "#fff", "#2c6fb7"]; let s = `<rect x="0" y="352" width="800" height="26" fill="#f7f1e6"/>`;
  for (let x = 6; x < 800; x += 26) s += `<g transform="translate(${x + 7} 365)"><rect x="-6" y="-6" width="12" height="12" fill="${c[0]}" opacity=".85"/><rect x="-6" y="-6" width="12" height="12" fill="${c[2]}" transform="rotate(45)" opacity=".85"/><circle r="2.4" fill="#fff"/></g>`; return s; }

function laptop(x, y, c) { return `<g><rect x="${x}" y="${y - 20}" width="34" height="22" rx="2" fill="#2b2f36"/><rect x="${x + 3}" y="${y - 17}" width="28" height="16" fill="${c}" opacity=".85"/><rect x="${x - 4}" y="${y + 2}" width="42" height="4" rx="2" fill="#aab0b8"/></g>`; }
function chair(x, y, c, s = 1) { return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-17" y="-52" width="34" height="34" rx="9" fill="${c}"/><rect x="-20" y="-20" width="40" height="11" rx="5" fill="${c}"/><rect x="-2" y="-9" width="4" height="26" fill="#3a342d"/><path d="M-18 18 h36" stroke="#3a342d" stroke-width="4" stroke-linecap="round"/></g>`; }

function scene(s) {
  const r = rng(s.id * 7919 + 13);
  const [w1, w2] = pick(r, WALLS), [sk1, sk2] = pick(r, SKIES), [f1, f2] = pick(r, WOODS), acc = pick(r, ACC), acc2 = pick(r, ACC);
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${s.nom}">`);
  o.push(`<defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="1" stop-color="${w2}"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${f1}"/><stop offset="1" stop-color="${f2}"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk1}"/><stop offset="1" stop-color="${sk2}"/></linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb4d2"/><stop offset="1" stop-color="#9fd0e2"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff7dc" stop-opacity=".7"/><stop offset="1" stop-color="#fff7dc" stop-opacity="0"/></radialGradient></defs>`);
  o.push(`<rect width="800" height="380" fill="url(#w)"/><rect y="378" width="800" height="222" fill="url(#f)"/>`);
  for (let i = 0; i < 9; i++) o.push(`<path d="M${i * 100 - 30} 600 L${300 + i * 25} 380" stroke="#000" stroke-opacity=".06" stroke-width="2"/>`);
  // fenêtres : nombre/position selon la graine
  const nWin = s.type === "bureau-prive" || s.type === "salle-reunion" ? 1 : 2 + Math.floor(r() * 2) % 2;
  const ww = nWin === 1 ? 300 : nWin === 2 ? 250 : 190, gap = s.type === "salle-reunion" ? 70 : (800 - nWin * ww) / (nWin + 1);
  for (let i = 0; i < nWin; i++) { const x = gap + i * (ww + gap), y = 50, h = 215;
    o.push(`<rect x="${x - 8}" y="${y - 8}" width="${ww + 16}" height="${h + 16}" rx="6" fill="#fdfbf6" stroke="#d9cfbd" stroke-width="2"/><rect x="${x}" y="${y}" width="${ww}" height="${h}" fill="url(#sky)"/>`);
    o.push(`<circle cx="${x + ww * (0.2 + r() * 0.6)}" cy="${y + 40}" r="${16 + r() * 8}" fill="#fff7d6" opacity=".9"/>`);
    o.push(skyline(s.scene, r, x, y, ww, h));
    o.push(`<rect x="${x + ww / 2 - 2}" y="${y}" width="4" height="${h}" fill="#fdfbf6"/><rect x="${x}" y="${y + h * 0.5 - 2}" width="${ww}" height="4" fill="#fdfbf6"/>`);
    o.push(`<rect x="${x}" y="${y}" width="${ww}" height="${h}" fill="url(#glow)"/>`); }
  o.push(tileBand(r, acc));
  // décor mural
  if (nWin < 3 && s.type !== "salle-reunion") { const ax = 60 + r() * 40; o.push(`<g transform="translate(${r() > .5 ? 80 : 640} 95)"><rect width="84" height="104" rx="4" fill="#fff" stroke="#d9cfbd" stroke-width="3"/><circle cx="42" cy="42" r="22" fill="${acc}" opacity=".85"/><rect x="14" y="76" width="56" height="8" rx="3" fill="${acc2}" opacity=".8"/></g>`); }
  // lumières
  const nP = 2 + Math.floor(r() * 3); const lampC = pick(r, ["#d97757", "#2f7d6d", "#3a342d", "#e0a526"]);
  for (let i = 0; i < nP; i++) o.push(pendant(((i + 1) * 800) / (nP + 1), 40 + r() * 40, lampC));
  // mobilier selon le type
  if (s.type === "open-space") {
    const nTab = 1 + Math.floor(r() * 2);
    for (let t = 0; t < nTab; t++) { const ty = 440 + t * 72, tx = 90 + t * 40, tw = 620 - t * 80;
      o.push(`<rect x="${tx}" y="${ty}" width="${tw}" height="16" rx="6" fill="#fffaf0"/><rect x="${tx + 6}" y="${ty + 16}" width="${tw - 12}" height="8" fill="#000" fill-opacity=".09"/><rect x="${tx + 24}" y="${ty + 24}" width="8" height="${t ? 40 : 60}" fill="#3a342d"/><rect x="${tx + tw - 32}" y="${ty + 24}" width="8" height="${t ? 40 : 60}" fill="#3a342d"/>`);
      const n = 3 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const cx = tx + 50 + k * ((tw - 100) / n); o.push(chair(cx + 26, ty - 6 + (t ? 6 : 0), pick(r, [acc, acc2, "#3a342d"]), .8)); o.push(laptop(cx + 8, ty + 2, pick(r, ["#7fb8e6", "#f1c27d", "#a5d6a7"]))); } }
    o.push(plant(60, 400, 1.2, r)); o.push(plant(745, 400, 1, r));
    o.push(`<rect x="690" y="318" width="70" height="60" rx="8" fill="${acc}" opacity=".9"/><rect x="700" y="328" width="50" height="8" rx="3" fill="#fff" opacity=".8"/><rect x="700" y="344" width="34" height="8" rx="3" fill="#fff" opacity=".6"/>`);
  } else if (s.type === "bureau-prive") {
    o.push(`<rect x="60" y="150" width="190" height="14" rx="4" fill="#b99468"/><rect x="60" y="226" width="190" height="14" rx="4" fill="#b99468"/><rect x="60" y="150" width="8" height="200" fill="#b99468"/><rect x="242" y="150" width="8" height="200" fill="#b99468"/>`);
    for (let k = 0; k < 5; k++) o.push(`<rect x="${74 + k * 34}" y="${164 + (k % 2) * 10}" width="26" height="${52 - (k % 2) * 10}" rx="3" fill="${pick(r, [acc, acc2, "#3a342d", "#e0a526"])}" opacity=".85"/>`);
    o.push(`<rect x="380" y="430" width="360" height="18" rx="6" fill="#fffaf0"/><rect x="396" y="448" width="10" height="80" fill="#3a342d"/><rect x="714" y="448" width="10" height="80" fill="#3a342d"/>`);
    o.push(`<rect x="500" y="352" width="96" height="62" rx="4" fill="#23272e"/><rect x="505" y="357" width="86" height="52" fill="${pick(r, ["#7fb8e6", "#9bd3b0", "#f1c27d"])}" opacity=".85"/><rect x="542" y="414" width="12" height="16" fill="#555"/>`);
    o.push(`<path d="M660 430 v-52 q0 -22 -22 -22" stroke="#3a342d" stroke-width="4" fill="none"/><path d="M618 356 h40 l-8 18 h-24z" fill="${acc}"/>`);
    o.push(chair(470, 540, acc, 1.5)); o.push(plant(300, 440, 1.3, r));
    o.push(`<rect x="760" y="90" width="6" height="300" fill="#fff" fill-opacity=".33"/><rect x="0" y="90" width="6" height="300" fill="#fff" fill-opacity=".33"/>`);
  } else {
    const cx = 400, ty = 438;
    o.push(`<rect x="${cx - 270}" y="${ty}" width="540" height="20" rx="10" fill="#fffaf0"/><rect x="${cx - 262}" y="${ty + 20}" width="524" height="10" fill="#000" fill-opacity=".12"/><rect x="${cx - 14}" y="${ty + 30}" width="28" height="70" fill="#3a342d"/>`);
    const n = 3 + Math.floor(r() * 2); for (let k = 0; k < n; k++) { const x = cx - 230 + k * (460 / (n - 1)); o.push(chair(x, ty + 8, pick(r, [acc, acc2, "#3a342d"]), .95)); }
    o.push(`<rect x="${cx - 120}" y="${ty - 58}" width="240" height="6" rx="3" fill="#fffaf0" opacity=".6"/>`);
    o.push(laptop(cx - 90, ty + 4, "#7fb8e6")); o.push(laptop(cx + 60, ty + 4, "#f1c27d"));
    // écran mural
    o.push(`<rect x="${cx - 150}" y="60" width="300" height="170" rx="8" fill="#23272e" opacity="0"/>`);
    o.push(plant(55, 405, 1.2, r)); o.push(plant(750, 405, 1.2, r));
  }
  o.push(`<rect y="540" width="800" height="60" fill="url(#f)" opacity="0"/><rect width="800" height="600" fill="url(#glow)" opacity=".25"/></svg>`);
  return o.join("\n");
}
// pièces réunion : ajouter un écran mural (dessiné entre les fenêtres si espace) ; ici simple tableau sur le mur
function render(s) {
  let svg = scene(s);
  if (s.type === "salle-reunion") {
    const r = rng(s.id * 31 + 5);
    const board = `<g transform="translate(470 82)"><rect width="250" height="150" rx="8" fill="#f9f9f6" stroke="#cfc6b3" stroke-width="3"/><rect x="16" y="76" width="22" height="30" fill="${pick(r, ACC)}"/><rect x="48" y="58" width="22" height="48" fill="${pick(r, ACC)}"/><rect x="80" y="40" width="22" height="66" fill="${pick(r, ACC)}"/><rect x="112" y="26" width="22" height="80" fill="${pick(r, ACC)}"/><path d="M150 40 h34 M150 56 h28 M150 72 h34" stroke="#bbb" stroke-width="4" stroke-linecap="round"/></g>`;
    svg = svg.replace(/<rect y="540"/, board + '<rect y="540"');
  }
  return svg;
}
const names = [];
for (const s of SALLES) { fs.writeFileSync(path.join(OUT, `${s.slug}.svg`), render(s)); names.push(s.slug); }
module.exports = names;
console.log(names.length, "images");

// ---------- visuels génériques : bannière, connexion, image par défaut
const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd9a0"/><circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="#ffd9a0" opacity=".25"/>`;
function hero() {
  const r = rng(99); let o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c9a3"/><stop offset=".55" stop-color="#fbe6c9"/><stop offset="1" stop-color="#fdf3e2"/></linearGradient><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4aa3b8"/><stop offset="1" stop-color="#8fd0d8"/></linearGradient></defs><rect width="1600" height="700" fill="url(#s)"/>`];
  o.push(sun(1180, 230, 84));
  o.push(`<rect y="470" width="1600" height="230" fill="url(#m)"/>`);
  for (let i = 0; i < 16; i++) o.push(`<path d="M${r() * 1500} ${490 + i * 13} q40 -8 80 0 t80 0" stroke="#ffffff" stroke-opacity=".45" stroke-width="3" fill="none"/>`);
  // médina blanche et bleue
  let x = 40; while (x < 760) { const w = 60 + r() * 50, h = 70 + r() * 110; o.push(`<rect x="${x}" y="${470 - h}" width="${w}" height="${h}" fill="#fbf8f0"/><rect x="${x + w / 2 - 9}" y="${470 - 34}" width="18" height="34" rx="9" fill="#2c6fb7"/><rect x="${x + 10}" y="${470 - h + 18}" width="12" height="16" fill="#2c6fb7" opacity=".85"/>`); if (r() > .55) o.push(`<path d="M${x + 4} ${470 - h} a${w / 2 - 4} ${w / 2 - 4} 0 0 1 ${w - 8} 0z" fill="#2c6fb7"/>`); x += w + 6; }
  // tour & minaret
  o.push(`<rect x="1040" y="270" width="30" height="200" fill="#e8dcc6"/><rect x="1030" y="262" width="50" height="16" fill="#d5c4a3"/><path d="M1035 262 l20 -34 l20 34z" fill="#2f8a7c"/>`);
  // tours modernes (Lac)
  x = 1180; while (x < 1580) { const w = 34 + r() * 30, h = 120 + r() * 220; o.push(`<rect x="${x}" y="${470 - h}" width="${w}" height="${h}" fill="${pick(r, ["#5f7f9f", "#4c6a8b", "#738fa9"])}"/>`); for (let k = 0; k < h / 14 - 1; k++) o.push(`<rect x="${x + 5}" y="${470 - h + 8 + k * 14}" width="${w - 10}" height="3" fill="#eaf5fb" opacity=".55"/>`); x += w + 8; }
  o.push(`</svg>`); return o.join("");
}
function login() {
  const r = rng(7); let o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1100" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d97757"/><stop offset=".6" stop-color="#e9a27a"/><stop offset="1" stop-color="#f2c9a0"/></linearGradient></defs><rect width="900" height="1100" fill="url(#a)"/>`];
  o.push(`<circle cx="650" cy="260" r="150" fill="#ffe7bd" opacity=".75"/><circle cx="650" cy="260" r="230" fill="#ffe7bd" opacity=".2"/>`);
  // grandes arches mauresques
  const arch = (x, w, h, c) => `<path d="M${x} 1100 V${1100 - h + w / 2} a${w / 2} ${w / 2} 0 0 1 ${w} 0 V1100z" fill="${c}"/>`;
  o.push(arch(60, 260, 560, "#fbf3e6")); o.push(arch(360, 300, 640, "#f7ecdc")); o.push(arch(700, 220, 500, "#fbf3e6"));
  o.push(`<path d="M${360 + 40} 1100 V620 a110 110 0 0 1 220 0 V1100z" fill="#2c6fb7" opacity=".92"/><path d="M${100} 1100 V760 a${90} ${90} 0 0 1 180 0 V1100z" fill="#2f7d6d" opacity=".9"/>`);
  for (let i = 0; i < 18; i++) o.push(`<circle cx="${380 + (i % 6) * 28}" cy="${700 + Math.floor(i / 6) * 40}" r="5" fill="#f6d88c"/>`);
  // zellige
  for (let x = 0; x < 900; x += 60) o.push(`<g transform="translate(${x + 30} 1060)"><rect x="-20" y="-20" width="40" height="40" fill="#2c6fb7"/><rect x="-20" y="-20" width="40" height="40" fill="#fff" transform="rotate(45)" opacity=".85"/><circle r="6" fill="#d97757"/></g>`);
  o.push(`</svg>`); return o.join("");
}
const defaut = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#f4ece1"/><rect y="380" width="800" height="220" fill="#d9b98a"/><rect x="150" y="300" width="500" height="20" rx="8" fill="#fffaf0"/><rect x="190" y="320" width="10" height="90" fill="#3a342d"/><rect x="600" y="320" width="10" height="90" fill="#3a342d"/><rect x="330" y="200" width="140" height="94" rx="6" fill="#23272e"/><rect x="338" y="208" width="124" height="78" fill="#d97757" opacity=".85"/><circle cx="400" cy="247" r="22" fill="#fff" opacity=".85"/></svg>`;
fs.writeFileSync(path.join(OUT, "hero.svg"), hero());
fs.writeFileSync(path.join(OUT, "login.svg"), login());
fs.writeFileSync(path.join(OUT, "defaut.svg"), defaut());
fs.writeFileSync(path.join(OUT, "_liste.json"), JSON.stringify(names));
