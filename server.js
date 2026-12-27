'use strict';

// Dependency-free local server for the Farough Alvandi resume portfolio.
// It deliberately binds to loopback only; the local admin API is not exposed to the LAN.
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PORT_START = Number(process.env.PORT || 5500);
const HOST = '127.0.0.1';
const PASSWORD_FILE = path.join(ROOT, '.local-admin-password');
const BACKUP_DIR = path.join(ROOT, '.local-backups');
const DATA_DIR = path.join(ROOT, 'data');
const MAX_BODY = 6 * 1024 * 1024;
const ALLOWED_CONTENT = new Set([
  'data/site.json', 'data/profile.json', 'data/wordpress.json', 'data/projects.json',
  'data/security.json', 'data/experience.json', 'data/skills.json', 'data/education.json',
  'data/other.json', 'data/resumes.json', 'data/seo.json', 'data/portfolio.en.json', 'data/internship-interests.json'
]);
const IMAGE_FOLDERS = new Set(['profile', 'projects', 'general', 'og']);
const sessions = new Map();
const loginAttempts = new Map();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function send(res, status, payload, extra = {}) {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(body);
}
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function safeEqual(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  if (x.length !== y.length) return false;
  return crypto.timingSafeEqual(x, y);
}
async function ensureAdminPassword() {
  await fsp.mkdir(BACKUP_DIR, { recursive: true });
  try {
    const existing = (await fsp.readFile(PASSWORD_FILE, 'utf8')).trim();
    if (existing.length >= 20) return existing;
  } catch {}
  const generated = crypto.randomBytes(24).toString('base64url');
  await fsp.writeFile(PASSWORD_FILE, generated + '\n', { flag: 'w', mode: 0o600 });
  return generated;
}
let adminPassword = '';

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const u = new URL(origin);
    const host = (req.headers.host || '').toLowerCase();
    return (u.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(u.hostname) && u.host.toLowerCase() === host);
  } catch { return false; }
}
function requireAuth(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const expiry = sessions.get(token);
  if (!expiry || expiry <= Date.now()) { sessions.delete(token); return false; }
  return true;
}
async function readBody(req) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) { const error = new Error('درخواست بیش از حد بزرگ است.'); error.statusCode = 413; throw error; }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  try { return JSON.parse(raw || '{}'); }
  catch { const error = new Error('JSON ارسالی معتبر نیست؛ ساختار JSON را بررسی کن.'); error.statusCode = 400; throw error; }
}
function contentPathFrom(value) {
  if (typeof value !== 'string' || !ALLOWED_CONTENT.has(value)) return null;
  return path.join(ROOT, value);
}
function validateContent(rel, value) {
  const name = rel.slice(5, -5);
  const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
  const arrayFiles = new Set(['projects', 'wordpress', 'experience', 'skills', 'other']);
  if (arrayFiles.has(name) ? !Array.isArray(value) : !isObject(value)) return arrayFiles.has(name) ? 'محتوای این بخش باید آرایه JSON باشد.' : 'محتوا باید یک شیء JSON باشد.';
  const scan = (v, key = name, depth = 0) => {
    if (depth > 6) return `ساختار بیش از حد تو در تو است: ${key}`;
    if (typeof v === 'string') {
      if (v.length > 5000) return `متن فیلد ${key} بیش از ۵۰۰۰ نویسه است.`;
      if (['url', 'github'].includes(key) && v && !/^(https?:\/\/|mailto:|tel:)/i.test(v)) return `نشانی ${key} معتبر نیست.`;
      if (['photo', 'image', 'images', 'og_image'].includes(key) && v && (!/^assets\/images\/[\w\-./]+$/.test(v) || v.includes('..'))) return `مسیر تصویر ${key} معتبر نیست.`;
      return null;
    }
    if (Array.isArray(v)) { if (v.length > 100) return `تعداد موارد ${key} بیش از ۱۰۰ است.`; for (const x of v) { const err = scan(x, key, depth + 1); if (err) return err; } return null; }
    if (isObject(v)) { for (const [k, x] of Object.entries(v)) { const err = scan(x, k, depth + 1); if (err) return err; } return null; }
    return v == null || ['number', 'boolean'].includes(typeof v) ? null : `نوع داده ${key} معتبر نیست.`;
  };
  if (name === 'profile' && (!Array.isArray(value.roles) || !Array.isArray(value.about))) return 'در پروفایل، roles و about باید آرایه باشند.';
  if (name === 'security' && !Array.isArray(value.findings)) return 'در بخش امنیت، findings باید آرایه باشد.';
  if (name === 'resumes') {
    for (const profile of ['developer', 'security', 'hybrid']) for (const lang of ['fa', 'en']) {
      const d = value[profile]?.[lang];
      if (!isObject(d) || typeof d.title !== 'string' || !d.title.trim()) return `عنوان و ساختار ${profile}.${lang} الزامی است.`;
      for (const field of ['highlights', 'personal_interests', 'experience', 'projects', 'findings', 'skills', 'courses', 'extras']) if (!Array.isArray(d[field])) return `${profile}.${lang}.${field} باید آرایه باشد.`;
    }
    if (value._meta && !isObject(value._meta)) return 'ساختار _meta معتبر نیست.';
  }
  if (name === 'internship-interests') {
    for (const lang of ['fa', 'en']) {
      const item = value[lang];
      if (!isObject(item) || typeof item.title !== 'string' || !item.title.trim()) return `عنوان نسخه ${lang} در پروفایل کارآموزی الزامی است.`;
      if (!Array.isArray(item.professional_interests) || !Array.isArray(item.personal_interests)) return `فهرست علاقه‌مندی‌های تخصصی و شخصی نسخه ${lang} باید آرایه باشد.`;
      if (item.professional_interests.some(x => !isObject(x) || typeof x.title !== 'string' || typeof x.description !== 'string')) return `ساختار حوزه‌های تخصصی نسخه ${lang} معتبر نیست.`;
    }
  }
  if (name === 'portfolio.en') {
    if (!isObject(value.site) || !isObject(value.profile) || !isObject(value.security) || !isObject(value.education)) return 'ساختار ترجمه انگلیسی صفحه نمونه‌کار ناقص است.';
    for (const field of ['wordpress','experience','skills','other']) if (!Array.isArray(value[field])) return `فیلد ${field} در ترجمه انگلیسی باید آرایه باشد.`;
  }
  if (name === 'seo') {
    if (typeof value.site_url !== 'string' || !/^https:\/\//i.test(value.site_url)) return 'site_url باید با https:// شروع شود.';
    for (const field of ['title_fa', 'description_fa', 'title_en', 'description_en']) if (typeof value[field] !== 'string' || !value[field].trim()) return `فیلد ${field} نباید خالی باشد.`;
  }
  if (name === 'projects') for (const project of value) {
    if (!project || typeof project.title !== 'string' || !project.title.trim()) return 'هر پروژه باید عنوان داشته باشد.';
    if (project.status_type && !['live', 'progress'].includes(project.status_type)) return 'status_type پروژه معتبر نیست.';
    if (project.visual && !['rental', 'ajil'].includes(project.visual)) return 'visual پروژه معتبر نیست.';
    if (project.images !== undefined && !Array.isArray(project.images)) return 'images پروژه باید آرایه باشد.';
  }
  const idCollections = name === 'security' ? [['security.findings', value.findings || []]] : arrayFiles.has(name) ? [[name, value]] : [];
  for (const [label, items] of idCollections) {
    const ids = new Set();
    for (const item of items) {
      if (!isObject(item) || typeof item.id !== 'string' || !item.id.trim()) return `هر مورد در ${label} باید شناسه ثابت (id) داشته باشد.`;
      if (ids.has(item.id)) return `شناسه تکراری «${item.id}» در ${label} وجود دارد.`;
      ids.add(item.id);
      if (item.resume_profiles !== undefined && (!Array.isArray(item.resume_profiles) || item.resume_profiles.some(x => !['developer','security','hybrid','infrastructure'].includes(x)))) return `resume_profiles در ${label} معتبر نیست.`;
    }
  }
  if (name === 'security') for (const finding of value.findings) if (finding.severity && !['بحرانی', 'بالا', 'متوسط', 'پایین'].includes(finding.severity)) return 'شدت گزارش امنیتی معتبر نیست.';
  return scan(value);
}


async function collectContentReferenceMap() {
  const references = new Map();
  const walk = (value, at, file) => {
    if (typeof value === 'string' && value.startsWith('assets/images/')) {
      if (!references.has(value)) references.set(value, []);
      references.get(value).push({ file, field: at || '(root)' });
      return;
    }
    if (Array.isArray(value)) value.forEach((item, index) => walk(item, `${at}[${index}]`, file));
    else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) walk(item, at ? `${at}.${key}` : key, file);
  };
  for (const rel of ALLOWED_CONTENT) {
    try { walk(JSON.parse(await fsp.readFile(path.join(ROOT, rel), 'utf8')), '', rel); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return references;
}
async function findContentReferences(targetPath) {
  const references = await collectContentReferenceMap();
  return references.get(targetPath) || [];
}

function sniffImage(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return 'png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
function slug(name) {
  const base = path.basename(String(name || 'image')).replace(/\.[^.]+$/, '').toLowerCase();
  return base.replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'image';
}
async function handleApi(req, res, url) {
  if (!isAllowedOrigin(req)) return send(res, 403, { ok: false, error: 'Origin not allowed' });
  if (url.pathname === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, service: 'farough-portfolio-local', status: 'running' });

  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'local';
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.count >= 8 && Date.now() - attempt.started < 10 * 60 * 1000) return send(res, 429, { ok: false, error: 'تعداد تلاش‌های ورود زیاد است. ده دقیقه بعد دوباره تلاش کن.' });
    const body = await readBody(req);
    if (!safeEqual(body.password || '', adminPassword)) {
      const current = loginAttempts.get(ip);
      if (!current || Date.now() - current.started > 10 * 60 * 1000) loginAttempts.set(ip, { count: 1, started: Date.now() });
      else current.count++;
      await new Promise(resolve => setTimeout(resolve, 250));
      return send(res, 401, { ok: false, error: 'رمز عبور نادرست است.' });
    }
    loginAttempts.delete(ip);
    const token = crypto.randomBytes(32).toString('base64url');
    sessions.set(token, Date.now() + 60 * 60 * 1000);
    return send(res, 200, { ok: true, token, expiresIn: 3600 });
  }

  if (url.pathname === '/api/auth/me' && req.method === 'GET') {
    return requireAuth(req) ? send(res, 200, { ok: true, user: 'local-admin' }) : send(res, 401, { ok: false, error: 'Unauthorized' });
  }
  if (!requireAuth(req)) return send(res, 401, { ok: false, error: 'Unauthorized' });

  if (url.pathname === '/api/content' && req.method === 'GET') {
    const rel = url.searchParams.get('path'); const file = contentPathFrom(rel);
    if (!file) return send(res, 400, { ok: false, error: 'مسیر فایل مجاز نیست.' });
    try {
      const raw = await fsp.readFile(file); return send(res, 200, { ok: true, content: JSON.parse(raw.toString('utf8')), sha: sha256(raw) });
    } catch (err) {
      if (err.code === 'ENOENT') return send(res, 200, { ok: true, content: null, sha: null });
      return send(res, 500, { ok: false, error: 'خواندن فایل JSON ممکن نشد.' });
    }
  }

  if (url.pathname === '/api/content' && req.method === 'PUT') {
    const body = await readBody(req); const file = contentPathFrom(body.path);
    if (!file || body.content === undefined) return send(res, 400, { ok: false, error: 'درخواست ذخیره معتبر نیست.' });
    const validation = validateContent(body.path, body.content);
    if (validation) return send(res, 422, { ok: false, error: validation });
    const raw = Buffer.from(JSON.stringify(body.content, null, 2) + '\n', 'utf8');
    if (raw.length > 250000) return send(res, 413, { ok: false, error: 'حجم فایل JSON بیش از حد مجاز است.' });
    let currentSha = null, oldBuffer = null;
    try { oldBuffer = await fsp.readFile(file); currentSha = sha256(oldBuffer); }
    catch (err) { if (err.code !== 'ENOENT') return send(res, 500, { ok: false, error: 'خواندن نسخه قبلی فایل ناموفق بود.' }); }
    if ((body.sha || null) !== currentSha) return send(res, 409, { ok: false, error: 'فایل از زمان بارگذاری تغییر کرده؛ ابتدا آن را تازه‌سازی کن تا تغییرات هم‌زمان از بین نرود.', conflict: true });
    if (oldBuffer) {
      try {
        await fsp.mkdir(BACKUP_DIR, { recursive: true });
        const backupName = path.basename(body.path, '.json') + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
        await fsp.writeFile(path.join(BACKUP_DIR, backupName), oldBuffer);
      } catch { return send(res, 500, { ok: false, error: 'تهیه نسخه پشتیبان ناموفق بود؛ فایل قبلی دست‌نخورده باقی ماند.' }); }
    }
    await fsp.mkdir(path.dirname(file), { recursive: true });
    const temp = file + '.tmp-' + crypto.randomBytes(4).toString('hex');
    await fsp.writeFile(temp, raw); await fsp.rename(temp, file);
    return send(res, 200, { ok: true, sha: sha256(raw), path: body.path });
  }

  if (url.pathname === '/api/media' && req.method === 'GET') {
    const folder = url.searchParams.get('folder');
    if (!IMAGE_FOLDERS.has(folder)) return send(res, 400, { ok: false, error: 'پوشه تصویر معتبر نیست.' });
    const dir = path.join(ROOT, 'assets', 'images', folder); await fsp.mkdir(dir, { recursive: true });
    const names = await fsp.readdir(dir);
    const files = [];
    const referenceMap = await collectContentReferenceMap();
    for (const name of names) {
      if (!/\.(png|jpe?g|webp)$/i.test(name)) continue;
      const full = path.join(dir, name); const st = await fsp.stat(full); if (!st.isFile()) continue;
      const raw = await fsp.readFile(full); const rel = `assets/images/${folder}/${name}`;
      const references = referenceMap.get(rel) || [];
      files.push({ name, path: rel, sha: sha256(raw), size: st.size, url: '/' + rel, usedBy: [...new Set(references.map(x => x.file))] });
    }
    return send(res, 200, { ok: true, files });
  }
  if (url.pathname === '/api/media' && req.method === 'POST') {
    const body = await readBody(req);
    if (!IMAGE_FOLDERS.has(body.folder) || typeof body.data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) return send(res, 400, { ok: false, error: 'اطلاعات تصویر معتبر نیست.' });
    const buffer = Buffer.from(body.data, 'base64');
    if (buffer.length > 4 * 1024 * 1024) return send(res, 413, { ok: false, error: 'حجم تصویر بیش از ۴ مگابایت است.' });
    const ext = sniffImage(buffer); if (!ext) return send(res, 415, { ok: false, error: 'فقط PNG، JPG و WebP معتبر هستند.' });
    const name = `${slug(body.name)}-${Date.now().toString(36)}.${ext}`;
    const rel = `assets/images/${body.folder}/${name}`; const file = path.join(ROOT, rel);
    await fsp.mkdir(path.dirname(file), { recursive: true }); await fsp.writeFile(file, buffer, { flag: 'wx' });
    return send(res, 200, { ok: true, path: rel, sha: sha256(buffer), url: '/' + rel });
  }
  if (url.pathname === '/api/media' && req.method === 'DELETE') {
    const body = await readBody(req);
    if (typeof body.path !== 'string' || !/^assets\/images\/(profile|projects|general|og)\/[\w\-.\u0600-\u06ff]+\.(png|jpe?g|webp)$/i.test(body.path) || body.path.includes('..')) return send(res, 400, { ok: false, error: 'مسیر تصویر معتبر نیست.' });
    const file = path.join(ROOT, body.path);
    try {
      const raw = await fsp.readFile(file);
      if (sha256(raw) !== body.sha) return send(res, 409, { ok: false, error: 'تصویر تغییر کرده است؛ فهرست را تازه‌سازی کن.' });
      const refs = await findContentReferences(body.path);
      if (refs.length) return send(res, 409, { ok: false, inUse: true, references: refs, error: 'این تصویر هنوز در محتوای سایت استفاده می‌شود. ابتدا مسیر آن را از بخش مربوط در پنل حذف و ذخیره کن؛ سپس تصویر را پاک کن.' });
      await fsp.unlink(file); return send(res, 200, { ok: true });
    } catch (error) {
      if (error.code === 'ENOENT') return send(res, 404, { ok: false, error: 'تصویر پیدا نشد.' });
      return send(res, 500, { ok: false, error: 'بررسی وابستگی تصویر ناموفق بود؛ تصویر حذف نشد.' });
    }
  }
  return send(res, 404, { ok: false, error: 'API endpoint not found' });
}

