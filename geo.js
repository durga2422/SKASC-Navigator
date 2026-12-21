const R = 111320, rad = Math.PI / 180;
// local metres: x east, y north
const xy = (p, o) => [(p.lon - o.lon) * R * Math.cos(o.lat * rad), (p.lat - o.lat) * R];
const dist = (a, b) => Math.hypot(...xy(b, a));
function offLine(p, a, b) {
  const [px, py] = xy(p, a), [bx, by] = xy(b, a);
  const t = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1)));
  return Math.hypot(px - t * bx, py - t * by);
}
// Douglas-Peucker: smooths GPS jitter before detecting turns
function simplify(pts, tol = 4) {
  if (pts.length < 3) return pts;
  let max = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = offLine(pts[i], pts[0], pts.at(-1));
    if (d > max) { max = d; k = i; }
  }
  return max <= tol ? [pts[0], pts.at(-1)]
    : [...simplify(pts.slice(0, k + 1), tol), ...simplify(pts.slice(k), tol).slice(1)];
}
function directions(pts, destination) {
  const s = simplify(pts), steps = [], at = p => [p.lat, p.lon];
  let verb = 'Go straight', run = 0, from = s[0];
  for (let i = 1; i < s.length; i++) {
    run += dist(s[i - 1], s[i]);
    if (i === s.length - 1) break;
    const [ax, ay] = xy(s[i], s[i - 1]), [bx, by] = xy(s[i + 1], s[i]);
    const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) / rad; // positive = left
    if (Math.abs(turn) < 35) continue;
    steps.push({ text: `${verb} for about ${Math.round(run)} m`, at: at(from) });
    verb = Math.abs(turn) > 150 ? 'Turn back and walk' : turn > 0 ? 'Turn left and walk' : 'Turn right and walk';
    run = 0; from = s[i];
  }
  if (run > 0) steps.push({ text: `${verb} for about ${Math.round(run)} m`, at: at(from) });
  steps.push({ text: `Arrived at ${destination}`, at: at(s.at(-1)) });
  return steps;
}
module.exports = { dist, directions };
