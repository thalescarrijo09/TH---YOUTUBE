import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.resolve(__dirname, '..');
const WORKSPACE_DIR = path.resolve(PROJECT_DIR, '..', '..');
const OUT_DIR = path.join(WORKSPACE_DIR, 'out');
const PORT = Number(process.env.PORT || 8090);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const PLAYER_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Brilhante: A Fundação de Mineiros (GO) — 9:16</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: radial-gradient(circle at 50% 15%, #231b3a 0%, #0d0b14 75%);
      color: #f6f2e9;
      font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px 16px 36px;
      gap: 16px;
    }
    header { text-align: center; max-width: 520px; }
    h1 {
      font-family: Georgia, serif;
      font-style: italic;
      font-size: 26px;
      color: #fff6dc;
      margin-bottom: 4px;
    }
    .sub { color: #d6c5a3; font-size: 13px; letter-spacing: 0.06em; }
    .phone-frame {
      width: min(390px, 92vw);
      aspect-ratio: 9 / 16;
      background: #000;
      border-radius: 20px;
      overflow: hidden;
      border: 2px solid rgba(255, 224, 140, 0.35);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.72);
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
      background: #000;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
      max-width: 520px;
    }
    a.btn {
      text-decoration: none;
      padding: 10px 16px;
      border-radius: 10px;
      font-weight: 600;
      font-size: 13px;
      transition: transform 0.15s ease, opacity 0.15s ease;
    }
    a.btn:hover { transform: translateY(-1px); opacity: 0.92; }
    .btn-primary { background: #ffd166; color: #19142a; }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.1);
      color: #fff4d6;
      border: 1px solid rgba(255, 224, 140, 0.35);
    }
    .meta {
      font-size: 12px;
      color: rgba(246, 242, 233, 0.65);
      text-align: center;
      max-width: 480px;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <header>
    <h1>Brilhante: A Fundação de Mineiros (GO)</h1>
    <div class="sub">1080×1920 (9:16) · 24 fps · Narração PT-BR + Trilha Original</div>
  </header>

  <div class="phone-frame">
    <video controls playsinline preload="metadata" poster="/out/mineiros_final_qa_sheet.jpg">
      <source src="/out/mineiros_fundacao_9x16_web.mp4" type="video/mp4" />
      <source src="/out/mineiros_fundacao_9x16.mp4" type="video/mp4" />
      Seu navegador não suportou a reprodução direta do MP4. Use os botões de download abaixo.
    </video>
  </div>

  <div class="actions">
    <a class="btn btn-primary" href="/out/mineiros_fundacao_9x16_web.mp4" download="mineiros_fundacao_9x16.mp4">⬇ Baixar MP4 (Web 1080p)</a>
    <a class="btn btn-secondary" href="/out/mineiros_fundacao_9x16.mp4" download="mineiros_fundacao_9x16_master.mp4">⬇ Baixar MP4 Master (CRF 18)</a>
    <a class="btn btn-secondary" href="/scene/">🎬 Abrir Cena 3D Interativa</a>
    <a class="btn btn-secondary" href="/out/mineiros_final_qa_sheet.jpg" target="_blank">🖼 Folha de Contato QA</a>
  </div>

  <p class="meta">
    Base histórica: IBGE (1873 — famílias Carrijo de Rezende · Rio Verde · 24/05/1905 · 31/10/1938 · Pedra Aparada · Parque Nacional das Emas).
  </p>
</body>
</html>`;

function streamFile(req, res, filePath, forceDownload = false) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
  };
  if (forceDownload) {
    headers['Content-Disposition'] = `attachment; filename="${path.basename(filePath)}"`;
  }

  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
    if (start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      ...headers,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': end - start + 1,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { ...headers, 'Content-Length': stat.size });
    fs.createReadStream(filePath).pipe(res);
  }
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === '/' || pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(PLAYER_HTML);
    return;
  }

  if (pathname.startsWith('/out/')) {
    const rel = pathname.slice('/out/'.length);
    const target = path.resolve(OUT_DIR, rel);
    if (!target.startsWith(OUT_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    streamFile(req, res, target);
    return;
  }

  if (pathname === '/scene' || pathname === '/scene/') {
    streamFile(req, res, path.join(PROJECT_DIR, 'index.html'));
    return;
  }
  if (pathname.startsWith('/scene/')) {
    const rel = pathname.slice('/scene/'.length);
    const target = path.resolve(PROJECT_DIR, rel);
    if (!target.startsWith(PROJECT_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    streamFile(req, res, target);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Mineiros 9:16 preview server listening on http://localhost:${PORT}`);
});
