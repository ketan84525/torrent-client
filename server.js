const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: '*' } });

const torrentsMap = {};
let client;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const upload = multer({ dest: 'uploads/' });

// ================= MYSQL =================
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'torrent_app'
});

db.connect(err => {
  if (err) throw err;
  console.log('✅ MySQL Connected');
});

// ================= START =================
(async () => {
  const WebTorrent = (await import('webtorrent')).default;
  client = new WebTorrent();

  console.log('✅ WebTorrent Ready');

  // ================= DOWNLOAD =================
  app.post('/download', upload.single('torrent'), (req, res) => {
    const magnet = req.body.magnet;
    const filePath = req.file ? req.file.path : null;
    const source = magnet || filePath;

    if (!source) return res.status(400).json({ error: 'No input' });

    client.add(source, { path: './downloads' }, (torrent) => {
      torrentsMap[torrent.infoHash] = torrent;

      db.query(
        'INSERT INTO history (name, magnet, progress, status) VALUES (?, ?, ?, ?)',
        [torrent.name, magnet || 'file', 0, 'downloading']
      );

      torrent.on('download', () => {
        const progress = (torrent.progress * 100).toFixed(2);

        io.emit('progress', {
          infoHash: torrent.infoHash,
          name: torrent.name,
          progress,
          speed: torrent.downloadSpeed,
          peers: torrent.numPeers,
          downloaded: torrent.downloaded,
          total: torrent.length,
          files: torrent.files.map((f, i) => ({
            name: f.name,
            length: f.length,
            index: i
          }))
        });

        db.query(
          'UPDATE history SET progress=? WHERE name=?',
          [progress, torrent.name]
        );
      });

      torrent.on('done', () => {
        io.emit('completed', {
          infoHash: torrent.infoHash,
          name: torrent.name
        });

        db.query(
          `UPDATE history SET status='Completed', progress=100 WHERE name=?`,
          [torrent.name]
        );

        delete torrentsMap[torrent.infoHash]; // remove from active
      });
    });

    res.json({ message: 'Download started' });
  });

  // ================= HISTORY =================
  app.get('/history', (req, res) => {
    db.query('SELECT * FROM history ORDER BY id DESC', (err, result) => {
        if (err) return res.status(500).send(err.toString());

        let rows = result.map(item => `
        <tr>
            <td>${item.name}</td>
            <td>${item.progress}%</td>
            <td>${item.status}</td>
            <td>${new Date(item.created_at).toLocaleString()}</td>
        </tr>
        `).join('');

        const html = `
        <html>
        <head>
            <title>History</title>
            <style>
            body { font-family: Arial; background:#111; color:#fff; padding:20px; }
            table { width:100%; border-collapse: collapse; }
            th, td { border:1px solid #555; padding:10px; text-align:center; }
            th { background:#222; }
            tr:nth-child(even) { background:#1a1a1a; }
            </style>
        </head>
        <body>

            <h2>📜 Torrent History</h2>

            <table>
            <tr>
                <th>Name</th>
                <th>Progress</th>
                <th>Status</th>
                <th>Date</th>
            </tr>

            ${rows}

            </table>

        </body>
        </html>
        `;

        res.send(html);
    });
    });

  // ================= PAUSE =================
  app.post('/pause/:hash', (req, res) => {
    const torrent = torrentsMap[req.params.hash];
    if (!torrent) return res.status(404).send('Not found');

    torrent.pause();
    res.json({ message: 'Paused' });
  });

  // ================= RESUME =================
  app.post('/resume/:hash', (req, res) => {
    const torrent = torrentsMap[req.params.hash];
    if (!torrent) return res.status(404).send('Not found');

    torrent.resume();
    res.json({ message: 'Resumed' });
  });

  // ================= STREAM =================
  app.get('/stream/:hash/:fileIndex', (req, res) => {
    const torrent = torrentsMap[req.params.hash];
    if (!torrent) return res.status(404).send('Not found');

    const file = torrent.files[req.params.fileIndex];
    const range = req.headers.range;

    if (!range) return res.status(400).send('Requires Range header');

    const fileSize = file.length;
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0]);
    const end = parts[1] ? parseInt(parts[1]) : fileSize - 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': 'video/mp4'
    });

    file.createReadStream({ start, end }).pipe(res);
  });

  server.listen(3000, () => {
    console.log('🚀 Server running at http://localhost:3000');
  });

})();