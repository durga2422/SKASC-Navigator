# SKASC Navigator
## Run (VS Code PowerShell, Node 22.13+)

    npm.cmd install
    npm.cmd run import
    npm.cmd start

Open http://localhost:3000

## Structure
    data/route1.geojson, route2.geojson   your recorded walks and stops (any route*.geojson is read)
    data/rooms.json      classrooms from the allotment sheet (import_rooms.py rebuilds it)
    public/              page, style, photos
    db.js                SQLite tables: track_points, places
    import.js            GeoJSON to database
    geo.js               distance and turn directions
    server.js            API and QR codes

## How routing works
Each walk becomes a chain of points. Two walks are linked only where their points come within 6 m.
Each stop is matched to its nearest recorded point and the shortest chain wins (Dijkstra). A route can use
more than one walk, in either direction. No other connections are created.
Turns come from the smoothed line: a bend over 35 degrees is a turn. Time assumes 70 m per minute.

## QR codes and phones
Phones only give GPS to https pages. In VS Code open Ports, Forward a Port, 3000, set visibility to Public,
and open the https address. Then open <that address>/api/qr/start (or /api/qr/w1s1 for Admin Block, /api/qr/w2s11 for the Entrance Gate) and print the image.
BASE_URL can be set to force the address inside the QR. The link works only while your server and forwarding run.

## Test
Administrative Block to Library Block shows a route; F Block to Library Block crosses both walks. Any classroom shows "needs to be recorded".
