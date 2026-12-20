#!/usr/bin/env node
// 本地博客编辑器：一个进程同时提供编辑页面、保存后即时构建预览、图片上传、一键发布。
// 默认地址 http://127.0.0.1:4100/editor ，只监听本机。

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const POSTS_DIR = path.join(ROOT, 'source', '_posts');
const SCAFFOLD = path.join(ROOT, 'scaffolds', 'post.md');
const PUBLIC_DIR = path.join(ROOT, 'public');
const EDITOR_HTML = path.join(__dirname, 'index.html');
const HEXO_BIN = path.join(ROOT, 'node_modules', 'hexo', 'bin', 'hexo');

const PORT = Number(process.env.EDITOR_PORT || 4100);
const HOST = '127.0.0.1';
const SITE_URL = 'https://qj1122.github.io';

const MD_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/;
const SLUG_RE = /^[A-Za-z0-9][A-Za-z0-9-_]*$/;
const SAFE_IMG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const IMG_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp']);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.bmp': 'image/bmp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
};

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let ended = false;
    req.on('data', (chunk) => {
      if (ended) return;
      size += chunk.length;
      if (size > limit) {
        ended = true;
        reject(new HttpError(413, '内容过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!ended) resolve(Buffer.concat(chunks));
    });
    req.on('error', (err) => {
      if (!ended) reject(err);
    });
  });
}

async function readJson(req, limit = 5 * 1024 * 1024) {
  const buf = await readBody(req, limit);
  try {
    return JSON.parse(buf.toString('utf8') || '{}');
  } catch {
    throw new HttpError(400, '请求内容不是合法 JSON');
  }
}

