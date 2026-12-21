const express = require('express'), QR = require('qrcode');
const db = require('./db'), { dist, directions } = require('./geo');
const app = express(); app.use(express.static(__dirname + '/public'));
const pts = db.prepare('SELECT * FROM track_points ORDER BY id').all(), adj = pts.map(() => []);
for (const e of db.prepare('SELECT * FROM edges').all()) { adj[e.a].push([e.b, e.metres]); adj[e.b].push([e.a, e.metres]); }
function shortest(from, to) { // Dijkstra
  const d = pts.map(() => Infinity), prev = [], todo = new Set([from]); d[from] = 0;
  while (todo.size) {
    const u = [...todo].reduce((p, q) => d[p] <= d[q] ? p : q); todo.delete(u);
    if (u === to) break;
    for (const [v, w] of adj[u]) if (d[u] + w < d[v]) { d[v] = d[u] + w; prev[v] = u; todo.add(v); }
  }
  if (d[to] === Infinity) return null;
  const path = [to]; while (path[0] !== from) path.unshift(prev[path[0]]);
  return path.map(i => pts[i]);
}
const place = id => db.prepare('SELECT * FROM places WHERE id=?').get(String(id));
app.get('/api/places', (q, r) => r.json(db.prepare('SELECT * FROM places').all()));
app.get('/api/route', (q, r) => {
  const to = place(q.query.to);
  if (!to) return r.status(404).json({ error: 'Unknown destination.' });
  if (to.node === null) return r.status(404).json({ error: `A route to ${to.name} needs to be recorded.` });
  let from;
  if (q.query.lat) { // live GPS: join the recorded walks at the nearest point
    const me = { lat: +q.query.lat, lon: +q.query.lon }, gaps = pts.map(p => dist(p, me));
    from = gaps.indexOf(Math.min(...gaps));
    if (!(gaps[from] <= 25)) return r.status(404).json({ error: 'You are not near a recorded route. Choose your location from the list.' });
  } else from = place(q.query.from)?.node;
  if (from == null) return r.status(404).json({ error: 'No route has been recorded from that starting point.' });
  const path = shortest(from, to.node);
  if (!path) return r.status(404).json({ error: `The recorded walks are not yet connected to ${to.name}. A linking route needs to be recorded.` });
  const metres = Math.round(path.slice(1).reduce((s, p, i) => s + dist(path[i], p), 0));
  r.json({ path, metres, minutes: Math.ceil(metres / 70), destination: to,
    steps: metres ? directions(path, to.name) : [{ text: `You are already at ${to.name}`, at: [path[0].lat, path[0].lon] }] });
});
app.get('/api/qr/:id', async (q, r) => {
  const base = process.env.BASE_URL || `${q.protocol}://${q.get('host')}`;
  r.type('png').send(await QR.toBuffer(`${base}/?start=${encodeURIComponent(q.params.id)}`, { width: 600 }));
});
app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
