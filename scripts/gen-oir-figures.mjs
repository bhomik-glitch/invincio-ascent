// Two all-picture OIR tests (40 Q / 25 min, very hard), published at once, outside the weekly drop.
//   node scripts/gen-oir-figures.mjs
// Every figure is a list of primitives, so answers are computed and options are compared as geometry:
// no two options can ever look the same. Problem and options live in one inline SVG per question.
import fs from "node:fs";

let rnd;
const seed = (a) => { rnd = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[ri(0, a.length - 1)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
const range = (n) => [...Array(n).keys()];

// ---------- primitives (cell coordinates -50..50, y down) ----------
const L = (a, b, dash) => ({ t: "L", p: [a, b], dash });
const C = (c, r, f = "none") => ({ t: "C", p: [c], r, f });
const P = (p, f = "none") => ({ t: "P", p, f });
const T = (x, y, s) => ({ t: "T", p: [[x, y]], s });
const R = (n) => Math.round(n * 10) / 10 || 0;
const map = (fig, fn) => fig.map((e) => ({ ...e, p: e.p.map(fn) }));
const rot = (deg) => (fig) => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return map(fig, ([x, y]) => [x * c - y * s, x * s + y * c]); };
const mirrorV = (fig) => map(fig, ([x, y]) => [-x, y]); // mirror standing on the right
const mirrorH = (fig) => map(fig, ([x, y]) => [x, -y]); // water image
const move = (fig, dx, dy) => map(fig, ([x, y]) => [x + dx, y + dy]);
const key = (fig) => fig.map((e) => `${e.t}${e.f || ""}${e.r || ""}${e.s || ""}${e.p.map(([x, y]) => `${R(x)},${R(y)}`).sort().join(";")}`).sort().join("|");
const distinct = (figs) => new Set(figs.map(key)).size === figs.length;

// ---------- drawing ----------
const draw = (e) => {
  const st = `stroke="#111" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
  const [x, y] = e.p[0].map(R);
  if (e.t === "L") return `<path d="M${x} ${y}L${e.p[1].map(R).join(" ")}" ${st} fill="none"${e.dash ? ' stroke-dasharray="5 5"' : ""}/>`;
  if (e.t === "C") return `<circle cx="${x}" cy="${y}" r="${e.r}" fill="${e.f}" ${st}/>`;
  if (e.t === "T") return `<text x="${x}" y="${y}" font-family="Arial" font-size="${e.s}" text-anchor="middle" dominant-baseline="central" fill="#111">${e.p.length ? e.label ?? "?" : ""}</text>`;
  return `<polygon points="${e.p.map((q) => q.map(R).join(",")).join(" ")}" fill="${e.f}" ${st}/>`;
};
const Q = [{ ...T(0, 0, 44), label: "?" }];
const cell = (fig, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size / 120})"><rect x="0" y="0" width="120" height="120" rx="8" fill="#fff" stroke="#9ca3af" stroke-width="1.5"/><g transform="translate(60 60)">${fig.map(draw).join("")}</g></g>`;
const label = (s, x, y) => `<text x="${x}" y="${y}" font-family="Arial" font-size="18" font-weight="bold" text-anchor="middle" fill="#00568C">${s}</text>`;
/** rows: arrays of figures (null = gap, string = separator). opts: 4 figures drawn A–D underneath. */
function sheet(rows, opts) {
  const W = 640; let y = 12, out = "";
  for (const row of rows) {
    const size = Math.min(row.cap || 150, (W - 16) / row.length - 8), step = size + 8, x0 = (W - step * row.length + 8) / 2;
    row.forEach((f, i) => { if (typeof f === "string") out += label(f, x0 + i * step + size / 2, y + size / 2 + 6); else if (f) out += cell(f, x0 + i * step, y, size); });
    y += size + 10;
  }
  if (opts) {
    out += `<path d="M20 ${y + 4}H620" stroke="#d1d5db"/>`;
    opts.forEach((f, i) => { const x = 14 + i * 156; out += cell(f, x, y + 16, 144) + label("ABCD"[i], x + 72, y + 182); });
    y += 196;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y}" viewBox="0 0 ${W} ${y}"><rect width="${W}" height="${y}" fill="#f9fafb"/>${out}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
/** Picture-option question; null if any two options would look identical (caller retries). */
function figQ(q, rows, correct, wrongs, explanation) {
  const picked = [correct];
  for (const w of wrongs) if (picked.length < 4 && distinct([...picked, w])) picked.push(w);
  if (picked.length < 4) return null;
  const opts = shuffle(picked);
  const answer = opts.indexOf(correct);
  return { q, image: sheet(rows, opts), options: ["Figure A", "Figure B", "Figure C", "Figure D"], answer, explanation: `${explanation} So the answer is ${"ABCD"[answer]}.` };
}

// ---------- shared shapes ----------
const PTS = [-28, 0, 28].flatMap((y) => [-28, 0, 28].map((x) => [x, y]));
const D4 = [0, 90, 180, 270].flatMap((d) => [rot(d), (f) => rot(d)(mirrorV(f))]);
/** Random connected line drawing with a dot and no symmetry at all: all 8 rotations/reflections differ. */
function chiral(segments = 4) {
  for (;;) {
    const used = [pick(range(9))], fig = [], seen = new Set();
    while (fig.length < segments) {
      const a = pick(used), b = pick(range(9).filter((i) => i !== a && Math.abs((i % 3) - (a % 3)) <= 1 && Math.abs(Math.floor(i / 3) - Math.floor(a / 3)) <= 1));
      const k = [a, b].sort().join();
      if (seen.has(k)) continue;
      seen.add(k); used.push(b); fig.push(L(PTS[a], PTS[b]));
    }
    const [x, y] = PTS[pick(used)];
    fig.push(C([x, y], 6, pick(["#111", "#fff"])));
    if (distinct(D4.map((t) => t(fig)))) return fig;
  }
}

// ---------- question types ----------
const RING = [[-45, -45], [0, -45], [45, -45], [45, 0], [45, 45], [0, 45], [-45, 45], [-45, 0]];
const mod = (a, n) => ((a % n) + n) % n;

function series() {
  const turn = pick([45, 90, 135, -45, -90, -135]), step = pick([1, 2, 3, -1, -2, -3]), jump = pick([1, 2, 3, -1, -3].filter((j) => j !== step));
  const a0 = ri(0, 7) * 45, d0 = ri(0, 7), s0 = ri(0, 7), grow = pick([1, -1]);
  const frame = (i, o = {}) => {
    const t = { a: i, d: i, s: i, n: i, ...o };
    const arrow = map(rot(a0 + turn * t.a)([L([0, 18], [0, -20]), P([[0, -22], [-7, -10], [7, -10]], "#111"), L([0, 16], [13, 16])]), ([x, y]) => [x * 0.85, y * 0.85 - 5]);
    const dot = C(RING[mod(d0 + step * t.d, 8)], 6, "#111");
    const sq = move([P([[-6, -6], [6, -6], [6, 6], [-6, 6]], t.s % 2 ? "#111" : "#fff")], ...RING[mod(s0 + jump * t.s, 8)]);
    const bars = (grow > 0 ? 1 : 6) + grow * t.n;
    return [...arrow, dot, ...sq, ...range(bars).map((k) => L([-((bars - 1) * 3) + k * 6, 21], [-((bars - 1) * 3) + k * 6, 31]))];
  };
  if (mod(d0 + step * 4, 8) === mod(s0 + jump * 4, 8)) return null; // dot hidden under square
  for (let i = 0; i < 4; i++) if (mod(d0 + step * i, 8) === mod(s0 + jump * i, 8)) return null;
  return figQ("Which figure comes next in the series?", [[...range(4).map((i) => frame(i)), Q]], frame(4),
    shuffle([frame(4, { a: 3 }), frame(4, { d: 3 }), frame(4, { s: 3 }), frame(4, { n: 3 }), frame(4, { d: 5 }), frame(4, { a: 5 })]),
    `The arrow turns ${Math.abs(turn)}° ${turn > 0 ? "clockwise" : "anticlockwise"}, the dot moves ${Math.abs(step)} place(s) ${step > 0 ? "clockwise" : "anticlockwise"}, the square moves ${Math.abs(jump)} place(s) ${jump > 0 ? "clockwise" : "anticlockwise"} and flips colour, and the bars ${grow > 0 ? "increase" : "decrease"} by one.`);
}

const SHAPES = [
  (f) => C([0, 0], 36, f),
  (f) => P([[-34, -34], [34, -34], [34, 34], [-34, 34]], f),
  (f) => P([[0, -42], [40, 30], [-40, 30]], f),
  (f) => P([[0, -42], [42, 0], [0, 42], [-42, 0]], f),
];
function matrixLatin() {
  const shapes = sample(SHAPES, 3), fills = ["#fff", "#9ca3af", "#111"], counts = [1, 2, 3], offs = sample([0, 1, 2], 3), dirs = [pick([1, 2]), pick([1, 2]), pick([1, 2])];
  const at = (r, c) => [0, 1, 2].map((k) => mod(c + dirs[k] * r + offs[k], 3));
  const make = ([s, f, n]) => [shapes[s](fills[f]), ...range(counts[n]).map((i) => C([(i - (counts[n] - 1) / 2) * 13, 4], 4.5, fills[f] === "#fff" ? "#111" : "#fff"))];
  const t = at(2, 2), alt = (k, d) => make(t.map((v, i) => (i === k ? mod(v + d, 3) : v)));
  return figQ("Which figure completes the pattern?", [0, 1, 2].map((r) => [null, ...[0, 1, 2].map((c) => (r === 2 && c === 2 ? Q : make(at(r, c)))), null]), make(t),
    shuffle([alt(0, 1), alt(0, 2), alt(1, 1), alt(1, 2), alt(2, 1), alt(2, 2)]),
    "Each row and column has each outer shape, each shade and each number of dots exactly once.");
}
const GRID_SEGS = (() => {
  const s = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) { s.push([y * 3 + x, y * 3 + x + 1]); s.push([x * 3 + y, x * 3 + 3 + y]); }
  for (const [a, b] of [[0, 4], [1, 5], [3, 7], [4, 8], [1, 3], [2, 4], [4, 6], [5, 7]]) s.push([a, b]);
  return s;
})();
const segFig = (set) => [...set].sort((a, b) => a - b).map((i) => L(PTS[GRID_SEGS[i][0]], PTS[GRID_SEGS[i][1]]));
const flip = (set, i) => { const s = new Set(set); s.has(i) ? s.delete(i) : s.add(i); return s; };
function matrixXor() {
  const rows = range(3).map(() => {
    for (;;) {
      const a = new Set(sample(range(GRID_SEGS.length), 6)), b = new Set([...sample([...a], 3), ...sample(range(GRID_SEGS.length).filter((i) => !a.has(i)), 3)]);
      return [a, b, new Set([...a, ...b].filter((i) => a.has(i) !== b.has(i)))];
    }
  });
  const [a, b, ans] = rows[2], union = new Set([...a, ...b]);
  return figQ("The third figure in each row is made from the first two. Which figure completes the last row?",
    rows.map((r, i) => [null, segFig(r[0]), segFig(r[1]), i === 2 ? Q : segFig(r[2]), null]), segFig(ans),
    [segFig(union), ...shuffle(range(GRID_SEGS.length)).slice(0, 6).map((i) => segFig(flip(ans, i)))].sort(() => rnd() - 0.5),
    "In every row, lines present in both of the first two figures cancel out; lines present in only one remain.");
}

function oddOne() {
  const base = chiral(5), angles = sample([0, 90, 180, 270], 4);
  const odd = rot(angles[3])(mirrorV(base));
  return figQ("Three of the four figures are the same figure turned around. Which is the odd one out?", [],
    odd, angles.slice(0, 3).map((a) => rot(a)(base)), "The other three are rotations of one figure; the odd one is its mirror image, which no rotation can produce.");
}

const OPS = [
  ["turned 90° clockwise", rot(90)], ["turned 180°", rot(180)], ["turned 90° anticlockwise", rot(270)],
  ["reflected left to right", mirrorV], ["reflected top to bottom", mirrorH],
];
const invertDot = (fig) => fig.map((e) => (e.t === "C" ? { ...e, f: e.f === "#111" ? "#fff" : "#111" } : e));
function analogy() {
  const [name, op] = pick(OPS), a = chiral(4), c = chiral(5), apply = (f) => invertDot(op(f));
  return figQ("The first figure is related to the second. Which figure is related to the third in the same way?",
    [[a, apply(a), "::", c, Q]], apply(c),
    shuffle([op(c), ...OPS.filter(([n]) => n !== name).map(([, o]) => invertDot(o(c)))]),
    `The figure is ${name} and the dot changes colour.`);
}

function reflection() {
  const water = rnd() < 0.5, f = chiral(6), ans = (water ? mirrorH : mirrorV)(f);
  const mirrorLine = water ? [L([-50, 40], [50, 40], true)] : [L([40, -50], [40, 50], true)];
  return figQ(`Which is the correct ${water ? "water image (reflection in water below)" : "mirror image (mirror standing on the right)"} of the figure?`,
    [[[...map(f, ([x, y]) => [x * 0.85 - (water ? 0 : 8), y * 0.85 - (water ? 8 : 0)]), ...mirrorLine]]], ans,
    shuffle([(water ? mirrorV : mirrorH)(f), rot(180)(f), rot(90)(ans), rot(270)(ans), invertDot(ans), f]),
    water ? "A water image flips top and bottom; left and right stay where they are." : "A mirror image flips left and right; top and bottom stay where they are.");
}

// Paper folding: each fold keeps one side and remembers the reflection that undoes it.
const FOLDS = {
  left: { keep: ([x]) => x <= 0, r: ([x, y]) => [-x, y], line: [[0, -50], [0, 50]], name: "right half folded onto the left" },
  right: { keep: ([x]) => x >= 0, r: ([x, y]) => [-x, y], line: [[0, -50], [0, 50]], name: "left half folded onto the right" },
  up: { keep: ([, y]) => y <= 0, r: ([x, y]) => [x, -y], line: [[-50, 0], [50, 0]], name: "bottom half folded up" },
  down: { keep: ([, y]) => y >= 0, r: ([x, y]) => [x, -y], line: [[-50, 0], [50, 0]], name: "top half folded down" },
};
function punch() {
  const h = pick(["left", "right"]), v = pick(["up", "down"]), order = shuffle([h, v]);
  const sx = h === "left" ? -1 : 1, sy = v === "up" ? -1 : 1, W = ([x, y]) => [x * sx, y * sy];
  // third fold: diagonal of the remaining quarter, outer corner kept
  const diag = { keep: ([x, y]) => x * sx + y * sy >= 50, r: ([x, y]) => [sx * (50 - y * sy), sy * (50 - x * sx)], line: [W([0, 50]), W([50, 0])], name: "the inner corner folded over diagonally" };
  const folds = [...order.map((k) => FOLDS[k]), diag];
  const holes = sample(sample([[[42, 23], [23, 42]], [[42, 23], [40, 40]], [[23, 42], [40, 40]], [[45, 16], [28, 40]], [[16, 45], [40, 28]]], 1)[0].map(W), 2);
  const unfold = (pts, list) => list.reduceRight((acc, f) => [...acc, ...acc.map(f.r)].filter((p, i, all) => all.findIndex((q) => key([C(q, 1)]) === key([C(p, 1)])) === i), pts);
  const square = P([[-44, -44], [44, -44], [44, 44], [-44, 44]]), s = 0.88, sc = ([x, y]) => [x * s, y * s];
  const paper = (poly) => P(poly.map(sc), "#fef3c7");
  const half = (k) => ({ left: [[-50, -50], [0, -50], [0, 50], [-50, 50]], right: [[0, -50], [50, -50], [50, 50], [0, 50]], up: [[-50, -50], [50, -50], [50, 0], [-50, 0]], down: [[-50, 0], [50, 0], [50, 50], [-50, 50]] })[k];
  const quarter = [[0, 0], [50, 0], [50, 50], [0, 50]].map(W), tri = [[50, 0], [50, 50], [0, 50]].map(W);
  const full = [[-50, -50], [50, -50], [50, 50], [-50, 50]];
  const stages = [
    [paper(full), L(...folds[0].line.map(sc), true)],
    [square, paper(half(order[0])), L(...(order[0] === "left" || order[0] === "right" ? [[sx * 25, -50], [sx * 25, 50]] : [[-50, sy * 25], [50, sy * 25]]).map(([x, y]) => sc(order[0] === h ? [x === sx * 25 ? 0 : x, y] : [x, y === sy * 25 ? 0 : y])), true)],
    [square, paper(quarter), L(...diag.line.map(sc), true)],
    [square, paper(tri), ...holes.map((p) => C(sc(p), 3.5, "#111"))],
  ];
  // stage 2 shows the second fold line across the half that is left
  stages[1][2] = L(...(order[1] === h ? [[0, sy * 50], [0, 0]] : [[sx * 50, 0], [0, 0]]).map(sc), true);
  const open = (pts) => [paper(full), ...pts.map((p) => C(sc(p), 3.5, "#111"))];
  const all = unfold(holes, folds);
  if (all.length !== 16) return null;
  return figQ("A square sheet is folded along the dashed lines and then punched. How will it look when opened?",
    [[stages[0], "→", stages[1], "→", stages[2], "→", stages[3]]], open(all),
    shuffle([open(unfold(holes, folds.slice(0, 2))), open(all.map(([x, y]) => [y, x])), open([...unfold([holes[0]], folds), ...unfold([holes[1]], folds.slice(0, 2))]), open(unfold(holes.map(([x, y]) => [y * sx * sy, x * sx * sy]), folds)), open(unfold(holes, folds.slice(1)))]),
    "Unfold in reverse order, mirroring the holes across each fold line. Two holes through eight layers give sixteen holes.");
}

// Dot situation
const inPoly = ([x, y], pts) => pts.reduce((inside, [xi, yi], i) => { const [xj, yj] = pts[(i + pts.length - 1) % pts.length]; return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !inside : inside; }, false);
function scene() {
  const o = () => [ri(-13, 13), ri(-13, 13)];
  const [cx, cy] = o(), r = ri(20, 27), [sx, sy] = o(), h = ri(18, 24), [tx, ty] = o(), k = ri(24, 31);
  const circle = C([cx, cy], r), square = P([[sx - h, sy - h], [sx + h, sy - h], [sx + h, sy + h], [sx - h, sy + h]]), tri = P([[tx, ty - k], [tx + k, ty + k * 0.8], [tx - k, ty + k * 0.8]]);
  const regions = {};
  for (let x = -48; x <= 48; x += 2) for (let y = -48; y <= 48; y += 2) {
    const m = `${+(Math.hypot(x - cx, y - cy) < r)}${+inPoly([x, y], square.p)}${+inPoly([x, y], tri.p)}`;
    (regions[m] ||= []).push([x, y]);
  }
  return { fig: [circle, square, tri], regions };
}
function dotSituation() {
  const base = scene(), m = pick(["110", "101", "011", "111"]);
  if ((base.regions[m]?.length || 0) < 40) return null;
  const room = (s, p) => { let best = 99; for (const [k, pts] of Object.entries(s.regions)) if (k !== m) for (const q of pts) best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1])); return best; };
  const withDot = (s) => s.regions[m].reduce((b, p) => (room(s, p) > room(s, b) ? p : b));
  if (room(base, withDot(base)) < 5) return null;
  let good, bad = [];
  for (let i = 0; i < 4000 && (!good || bad.length < 3); i++) {
    const s = scene(), n = s.regions[m]?.length || 0;
    // wrong options must lack the region entirely, but keep all three shapes overlapping so they are not obvious
    if (n >= 40 && !good) good = s; else if (n === 0 && bad.length < 3 && Object.keys(s.regions).length >= 6) bad.push(s);
  }
  if (!good || bad.length < 3) return null;
  const names = ["circle", "square", "triangle"], inside = names.filter((_, i) => m[i] === "1"), outside = names.filter((_, i) => m[i] === "0");
  return figQ("In which of the four figures can a dot be placed so that it lies in the same region as in the given figure?",
    [[[...base.fig, C(withDot(base), 3.5, "#111")]]], good.fig, bad.map((s) => s.fig),
    `The dot is inside the ${inside.join(" and the ")}${outside.length ? ` but outside the ${outside[0]}` : ""}; only one option has such a region.`);
}