function run(cmd, args, options = {}) {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      {
        cwd: ROOT,
        windowsHide: true,
        maxBuffer: 16 * 1024 * 1024,
        timeout: options.timeout || 120000,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: '0',
          ...(options.env || {}),
        },
      },
      (err, stdout, stderr) => {
        let code = 0;
        if (err) code = typeof err.code === 'number' ? err.code : 1;
        resolve({
          code,
          stdout: String(stdout || ''),
          stderr: String(stderr || ''),
          timedOut: Boolean(err && err.killed),
        });
      }
    );
  });
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmtDate(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function parseFrontMatter(content) {
  const meta = {};
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return meta;
  for (const line of m[1].split(/\r?\n/)) {
    const hit = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (hit) meta[hit[1]] = hit[2].trim().replace(/^["']|["']$/g, '');
  }
  return meta;
}

function postInfo(content, file, mtimeMs) {
  const meta = parseFrontMatter(content);
  return {
    file,
    title: meta.title || file.replace(/\.md$/i, ''),
    date: meta.date || '',
    abbrlink: meta.abbrlink || '',
    updatedAt: Math.round(mtimeMs || 0),
  };
}

async function listPostFiles() {
  const names = await fsp.readdir(POSTS_DIR);
  return names.filter((n) => MD_RE.test(n) && !n.startsWith('.'));
}

async function collectAbbrlinks() {
  const set = new Set();
  for (const name of await listPostFiles()) {
    try {
      const content = await fsp.readFile(path.join(POSTS_DIR, name), 'utf8');
      const link = parseFrontMatter(content).abbrlink;
      if (link) set.add(link);
    } catch {
      // 单篇读失败不影响其它文章
    }
  }
  return set;
}

function makeAbbrlink(existing) {
  let value;
  do {
    value = crypto.randomBytes(4).toString('hex');
  } while (existing.has(value));
  existing.add(value);
  return value;
}

function ensureAbbrlink(content, existing) {
  const m = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!m) return { content, abbrlink: '' };
  const fm = m[1];
  const hit = fm.match(/^abbrlink:\s*([A-Za-z0-9_-]+)\s*$/m);
  if (hit) return { content, abbrlink: hit[1] };
  const link = makeAbbrlink(existing);
  const fm2 = /^abbrlink:\s*$/m.test(fm)
    ? fm.replace(/^abbrlink:\s*$/m, () => `abbrlink: ${link}`)
    : `${fm}\nabbrlink: ${link}`;
  const rest = content.slice(m[0].length);
  return {
    content: `---\n${fm2}\n---\n${rest}`,
    abbrlink: link,
  };
}

function previewUrlFor(abbrlink) {
  return abbrlink ? `/posts/${abbrlink}/` : null;
}

// ---------- Hexo 构建（串行队列） ----------

let buildQueue = Promise.resolve();
let lastBuild = { ok: true, log: '', at: 0 };

function enqueueBuild() {
  const task = buildQueue.then(async () => {
    const started = Date.now();
    // 只删缓存库 db.json 再 generate（约 1.8 秒）：
    // 清掉 Hexo 在 Windows 上给新增图片错绑文章的资源记录，同时比 hexo clean 快很多。
    await fsp.rm(path.join(ROOT, 'db.json'), { force: true }).catch(() => {});
    const r = await run(process.execPath, [HEXO_BIN, 'generate'], { timeout: 90000 });
    const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
    const log = stripAnsi(`${r.stdout}\n${r.stderr}`).trim();
    lastBuild = {
      ok: r.code === 0,
      log: log.split(/\r?\n/).filter(Boolean).slice(-12).join('\n'),
      at: Date.now(),
      ms: Date.now() - started,
    };
    return lastBuild;
  });
  buildQueue = task.catch(() => {});
  return task;
}

// ---------- 路由处理 ----------

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (pathname === '/api/posts' && req.method === 'GET') {
    const names = await listPostFiles();
    const posts = [];
    for (const name of names) {
      const full = path.join(POSTS_DIR, name);
      const [content, st] = await Promise.all([fsp.readFile(full, 'utf8'), fsp.stat(full)]);
      posts.push(postInfo(content, name, st.mtimeMs));
    }
    posts.sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.updatedAt - a.updatedAt);
    return sendJson(res, 200, { posts });
  }

  if (pathname === '/api/post' && req.method === 'GET') {
    const file = String(searchParams.get('file') || '');
    if (!MD_RE.test(file)) throw new HttpError(400, '文件名不合法');
    const full = path.join(POSTS_DIR, file);
    let content;
    try {
      content = await fsp.readFile(full, 'utf8');
    } catch {
      throw new HttpError(404, '文章不存在');
    }
    const st = await fsp.stat(full);
    const info = postInfo(content, file, st.mtimeMs);
    return sendJson(res, 200, { ...info, content, preview: previewUrlFor(info.abbrlink) });
  }

  if (pathname === '/api/new' && req.method === 'POST') {
    const body = await readJson(req);
    const title = String(body.title || '').trim();
    let slug = String(body.slug || '').trim();
    slug = slug.replace(/\.md$/i, '');
    if (!title) throw new HttpError(400, '标题不能为空');
    if (!SLUG_RE.test(slug)) throw new HttpError(400, '英文文件名只能用字母、数字、- 和 _');
    const file = `${slug}.md`;
    const full = path.join(POSTS_DIR, file);
    if (fs.existsSync(full)) throw new HttpError(409, `文件已存在：source/_posts/${file}`);

    let template = await fsp.readFile(SCAFFOLD, 'utf8');
    const date = fmtDate(new Date());
    template = template
      .replace(/\{\{\s*title\s*\}\}/g, () => JSON.stringify(title))
      .replace(/\{\{\s*date\s*\}\}/g, () => date);

    const existing = await collectAbbrlinks();
    const { content, abbrlink } = ensureAbbrlink(template, existing);
    await fsp.writeFile(full, content, 'utf8');
    const build = await enqueueBuild();
    return sendJson(res, 200, {
      ok: true,
      file,
      abbrlink,
      preview: previewUrlFor(abbrlink),
      buildMs: build.ms || 0,
    });
  }

  if (pathname === '/api/save' && req.method === 'POST') {
    const body = await readJson(req);
    const file = String(body.file || '');
    const content = String(body.content ?? '');
    if (!MD_RE.test(file)) throw new HttpError(400, '文件名不合法');
    const full = path.join(POSTS_DIR, file);
    let old = null;
    try {
      old = await fsp.readFile(full, 'utf8');
    } catch {
      throw new HttpError(404, '文章不存在，请先新建');
    }

    const existing = await collectAbbrlinks();
    const fixed = ensureAbbrlink(content, existing);
    if (fixed.content !== old) {
      await fsp.writeFile(full, fixed.content, 'utf8');
    }

    let build = lastBuild;
    if (fixed.content !== old) {
      build = await enqueueBuild();
    }
    const info = postInfo(fixed.content, file, Date.now());
    if (!build.ok) {
      return sendJson(res, 422, {
        error: '已保存，但 Hexo 构建失败，预览没有更新',
        log: build.log,
        post: info,
      });
    }
    return sendJson(res, 200, {
      ok: true,
      changed: fixed.content !== old,
      abbrlink: fixed.abbrlink,
      preview: previewUrlFor(fixed.abbrlink),
      post: info,
      buildMs: build.ms || 0,
      content: fixed.content,
    });
  }

  if (pathname === '/api/upload' && req.method === 'POST') {
    const file = String(searchParams.get('file') || '');
    if (!MD_RE.test(file)) throw new HttpError(400, '请先打开一篇文章');
    const full = path.join(POSTS_DIR, file);
    if (!fs.existsSync(full)) throw new HttpError(404, '文章不存在');

    const rawName = path.basename(String(searchParams.get('name') || 'image.png'));
    const ext = path.extname(rawName).toLowerCase();
    if (!IMG_EXTS.has(ext)) throw new HttpError(400, '只支持 png / jpg / gif / webp / svg / bmp');
    let stem = rawName.slice(0, -ext.length);
    if (!SAFE_IMG_RE.test(stem)) {
      stem = `img-${Date.now()}`;
    }

    const buf = await readBody(req, 20 * 1024 * 1024);
    if (!buf.length) throw new HttpError(400, '图片内容为空');

    const slug = file.replace(/\.md$/i, '');
    const assetDir = path.join(POSTS_DIR, slug);
    await fsp.mkdir(assetDir, { recursive: true });

    let finalName = `${stem}${ext}`;
    let index = 1;
    while (fs.existsSync(path.join(assetDir, finalName))) {
      finalName = `${stem}-${index}${ext}`;
      index += 1;
    }
    await fsp.writeFile(path.join(assetDir, finalName), buf);
    return sendJson(res, 200, { ok: true, name: finalName, dir: `${slug}/` });
  }

  if (pathname === '/api/publish' && req.method === 'POST') {
    const status = await run('git', ['status', '--porcelain'], { timeout: 20000 });
    if (status.code !== 0) {
      return sendJson(res, 500, {
        error: 'git status 执行失败',
        log: (status.stdout + status.stderr).trim(),
      });
    }

    // 上一次发布可能已提交但推送失败：工作区干净时也要检查有没有未推送的提交
    const aheadRun = await run('git', ['rev-list', '--count', '@{u}..HEAD'], { timeout: 20000 });
    const ahead = aheadRun.code === 0 ? Number(aheadRun.stdout.trim()) || 0 : 0;

    if (!status.stdout.trim() && ahead === 0) {
      return sendJson(res, 200, { ok: true, noChanges: true, message: '没有需要发布的改动' });
    }

    let commitLog = '';
    if (status.stdout.trim()) {
      const add = await run('git', ['add', '-A'], { timeout: 30000 });
      if (add.code !== 0) {
        return sendJson(res, 500, { error: 'git add 失败', log: (add.stdout + add.stderr).trim() });
      }
      const diff = await run('git', ['diff', '--cached', '--quiet'], { timeout: 20000 });
      if (diff.code !== 0) {
        let customMessage = '';
        try {
          const body = await readJson(req, 64 * 1024);
          customMessage = String(body.message || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        } catch {
          // 前端不传 message 时用默认提交信息
        }
        const message = customMessage || `post: 更新博客 ${fmtDate(new Date()).slice(0, 16)}`;
        const commit = await run('git', ['commit', '-m', message], { timeout: 30000 });
        if (commit.code !== 0) {
          return sendJson(res, 500, {
            error: 'git commit 失败',
            log: `${commit.stdout}\n${commit.stderr}`.trim(),
          });
        }
        commitLog = commit.stdout.trim();
      }
    }

    // GitHub 连接不稳定：失败后自动重试几次
    const attempts = 3;
    let push = null;
    for (let i = 0; i < attempts; i += 1) {
      push = await run('git', ['push'], { timeout: 30000 });
      if (push.code === 0) break;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, 2000));
    }
    if (push.code !== 0) {
      return sendJson(res, 500, {
        error: (push.timedOut ? 'git push 超时' : 'git push 失败（GitHub 连接不通，已重试 ' + attempts + ' 次；提交已保存在本地，连上后再次点击发布即可补推）'),
        log: `${push.stdout}\n${push.stderr}`.trim(),
      });
    }
    return sendJson(res, 200, {
      ok: true,
      message: '已推送到 GitHub，约 1 分钟后线上更新',
      log: `${commitLog}\n${push.stdout}\n${push.stderr}`.trim().split(/\r?\n/).filter(Boolean).slice(-6).join('\n'),
      site: SITE_URL,
    });
  }

  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, lastBuild, sites: SITE_URL });
  }

  return sendJson(res, 404, { error: '接口不存在' });
}