async function serveStatic(req, res, url) {
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end('Bad Request'); }
  if (pathname.includes('\0') || pathname.split('/').some(part => part === '..' || part.startsWith('.'))) { res.writeHead(404); return res.end('Not Found'); }
  if (pathname === '/resumes') pathname = '/resumes/';
  let file = path.resolve(ROOT, '.' + pathname);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  try {
    let st = await fsp.stat(file); if (st.isDirectory()) file = path.join(file, 'index.html');
    st = await fsp.stat(file); if (!st.isFile()) throw new Error('Not file');
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': st.size,
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Cache-Control': ext === '.html' || ext === '.js' || ext === '.json' ? 'no-store' : 'public, max-age=3600'
    });
    if (req.method !== 'HEAD') fs.createReadStream(file).pipe(res); else res.end();
  } catch {
    try { const notFound = await fsp.readFile(path.join(ROOT, '404.html')); res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(notFound); }
    catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('404 - File not found'); }
  }
}

async function main() {
  adminPassword = await ensureAdminPassword();
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || HOST}`);
      if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end('Method Not Allowed'); }
      if (req.method === 'HEAD') { const originalEnd = res.end.bind(res); res.end = (...args) => originalEnd(...args); }
      return await serveStatic(req, res, url);
    } catch (err) {
      console.error('Request error:', err.message);
      if (!res.headersSent) send(res, err.statusCode || 500, { ok: false, error: err.statusCode ? err.message : 'خطای داخلی سرور محلی.' }); else res.end();
    }
  });
  let port = PORT_START;
  const listen = () => {
    server.once('error', err => {
      if (err.code === 'EADDRINUSE' && port < PORT_START + 10) { port++; return listen(); }
      console.error('Server failed:', err.message); process.exitCode = 1;
    });
    server.listen(port, HOST, () => {
      console.log('\nFarough Alvandi Portfolio is running.');
      console.log(`Website / Resume selector: http://${HOST}:${port}/`);
      console.log(`Resume profiles:            http://${HOST}:${port}/resumes/`);
      console.log(`Admin panel:                http://${HOST}:${port}/admin.html`);
      console.log(`Portfolio overview:         http://${HOST}:${port}/portfolio.html`);
      console.log('\nLocal admin password (keep private):');
      console.log(adminPassword);
      console.log('\nLocal edits are saved in this project folder. Press Ctrl+C to stop.\n');
    });
  };
  listen();
}
main().catch(err => { console.error('Startup failed:', err); process.exit(1); });