// Embedded figure on a 4×4 point grid
const G4 = range(16).map((i) => [(i % 4) * 26 - 39, Math.floor(i / 4) * 26 - 39]);
const G4_SEGS = range(16).flatMap((i) => { const x = i % 4, y = Math.floor(i / 4), s = []; if (x < 3) s.push([x, y, 1, 0]); if (y < 3) s.push([x, y, 0, 1]); if (x < 3 && y < 3) s.push([x, y, 1, 1]); if (x > 0 && y < 3) s.push([x, y, -1, 1]); return s; });
const sk = (s) => s.join(",");
const fig4 = (list) => list.map(([x, y, dx, dy]) => L(G4[y * 4 + x], G4[(y + dy) * 4 + x + dx]));
const contains = (set, target) => range(7).some((i) => range(7).some((j) => target.every(([x, y, dx, dy]) => set.has(sk([x + i - 3, y + j - 3, dx, dy])))));
function embedded() {
  const ends = ([x, y, dx, dy]) => [`${x},${y}`, `${x + dx},${y + dy}`];
  const target = [pick(G4_SEGS)];
  while (target.length < 5) { const s = pick(G4_SEGS), pts = target.flatMap(ends); if (!target.some((t) => sk(t) === sk(s)) && ends(s).some((e) => pts.includes(e))) target.push(s); }
  const noise = (drop) => {
    for (;;) {
      const set = [...target.filter((_, i) => i !== drop), ...sample(G4_SEGS.filter((s) => !target.some((t) => sk(t) === sk(s))), 11)];
      const has = contains(new Set(set.map(sk)), target);
      if (has === (drop === -1)) return fig4(set);
    }
  };
  return figQ("In which option is the given figure hidden (same size, not rotated)?", [[fig4(target)]], noise(-1), sample(range(5), 3).map(noise),
    "Only this option contains all five lines of the given figure; each of the others is missing one.");
}

