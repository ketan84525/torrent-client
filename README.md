# 🚀 Torrent Client (Node.js + WebTorrent)

A full-stack torrent client built using **Node.js, Express, WebTorrent, Socket.io, and MySQL**. This application allows users to download torrents using magnet links or `.torrent` files, track progress in real-time, pause/resume downloads, and stream video content directly from torrents.

---

## 📌 Features

- 🔗 Download using Magnet Links or Torrent Files
- ⚡ Real-time Progress Tracking (Socket.io)
- ⏸ Pause & ▶ Resume Downloads
- 🎥 Stream Video while Downloading
- 📜 Download History (MySQL)
- 📊 Live Stats: Speed, Peers, Progress

---

## 🏗 Tech Stack

### Backend
- Node.js
- Express.js
- WebTorrent
- Socket.io
- Multer (file upload)
- MySQL

### Frontend
- HTML
- Tailwind CSS
- Vanilla JavaScript

---

## 📂 Project Structure

```
.
├── server.js
├── package.json
├── public/
│   └── index.html
├── downloads/
├── uploads/
```

---

## ⚙️ Installation & Setup

### 1. Clone Repository
```bash
git clone <your-repo-url>
cd torrent-client
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup MySQL Database

Create database:
```sql
CREATE DATABASE torrent_app;
```

Create table:
```sql
CREATE TABLE history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255),
  magnet TEXT,
  progress FLOAT,
  status VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Update DB config in `server.js` if needed:
```js
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'torrent_app'
});
```

---

## ▶️ Run the Application

```bash
node server.js
```

Open in browser:
```
http://localhost:3000
```

---

## 🔌 API Endpoints

### Start Download
```
POST /download
```
- Accepts: magnet link OR `.torrent` file

### Pause Torrent
```
POST /pause/:hash
```

### Resume Torrent
```
POST /resume/:hash
```

### Stream Video
```
GET /stream/:hash/:fileIndex
```

### History
```
GET /history
```

---

## 📡 Real-time Events (Socket.io)

### Progress Event
```js
socket.on('progress', data => {
  // Contains progress, speed, peers, files
});
```

### Completed Event
```js
socket.on('completed', data => {
  // Torrent finished
});
```

---

## 🎥 Streaming Support

- Uses **HTTP Range Requests**
- Allows video playback while downloading
- Works with `<video>` tag in browser

---

## 🧠 How It Works

1. User submits magnet link or file
2. Backend adds torrent via WebTorrent
3. Progress events emitted via Socket.io
4. UI updates in real-time
5. Data stored in MySQL
6. Streaming handled via range-based API

---

## ⚠️ Notes

- Ensure ports are free (default: 3000)
- Large torrents depend on peer availability
- Streaming works best with video files

---

## 🚀 Future Improvements

- Authentication system
- Multiple file streaming selection
- Torrent prioritization
- Better UI/UX
- Docker support

---

## 📄 License

This project is licensed under the ISC License.

---

## 👨‍💻 Author

Ketan Vyas

---

## ⭐ If you like this project

Give it a star on GitHub ⭐

