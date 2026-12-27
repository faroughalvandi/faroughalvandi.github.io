// Portfolio admin API (Cloudflare Worker).
// Auth: password -> HMAC-signed 1h bearer token. Writes go to GitHub via a fine-grained token kept as a Worker secret.
const REPO = "faroughalvandi/faroughalvandi.github.io";
const BRANCH = "main";
const FILES = new Set(["site", "profile", "wordpress", "projects", "security", "experience", "skills", "education", "other", "resumes", "seo", "portfolio.en", "internship-interests"].map(n => `data/${n}.json`));
const IMG_FOLDERS = new Set(["profile", "projects", "general", "og"]);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_JSON_BYTES = 250000;
const enc = new TextEncoder();

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers }
});
const allowedOrigins = env => (env.ALLOWED_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
function cors(req, env) {
  const origin = req.headers.get("Origin");
  if (!origin || !allowedOrigins(env).includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

// ---------- crypto helpers ----------
const b64url = bytes => { let s = ""; new Uint8Array(bytes).forEach(b => s += String.fromCharCode(b)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, ""); };
const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function hmacKey(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function issue(env) {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64url(enc.encode(JSON.stringify({ sub: "admin", iat: now, exp: now + 3600 })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(payload));
  return `${payload}.${b64url(sig)}`;
}
async function auth(req, env) {
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const [p, s] = token.split(".");
    if (!p || !s) return false;
    const data = JSON.parse(new TextDecoder().decode(unb64(p)));
    return data.sub === "admin" && data.exp > Date.now() / 1000 && await crypto.subtle.verify("HMAC", await hmacKey(env), unb64(s), enc.encode(p));
  } catch { return false; }
}
// Constant-time password comparison (hash both sides to equal length first).
async function passwordMatches(input, expected) {
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(input)), crypto.subtle.digest("SHA-256", enc.encode(expected))]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
// Best-effort brute-force throttle (per isolate). Add a Cloudflare WAF rate-limit rule on /api/auth/login for a hard limit.
const attempts = new Map();
function throttled(ip) {
  const now = Date.now(), e = attempts.get(ip);
  if (!e || now - e.t > 600000) return false;
  return e.n >= 5;
}
function recordFailure(ip) {
  const now = Date.now(), e = attempts.get(ip);
  if (!e || now - e.t > 600000) attempts.set(ip, { n: 1, t: now }); else e.n++;
  if (attempts.size > 500) attempts.clear();
}

// ---------- GitHub helpers ----------
const ghHeaders = env => ({ Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Farough-Portfolio-Admin" });
const ghUrl = path => `https://api.github.com/repos/${REPO}/contents/${path.split("/").map(encodeURIComponent).join("/")}`;
async function readFile(path, env) {
  const r = await fetch(`${ghUrl(path)}?ref=${BRANCH}`, { headers: ghHeaders(env) });
  if (r.status === 404) return { content: null, sha: null };
  if (!r.ok) throw new Error(`GitHub read failed (${r.status})`);
  const d = await r.json();
  const bytes = Uint8Array.from(atob(d.content.replace(/\n/g, "")), c => c.charCodeAt(0));
  return { content: JSON.parse(new TextDecoder().decode(bytes)), sha: d.sha };
}
function utf8ToBase64(value) {
  const bytes = enc.encode(value);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// ---------- content validation ----------
const SAFE_URL = /^(https?:\/\/|mailto:|tel:)/i;
const SAFE_IMG = /^assets\/images\/[\w\-./]+$/;
const isArr = Array.isArray;
const isObj = v => v && typeof v === "object" && !isArr(v);
function scan(v, key, depth) {
  if (depth > 6) return "Structure too deep";
  if (typeof v === "string") {
    if (v.length > 5000) return `Text too long in "${key}"`;
    if ((key === "url" || key === "github") && v && !SAFE_URL.test(v)) return `"${key}" must start with https://, http://, mailto: or tel:`;
    if ((key === "photo" || key === "image" || key === "images" || key === "og_image") && v && (!SAFE_IMG.test(v) || v.includes(".."))) return `"${key}" must be an image path under assets/images/`;
    return null;
  }
  if (isArr(v)) { if (v.length > 100) return `Too many items in "${key}"`; for (const x of v) { const e = scan(x, key, depth + 1); if (e) return e; } return null; }
  if (isObj(v)) { for (const [k, x] of Object.entries(v)) { const e = scan(x, k, depth + 1); if (e) return e; } return null; }
  return v === null || typeof v === "number" || typeof v === "boolean" ? null : "Unsupported value";
}
function validate(path, c) {
  const name = path.slice(5, -5);
  const needArr = ["projects", "skills", "experience", "wordpress", "other"];
  if (needArr.includes(name) && !isArr(c)) return `${name}.json must be a list`;
  if (!needArr.includes(name) && !isObj(c)) return `${name}.json must be an object`;
  if (name === "profile" && (!isArr(c.roles) || !isArr(c.about))) return "profile: roles and about must be lists";
  if (name === "security" && !isArr(c.findings)) return "security: findings must be a list";
  if (name === "resumes") {
    for (const profile of ["developer", "security", "hybrid", "infrastructure"]) {
      for (const lang of ["fa", "en"]) {
        const d = c[profile]?.[lang];
        if (!isObj(d) || typeof d.title !== "string" || !d.title.trim()) return `resumes.json: ${profile}.${lang} title is required`;
        for (const field of ["highlights", "personal_interests", "experience", "projects", "findings", "skills", "courses", "extras"]) if (!isArr(d[field])) return `resumes.json: ${profile}.${lang}.${field} must be an array`;
      }
    }
    if (c._meta && !isObj(c._meta)) return "resumes.json: _meta must be an object";
  }
  if (name === "internship-interests") {
    for (const lang of ["fa", "en"]) {
      const item = c[lang];
      if (!isObj(item) || typeof item.title !== "string" || !item.title.trim()) return `internship-interests.json: ${lang}.title is required`;
      if (!isArr(item.professional_interests) || !isArr(item.personal_interests)) return `internship-interests.json: ${lang} interest lists must be arrays`;
      if (item.professional_interests.some(x => !isObj(x) || typeof x.title !== "string" || typeof x.description !== "string")) return `internship-interests.json: invalid professional interest item in ${lang}`;
    }
  }
  if (name === "seo") {
    if (typeof c.site_url !== "string" || !/^https:\/\//i.test(c.site_url)) return "seo.json: site_url must start with https://";
    for (const field of ["title_fa", "description_fa", "title_en", "description_en"]) if (typeof c[field] !== "string" || !c[field].trim()) return `seo.json: ${field} is required`;
  }
  
  if (name === "projects") for (const p of c) {
    if (!p.title) return "Every project needs a title";
    if (p.status_type && !["live", "progress"].includes(p.status_type)) return "Invalid project status_type";
    if (p.visual && !["rental", "ajil"].includes(p.visual)) return "Invalid project visual";
    if (p.images !== undefined && !isArr(p.images)) return "project images must be a list";
  }
  const idCollections = name === "security" ? [["security.findings", c.findings || []]] : needArr.includes(name) ? [[name, c]] : [];
  for (const [label, items] of idCollections) {
    const ids = new Set();
    for (const item of items) {
      if (!isObj(item) || typeof item.id !== "string" || !item.id.trim()) return `Every item in ${label} needs a stable id`;
      if (ids.has(item.id)) return `Duplicate id in ${label}: ${item.id}`;
      ids.add(item.id);
      if (item.resume_profiles !== undefined && (!isArr(item.resume_profiles) || item.resume_profiles.some(x => !["developer","security","hybrid"].includes(x)))) return `Invalid resume_profiles in ${label}`;
    }
  }
  if (name === "security") for (const f of c.findings) if (f.severity && !["بحرانی", "بالا", "متوسط", "پایین"].includes(f.severity)) return "Invalid severity";
  return scan(c, name, 0);
}


async function collectContentReferenceMap(env) {
  const references = new Map();
  const walk = (value, at, file) => {
    if (typeof value === "string" && value.startsWith("assets/images/")) {
      if (!references.has(value)) references.set(value, []);
      references.get(value).push({ file, field: at || "(root)" });
      return;
    }
    if (isArr(value)) value.forEach((item, index) => walk(item, `${at}[${index}]`, file));
    else if (isObj(value)) for (const [key, item] of Object.entries(value)) walk(item, at ? `${at}.${key}` : key, file);
  };
  // Fail closed on GitHub/API or JSON read errors. A failed reference scan must
  // never be interpreted as proof that an image is unused.
  const records = await Promise.all([...FILES].map(async file => ({ file, content: (await readFile(file, env)).content })));
  for (const record of records) if (record.content) walk(record.content, "", record.file);
  return references;
}
async function findContentReferences(targetPath, env) {
  const references = await collectContentReferenceMap(env);
  return references.get(targetPath) || [];
}

// ---------- image helpers ----------
function sniffImage(b64) {
  const head = Uint8Array.from(atob(b64.slice(0, 24)), c => c.charCodeAt(0));
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "png";
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "jpg";
  if (String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WEBP") return "webp";
  return null;
}
const slug = s => (String(s).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40)) || "image";

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    const origin = req.headers.get("Origin");
    if (origin && !allowedOrigins(env).includes(origin)) return json({ ok: false, error: "Origin not allowed" }, 403, h);
    const readBody = async () => { try { return await req.json(); } catch { return null; } };

    if (url.pathname === "/api/health" && req.method === "GET") return json({ ok: true, service: "portfolio-admin", status: "ready" }, 200, h);

    if (url.pathname === "/api/auth/login" && req.method === "POST") {
      if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ ok: false, error: "Authentication secrets are not configured" }, 503, h);
      const ip = req.headers.get("CF-Connecting-IP") || "unknown";
      if (throttled(ip)) return json({ ok: false, error: "تلاش‌های ناموفق زیاد بود؛ ده دقیقه بعد دوباره امتحان کنید." }, 429, h);
      const body = await readBody();
      if (!body) return json({ ok: false, error: "Invalid JSON" }, 400, h);
      if (typeof body.password !== "string" || body.password.length > 256 || !await passwordMatches(body.password, env.ADMIN_PASSWORD)) {
        recordFailure(ip);
        await new Promise(r => setTimeout(r, 600));
        return json({ ok: false, error: "رمز عبور نادرست است." }, 401, h);
      }
      attempts.delete(ip);
      try { return json({ ok: true, token: await issue(env), expiresIn: 3600 }, 200, h); }
      catch (e) { return json({ ok: false, error: e.message }, 503, h); }
    }
    if (url.pathname === "/api/auth/me" && req.method === "GET") return await auth(req, env) ? json({ ok: true, user: "admin" }, 200, h) : json({ ok: false, error: "Unauthorized" }, 401, h);
    if (!await auth(req, env)) return json({ ok: false, error: "Unauthorized" }, 401, h);

    if (url.pathname === "/api/github/test" && req.method === "GET") {
      const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: ghHeaders(env) });
      return r.ok ? json({ ok: true, repository: REPO }, 200, h) : json({ ok: false, error: `GitHub API ${r.status}` }, 502, h);
    }

    // ----- JSON content -----
    if (url.pathname === "/api/content" && req.method === "GET") {
      const path = url.searchParams.get("path");
      if (!FILES.has(path)) return json({ ok: false, error: "Invalid content path" }, 400, h);
      try { return json({ ok: true, ...await readFile(path, env) }, 200, h); } catch (e) { return json({ ok: false, error: e.message }, 502, h); }
    }
    if (url.pathname === "/api/content" && req.method === "PUT") {
      const body = await readBody();
      if (!body) return json({ ok: false, error: "Invalid JSON" }, 400, h);
      const { path, content, sha } = body;
      if (!FILES.has(path) || content === undefined) return json({ ok: false, error: "Invalid payload" }, 400, h);
      const bad = validate(path, content);
      if (bad) return json({ ok: false, error: bad }, 422, h);
      const raw = JSON.stringify(content, null, 2) + "\n";
      if (enc.encode(raw).length > MAX_JSON_BYTES) return json({ ok: false, error: "Content exceeds 250 KB" }, 413, h);
      let current;
      try { current = await readFile(path, env); } catch (e) { return json({ ok: false, error: e.message }, 502, h); }
      if ((current.sha || null) !== (sha || null)) return json({ ok: false, error: "این فایل در GitHub تغییر کرده؛ دوباره بارگذاری و تلاش کن.", conflict: true }, 409, h);
      const r = await fetch(ghUrl(path), { method: "PUT", headers: { ...ghHeaders(env), "Content-Type": "application/json" }, body: JSON.stringify({ message: `Update ${path} via portfolio admin`, content: utf8ToBase64(raw), branch: BRANCH, ...(sha ? { sha } : {}) }) });
      const result = await r.json();
      if (!r.ok) return json({ ok: false, error: result.message || `GitHub API ${r.status}` }, r.status === 409 ? 409 : 502, h);
      return json({ ok: true, sha: result.content.sha, path }, 200, h);
    }

    // ----- images -----
    if (url.pathname === "/api/media" && req.method === "GET") {
      const folder = url.searchParams.get("folder");
      if (!IMG_FOLDERS.has(folder)) return json({ ok: false, error: "Invalid folder" }, 400, h);
      const r = await fetch(`${ghUrl(`assets/images/${folder}`)}?ref=${BRANCH}`, { headers: ghHeaders(env) });
      if (r.status === 404) return json({ ok: true, files: [] }, 200, h);
      if (!r.ok) return json({ ok: false, error: `GitHub API ${r.status}` }, 502, h);
      const list = await r.json();
      const referenceMap = await collectContentReferenceMap(env);
      const files = (isArr(list) ? list : []).filter(f => f.type === "file" && /\.(png|jpe?g|webp)$/i.test(f.name)).map(f => ({
        name: f.name,
        path: f.path,
        sha: f.sha,
        size: f.size,
        url: f.download_url,
        usedBy: [...new Set((referenceMap.get(f.path) || []).map(ref => ref.file))]
      }));
      return json({ ok: true, files }, 200, h);
    }
    if (url.pathname === "/api/media" && req.method === "POST") {
      const body = await readBody();
      if (!body || !IMG_FOLDERS.has(body.folder) || typeof body.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) return json({ ok: false, error: "Invalid payload" }, 400, h);
      const bytes = Math.floor(body.data.length * 3 / 4) - (body.data.endsWith("==") ? 2 : body.data.endsWith("=") ? 1 : 0);
      if (bytes > MAX_IMAGE_BYTES) return json({ ok: false, error: "حجم تصویر بیش از ۴ مگابایت است." }, 413, h);
      let ext;
      try { ext = sniffImage(body.data); } catch { ext = null; }
      if (!ext) return json({ ok: false, error: "فقط تصاویر PNG، JPG و WebP مجاز است." }, 415, h);
      const path = `assets/images/${body.folder}/${slug(body.name || "image")}-${Date.now().toString(36)}.${ext}`;
      const r = await fetch(ghUrl(path), { method: "PUT", headers: { ...ghHeaders(env), "Content-Type": "application/json" }, body: JSON.stringify({ message: `Upload ${path} via portfolio admin`, content: body.data, branch: BRANCH }) });
      const result = await r.json();
      if (!r.ok) return json({ ok: false, error: result.message || `GitHub API ${r.status}` }, 502, h);
      return json({ ok: true, path, sha: result.content.sha, url: result.content.download_url }, 200, h);
    }
    if (url.pathname === "/api/media" && req.method === "DELETE") {
      const body = await readBody();
      if (!body || typeof body.path !== "string" || typeof body.sha !== "string" || !/^assets\/images\/(profile|projects|general|og)\/[\w\-.]+\.(png|jpe?g|webp)$/i.test(body.path) || body.path.includes("..")) return json({ ok: false, error: "Invalid payload" }, 400, h);
      const refs = await findContentReferences(body.path, env);
      if (refs.length) return json({ ok: false, inUse: true, references: refs, error: "این تصویر هنوز در محتوای سایت استفاده می‌شود. ابتدا مسیر آن را از بخش مربوط در پنل حذف و ذخیره کنید؛ سپس تصویر را پاک کنید." }, 409, h);
      const r = await fetch(ghUrl(body.path), { method: "DELETE", headers: { ...ghHeaders(env), "Content-Type": "application/json" }, body: JSON.stringify({ message: `Delete ${body.path} via portfolio admin`, sha: body.sha, branch: BRANCH }) });
      if (!r.ok) { const result = await r.json().catch(() => ({})); return json({ ok: false, error: result.message || `GitHub API ${r.status}` }, 502, h); }
      return json({ ok: true }, 200, h);
    }
    return json({ ok: false, error: "Not found" }, 404, h);
  }
};