function counting(kind) {
  let fig, total, q, why;
  if (kind === "tri") {
    const n = ri(3, 4), m = ri(2, 3), top = [0, -44], xs = range(n + 2).map((i) => -46 + (92 * i) / (n + 1));
    fig = [P([top, [46, 40], [-46, 40]]), ...xs.slice(1, -1).map((x) => L(top, [x, 40])), ...range(m).map((i) => { const t = (i + 1) / (m + 1); return L([-46 * t, -44 + 84 * t], [46 * t, -44 + 84 * t]); })];
    total = (((n + 2) * (n + 1)) / 2) * (m + 1); q = "How many triangles are there in the figure?";
    why = `Any two of the ${n + 2} lines from the top make a triangle with each of the ${m + 1} horizontal lines: ${((n + 2) * (n + 1)) / 2} × ${m + 1} = ${total}.`;
  } else {
    const a = kind === "rect" ? ri(4, 5) : ri(5, 6), b = kind === "rect" ? 3 : 4, s = 90 / a;
    fig = [...range(a + 1).map((i) => L([-45 + i * s, (-b * s) / 2], [-45 + i * s, (b * s) / 2])), ...range(b + 1).map((i) => L([-45, -(b * s) / 2 + i * s], [45, -(b * s) / 2 + i * s]))];
    total = kind === "rect" ? ((a * (a + 1)) / 2) * ((b * (b + 1)) / 2) : range(b).reduce((t, k) => t + (a - k) * (b - k), 0);
    q = `How many ${kind === "rect" ? "rectangles (squares included)" : "squares (of all sizes)"} are there in the figure?`;
    why = kind === "rect" ? `Choose 2 of ${a + 1} vertical and 2 of ${b + 1} horizontal lines: ${total}.` : `Add the squares of side 1, 2, 3 and 4: ${range(b).map((k) => (a - k) * (b - k)).join(" + ")} = ${total}.`;
  }
  const opts = shuffle([total, ...sample([-6, -4, -2, 2, 4, 6].map((d) => total + d), 3)]).map(String);
  const image = sheet([[null, fig, null]]);
  return { q: `${q}`, image, options: opts, answer: opts.indexOf(String(total)), explanation: why };
}