async function serveStatic(req, res, pathname) {
  const base = path.resolve(PUBLIC_DIR, `.${pathname}`);
  if (base !== PUBLIC_DIR && !base.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }

  let filePath = base;
  let st = await fsp.stat(filePath).catch(() => null);
  if (st && st.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    st = await fsp.stat(filePath).catch(() => null);
  }
  if (!st && !path.extname(filePath)) {
    const alt = path.join(filePath, 'index.html');
    const altSt = await fsp.stat(alt).catch(() => null);
    if (altSt && altSt.isFile()) {
      filePath = alt;
      st = altSt;
    }
  }
  if (!st || !st.isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`404 Not Found: ${pathname}`);
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

async function route(req, res) {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    throw new HttpError(400, '路径编码错误');
  }

  if (pathname.startsWith('/api/')) {
    return handleApi(req, res, { pathname, searchParams: url.searchParams });
  }

  if (pathname === '/editor' || pathname === '/editor/' || pathname === '/editor.html') {
    const html = await fsp.readFile(EDITOR_HTML);
    res.writeHead(200, {
      'Content-Type': MIME['.html'],
      'Content-Length': html.length,
      'Cache-Control': 'no-store',
    });
    res.end(html);
    return;
  }

  return serveStatic(req, res, pathname);
}

