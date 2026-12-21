// npm run import : reads every data/route*.geojson, joins recorded walks that touch, stores everything
const fs = require('fs'), db = require('./db'), { dist } = require('./geo');
const JOIN_M = 6; // two different walks count as connected where their points come within 6 m
const IMAGES = { 'Administrative Block':'admin','Library Block':'library','J Block':'j','A Block':'a','B Block':'b','C Block':'c','D Block':'d',
  'Commerce Block':'commerce','Management Science Block':'mgmt','Dept Of Electronics And Communication':'ece','Dept Of Computer Science':'cs' };
db.exec(`DROP TABLE IF EXISTS places; DROP TABLE IF EXISTS edges; DROP TABLE IF EXISTS track_points;
CREATE TABLE track_points(id INTEGER PRIMARY KEY, walk INTEGER, lat REAL, lon REAL);
CREATE TABLE edges(a INTEGER, b INTEGER, metres REAL);
CREATE TABLE places(id TEXT PRIMARY KEY, name TEXT NOT NULL, node INTEGER, image TEXT);`);
const pts = [], walks = [], places = [];
fs.readdirSync(__dirname + '/data').filter(f => /^route.*\.geojson$/.test(f)).sort().forEach((file, w) => {
  const { features } = JSON.parse(fs.readFileSync(`${__dirname}/data/${file}`));
  const line = features.find(f => f.geometry.type === 'LineString');
  if (!line) return console.log('Skipped (no route line):', file);
  const first = pts.length;
  for (const [lon, lat] of line.geometry.coordinates) pts.push({ id: pts.length, walk: w, lat, lon }); // GeoJSON order is lon, lat
  walks.push([first, pts.length - 1]);
  for (const f of features.filter(f => f.geometry.type === 'Point')) {
    const [lon, lat] = f.geometry.coordinates, mine = pts.slice(first);
    const gaps = mine.map(p => dist(p, { lat, lon })), k = gaps.indexOf(Math.min(...gaps));
    places.push({ id: `w${w + 1}s${f.properties.order}`, name: f.properties.name, node: gaps[k] <= 10 ? mine[k].id : null });
  }
});
const edge = db.prepare('INSERT INTO edges VALUES(?,?,?)');
db.exec('BEGIN');
const p = db.prepare('INSERT INTO track_points VALUES(?,?,?,?)');
pts.forEach(q => p.run(q.id, q.walk, q.lat, q.lon));
for (const [a, b] of walks) for (let i = a; i < b; i++) edge.run(i, i + 1, dist(pts[i], pts[i + 1]));
let joins = 0;
for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
  if (pts[i].walk !== pts[j].walk && dist(pts[i], pts[j]) <= JOIN_M) { edge.run(i, j, dist(pts[i], pts[j])); joins++; }
const pl = db.prepare('INSERT INTO places VALUES(?,?,?,?)');
pl.run('start', 'Recording start point (walk 1)', 0, null);
for (const q of places) {
  const img = IMAGES[q.name];
  pl.run(q.id, q.name, q.node, img && fs.existsSync(`${__dirname}/public/img/${img}.jpg`) ? `img/${img}.jpg` : null);
}
for (const r of require('./data/rooms.json')) pl.run(r.id, `${r.name} (${r.block} ${r.room})`, null, null);
db.exec('COMMIT');
console.log(`${walks.length} walks, ${pts.length} points, ${joins} join links, ${places.length} destinations`);