// Cube nets: fold the net by walking it, carrying each square's outward normal and in-plane axes.
const NETS = [
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]], [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], [[2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
];
const neg = (v) => v.map((x) => -x);
function foldNet(net) {
  const faces = { 0: { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] } }, todo = [0];
  while (todo.length) {
    const i = todo.pop(), { n, u, v } = faces[i];
    net.forEach(([x, y], j) => {
      const dx = x - net[i][0], dy = y - net[i][1];
      if (faces[j] || Math.abs(dx) + Math.abs(dy) !== 1) return;
      faces[j] = dx === 1 ? { n: u, u: neg(n), v } : dx === -1 ? { n: neg(u), u: n, v } : dy === 1 ? { n: v, u, v: neg(n) } : { n: neg(v), u, v: n };
      todo.push(j);
    });
  }
  return net.map((_, i) => faces[i].n);
}
const ICONS = [
  [C([0, 0], 30)], [P([[-28, -28], [28, -28], [28, 28], [-28, 28]])], [P([[0, -32], [30, 24], [-30, 24]], "#111")],
  [L([-30, 0], [30, 0]), L([0, -30], [0, 30])], [C([0, 0], 30, "#111")], [P([[0, -34], [34, 0], [0, 34], [-34, 0]])],
  [L([-28, -28], [28, 28]), L([28, -28], [-28, 28])], [P([[-28, -28], [28, -28], [28, 28], [-28, 28]], "#111")],
];
function cube() {
  const net = pick(NETS), normals = foldNet(net), icons = sample(ICONS, 6);
  if (new Set(normals.map(String)).size !== 6) throw new Error("bad net " + JSON.stringify(net));
  const i = ri(0, 5), j = normals.findIndex((n) => String(n) === String(neg(normals[i])));
  const w = Math.max(...net.map((p) => p[0])) + 1, h = Math.max(...net.map((p) => p[1])) + 1, s = 112 / Math.max(w, h);
  const unfolded = net.flatMap(([x, y], k) => {
    const cx = (x - w / 2 + 0.5) * s, cy = (y - h / 2 + 0.5) * s, q = s / 2;
    return [P([[cx - q, cy - q], [cx + q, cy - q], [cx + q, cy + q], [cx - q, cy + q]]), ...icons[k].map((e) => ({ ...e, p: e.p.map(([a, b]) => [cx + (a * s) / 90, cy + (b * s) / 90]), r: e.r && R((e.r * s) / 90) }))];
  });
  return figQ("The net is folded into a cube. Which face will be opposite the face shown after the question mark?",
    [Object.assign([unfolded], { cap: 300 }), [null, "Opposite of →", icons[i], null]], icons[j], sample(range(6).filter((k) => k !== i && k !== j), 3).map((k) => icons[k]),
    "Fold the net: faces two squares apart in a straight line, or at the two ends of a zig-zag, end up opposite.");
}

// ---------- assemble ----------
const PLAN = [[series, 6], [matrixLatin, 3], [matrixXor, 4], [oddOne, 5], [analogy, 5], [reflection, 4], [punch, 4], [dotSituation, 3], [embedded, 3], [() => counting("tri"), 1], [() => counting(rnd() < 0.5 ? "rect" : "sq"), 1], [cube, 1]];
const seen = new Set();
const make = (fn) => { for (let t = 0; t < 2000; t++) { const q = fn(); if (q && !seen.has(q.image)) { seen.add(q.image); return q; } } throw new Error(`cannot build ${fn.name}`); };

for (const n of [1, 2]) {
  seed(7000 + n);
  const questions = shuffle(PLAN.flatMap(([fn, count]) => range(count).map(() => make(fn))));
  fs.writeFileSync(new URL(`../api/_tests/oir-fig-${n}.ts`, import.meta.url), `// Generated by scripts/gen-oir-figures.mjs — edit the generator, not this file.
import type { Test } from "./index";

const test: Test = ${JSON.stringify({ id: `oir-fig-${n}`, title: `Image & Pattern Test ${n}`, durationMinutes: 25, questions }, null, 1)};
export default test;
`);
  console.log(`oir-fig-${n}: ${questions.length} questions`);
}