const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    if (req.url && req.url.startsWith('/api/')) {
      sendJson(res, status, { error: err.message || '服务器内部错误' });
    } else {
      res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(err.message || '服务器内部错误');
    }
    if (!(err instanceof HttpError)) console.error('[editor]', err);
  }
});

async function openBrowser(target) {
  if (process.env.EDITOR_NO_OPEN === '1') return;
  try {
    const { spawn } = await import('node:child_process');
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', target], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [target], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [target], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // 打不开浏览器不影响服务
  }
}

async function main() {
  // 启动时先构建一次，保证预览是最新的
  const initial = await enqueueBuild().catch(() => null);
  if (initial && !initial.ok) {
    console.error('[editor] 初始构建失败：\n' + initial.log);
  }

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`端口 ${PORT} 已被占用。可以换端口：set EDITOR_PORT=4101 && node tools\\editor\\server.mjs`);
      process.exit(1);
    }
    throw err;
  });

  server.listen(PORT, HOST, async () => {
    const target = `http://${HOST}:${PORT}/editor`;
    console.log(`[editor] 编辑器已启动：${target}`);
    console.log(`[editor] 实时预览由本进程构建，无需再开 hexo server`);
    console.log('[editor] 关闭这个窗口或按 Ctrl+C 即可停止');
    await openBrowser(target);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
