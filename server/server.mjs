// Vulnforge orchestration server. No external dependencies: Node built-ins only.
// Runs inside the Ubuntu WSL distro (needs the `docker` CLI on PATH).
//   node server/server.mjs
// Serves the built web UI from web/dist and a small JSON API under /api.

import http from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFile } from "node:child_process";
import { randomBytes, createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join, normalize, extname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const WEB_DIR = join(ROOT, "web", "dist");
const CONTENT_DIR = join(ROOT, "content");
const DATA_DIR = join(ROOT, "data");
const STATE_FILE = join(DATA_DIR, "state.json");
const USERS_FILE = join(DATA_DIR, "users.json");
const SECRET_FILE = join(DATA_DIR, "session.key");
const PORT = Number(process.env.VF_PORT || 7878);
// Interface the box ports are published on. Default 0.0.0.0 (all interfaces).
// Set to the Pi's LAN IP (e.g. 192.168.8.70) to keep the vulnerable boxes off
// other interfaces such as tailscale0.
const PUBLISH_IP = process.env.VF_PUBLISH_IP || "0.0.0.0";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const registry = JSON.parse(readFileSync(join(__dirname, "boxes.json"), "utf8"));
const BOX = Object.fromEntries(registry.boxes.map((b) => [b.id, b]));

// ---- tiny promise wrapper around the docker CLI -----------------------------
function docker(args, { input } = {}) {
  return new Promise((resolve) => {
    const child = execFile("docker", args, { timeout: 60000, maxBuffer: 8 << 20 },
      (err, stdout, stderr) => resolve({ code: err ? (err.code ?? 1) : 0, stdout: stdout || "", stderr: stderr || "" }));
    if (input !== undefined) { child.stdin.end(input); }
  });
}
const containerName = (id) => `vf_${id}`;
const newFlag = () => `${registry.flagPrefix}{${randomBytes(16).toString("hex")}}`;

// ---- persisted state --------------------------------------------------------
// state = { instances: { boxId: {flags:{user,root}, startedAt} }, solved: { boxId: {user:bool, root:bool} }, notes:{} }
let state = { instances: {}, solved: {}, notes: {}, progress: {} };
async function loadState() {
  if (existsSync(STATE_FILE)) { try { state = JSON.parse(await readFile(STATE_FILE, "utf8")); } catch {} }
  state.instances ||= {}; state.solved ||= {}; state.notes ||= {}; state.progress ||= {};
}
let saveTimer = null;
function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(STATE_FILE, JSON.stringify(state, null, 2));
  }, 50);
}

// ---- auth: users, password hashing, signed-cookie sessions ------------------
// Passwords are hashed with scrypt and a per-user random salt (never stored in
// plaintext). Sessions are stateless: a cookie carrying "user|expiry" signed with
// an HMAC over a server secret that persists in data/session.key.
let users = {};            // { username: { salt, hash, created } }
let sessionSecret = null;  // Buffer

function loadUsers() {
  if (existsSync(USERS_FILE)) {
    try { users = JSON.parse(readFileSync(USERS_FILE, "utf8")).users || {}; } catch { users = {}; }
  }
}
async function saveUsers() {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(USERS_FILE, JSON.stringify({ users }, null, 2), { mode: 0o600 });
}
function loadSecret() {
  if (process.env.VF_SESSION_SECRET) { sessionSecret = Buffer.from(process.env.VF_SESSION_SECRET); return; }
  if (existsSync(SECRET_FILE)) { sessionSecret = readFileSync(SECRET_FILE); return; }
  sessionSecret = randomBytes(32);
  try { mkdirSync(DATA_DIR, { recursive: true }); writeFileSync(SECRET_FILE, sessionSecret, { mode: 0o600 }); } catch {}
}

function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}
function verifyPassword(username, password) {
  const u = users[username];
  if (!u) return false;
  const derived = scryptSync(String(password), u.salt, 64);
  const stored = Buffer.from(u.hash, "hex");
  return derived.length === stored.length && timingSafeEqual(derived, stored);
}
async function createUser(username, password) {
  username = String(username || "").trim();
  if (!/^[\w.-]{2,32}$/.test(username)) throw new Error("username must be 2-32 chars (letters, digits, . _ -)");
  if (String(password || "").length < 8) throw new Error("password must be at least 8 characters");
  if (users[username]) throw new Error("user already exists");
  users[username] = { ...hashPassword(password), created: Date.now() };
  await saveUsers();
  return username;
}

function sign(value) {
  return createHmac("sha256", sessionSecret).update(value).digest("base64url");
}
function makeToken(username) {
  const payload = `${username}|${Date.now() + SESSION_TTL_MS}`;
  const b = Buffer.from(payload).toString("base64url");
  return `${b}.${sign(b)}`;
}
function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [b, sig] = token.split(".");
  const expected = sign(b);
  const a = Buffer.from(sig || ""), e = Buffer.from(expected);
  if (a.length !== e.length || !timingSafeEqual(a, e)) return null;
  const [username, exp] = Buffer.from(b, "base64url").toString().split("|");
  if (!username || Number(exp) < Date.now() || !users[username]) return null;
  return username;
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function currentUser(req) { return verifyToken(parseCookies(req).vf_session); }
function setSessionCookie(res, token) {
  const attrs = `vf_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}`;
  res.setHeader("Set-Cookie", attrs);
}
function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", "vf_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
}

// ---- box lifecycle ----------------------------------------------------------
function webService(box) {
  return box.services.find((s) => /^http/.test(s.name));
}

async function status(id) {
  const box = BOX[id];
  const r = await docker(["inspect", "-f", "{{.State.Running}}", containerName(id)]);
  const running = r.code === 0 && r.stdout.trim() === "true";
  const inst = state.instances[id];
  const web = webService(box);
  // Every service is published on the host at its hostPort, so the box is
  // reachable from other machines on the LAN at <panel-host>:<hostPort>.
  const ports = box.services
    .filter((s) => s.hostPort)
    .map((s) => ({ name: s.name, container: s.port, host: s.hostPort }));
  return {
    running,
    startedAt: inst?.startedAt ?? null,
    ip: box.ip, // internal lab-bridge IP (used between boxes; not reachable off-host)
    ports,
    webHostPort: running && web?.hostPort ? web.hostPort : null,
  };
}

async function spawn(id) {
  const box = BOX[id];
  if (!box) throw new Error("unknown box");
  await docker(["rm", "-f", containerName(id)]);
  // Publish every service on the host (all interfaces) so the box can be attacked
  // from other machines on the LAN at <panel-host>:<hostPort>. The container still
  // gets its internal lab-bridge IP for box-to-box traffic.
  const publish = [];
  for (const s of box.services) if (s.hostPort) publish.push("-p", `${PUBLISH_IP}:${s.hostPort}:${s.port}`);
  const run = await docker(["run", "-d", "--name", containerName(id),
    "--hostname", id, "--network", registry.network, "--ip", box.ip,
    "--cap-add", "NET_ADMIN", "--label", "vulnforge=1", ...publish, box.image]);
  if (run.code !== 0) throw new Error("spawn failed: " + run.stderr.trim());

  // Fresh flags each spawn, injected after boot so they can never ship in the image.
  const flags = { user: newFlag(), root: newFlag() };
  const inject = [
    `printf '%s\\n' '${flags.user}' > ${box.userHome}/user.txt`,
    `chown ${box.user}: ${box.userHome}/user.txt 2>/dev/null || true`,
    `chmod 640 ${box.userHome}/user.txt`,
    `printf '%s\\n' '${flags.root}' > /root/root.txt`,
    `chmod 600 /root/root.txt`,
  ].join(" && ");
  // Services need a moment to create home dirs / users; retry injection briefly.
  let ok = false;
  for (let i = 0; i < 25 && !ok; i++) {
    const r = await docker(["exec", containerName(id), "sh", "-c", inject]);
    ok = r.code === 0;
    if (!ok) await new Promise((res) => setTimeout(res, 400));
  }
  if (!ok) { await docker(["rm", "-f", containerName(id)]); throw new Error("flag injection failed"); }

  state.instances[id] = { flags, startedAt: Date.now() };
  saveState();
  return status(id);
}

async function stop(id) {
  await docker(["rm", "-f", containerName(id)]);
  delete state.instances[id];
  saveState();
  return status(id);
}

function checkFlag(id, submitted) {
  const inst = state.instances[id];
  if (!inst) return { ok: false, reason: "That box is not running. Spawn it first." };
  const val = String(submitted || "").trim();
  const eq = (a, b) => {
    const ab = Buffer.from(a), bb = Buffer.from(b);
    return ab.length === bb.length && timingSafeEqual(ab, bb);
  };
  let kind = null;
  if (eq(val, inst.flags.user)) kind = "user";
  else if (eq(val, inst.flags.root)) kind = "root";
  if (!kind) return { ok: false, reason: "Not a valid flag for this instance." };
  state.solved[id] ||= {};
  const first = !state.solved[id][kind];
  state.solved[id][kind] = true;
  saveState();
  return { ok: true, kind, first, points: kind === "user" ? BOX[id].userPoints : BOX[id].rootPoints };
}

// ---- content loading --------------------------------------------------------
function readContent(rel) {
  const p = normalize(join(CONTENT_DIR, rel));
  if (!p.startsWith(CONTENT_DIR) || !existsSync(p)) return null;
  return readFileSync(p, "utf8");
}

// ---- HTTP -------------------------------------------------------------------
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".md": "text/markdown",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".png": "image/png" };

function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve) => {
    let d = ""; req.on("data", (c) => { d += c; if (d.length > 1e6) req.destroy(); });
    req.on("end", () => { try { resolve(d ? JSON.parse(d) : {}); } catch { resolve({}); } });
  });
}

async function serveStatic(req, res) {
  let urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (urlPath === "/") urlPath = "/index.html";
  let file = normalize(join(WEB_DIR, urlPath));
  if (!file.startsWith(WEB_DIR) || !existsSync(file)) file = join(WEB_DIR, "index.html"); // SPA fallback
  if (!existsSync(file)) { res.writeHead(404); return res.end("web UI not built yet. Run: cd web && npm install && npm run build"); }
  const buf = await readFile(file);
  res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
  res.end(buf);
}

// Routes anyone may reach without a session (the rest of /api requires login).
const OPEN_ROUTES = new Set(["/api/me", "/api/login", "/api/logout", "/api/setup"]);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const p = url.pathname;
  try {
    // ---- auth routes --------------------------------------------------------
    if (p === "/api/me") {
      const user = currentUser(req);
      return sendJSON(res, 200, { user: user || null, needsSetup: Object.keys(users).length === 0 });
    }
    if (p === "/api/setup" && req.method === "POST") {
      if (Object.keys(users).length > 0) return sendJSON(res, 403, { error: "setup already done" });
      const body = await readBody(req);
      try {
        const username = await createUser(body.username, body.password);
        setSessionCookie(res, makeToken(username));
        return sendJSON(res, 200, { user: username });
      } catch (e) { return sendJSON(res, 400, { error: String(e.message || e) }); }
    }
    if (p === "/api/login" && req.method === "POST") {
      const body = await readBody(req);
      const username = String(body.username || "").trim();
      if (verifyPassword(username, body.password)) {
        setSessionCookie(res, makeToken(username));
        return sendJSON(res, 200, { user: username });
      }
      return sendJSON(res, 401, { error: "invalid username or password" });
    }
    if (p === "/api/logout" && req.method === "POST") {
      clearSessionCookie(res);
      return sendJSON(res, 200, { ok: true });
    }

    // ---- everything else under /api requires a valid session ----------------
    if (p.startsWith("/api/") && !OPEN_ROUTES.has(p) && !currentUser(req)) {
      return sendJSON(res, 401, { error: "authentication required" });
    }

    if (p === "/api/boxes") {
      const out = [];
      for (const b of registry.boxes) {
        const st = await status(b.id);
        out.push({ ...b, flags: undefined, status: st, solved: state.solved[b.id] || {} });
      }
      return sendJSON(res, 200, { subnet: registry.subnet, boxes: out });
    }
    if (p.startsWith("/api/box/")) {
      const [, , , id, action] = p.split("/");
      if (!BOX[id]) return sendJSON(res, 404, { error: "unknown box" });
      if (req.method === "POST" && action === "spawn") return sendJSON(res, 200, await spawn(id));
      if (req.method === "POST" && action === "stop") return sendJSON(res, 200, await stop(id));
      if (req.method === "POST" && action === "submit") {
        const body = await readBody(req);
        return sendJSON(res, 200, checkFlag(id, body.flag));
      }
      if (req.method === "GET" && action === "status") return sendJSON(res, 200, await status(id));
      return sendJSON(res, 400, { error: "bad action" });
    }
    if (p === "/api/content") {
      const name = url.searchParams.get("file") || "";
      if (!/^[\w./-]+$/.test(name)) return sendJSON(res, 400, { error: "bad name" });
      const text = readContent(name);
      return text === null ? sendJSON(res, 404, { error: "not found" }) : sendJSON(res, 200, { text });
    }
    if (p === "/api/notes" && req.method === "POST") {
      const body = await readBody(req);
      if (body.id) { state.notes[body.id] = String(body.text || "").slice(0, 20000); saveState(); }
      return sendJSON(res, 200, { ok: true });
    }
    if (p === "/api/notes" && req.method === "GET") return sendJSON(res, 200, state.notes);
    if (p === "/api/progress" && req.method === "POST") {
      const body = await readBody(req);
      if (body.id) {
        if (body.done) state.progress[String(body.id)] = true;
        else delete state.progress[String(body.id)];
        saveState();
      }
      return sendJSON(res, 200, { ok: true });
    }
    if (p === "/api/progress" && req.method === "GET") return sendJSON(res, 200, state.progress);
    if (p.startsWith("/api/")) return sendJSON(res, 404, { error: "no such endpoint" });
    return serveStatic(req, res);
  } catch (e) {
    console.error(`[500] ${req.method} ${p}:`, e.message || e);
    return sendJSON(res, 500, { error: String(e.message || e) });
  }
});

await loadState();
loadSecret();
loadUsers();
// Optional first-run admin from the environment (handy for Docker). If no users
// exist yet and both vars are set, create the account on boot.
if (Object.keys(users).length === 0 && process.env.VF_ADMIN_USER && process.env.VF_ADMIN_PASS) {
  try { await createUser(process.env.VF_ADMIN_USER, process.env.VF_ADMIN_PASS); console.log(`Created admin user '${process.env.VF_ADMIN_USER}' from environment.`); }
  catch (e) { console.error("Could not create admin from env:", e.message); }
}
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Vulnforge server on http://localhost:${PORT}  (lab subnet ${registry.subnet})`);
  console.log(`Boxes published on ${PUBLISH_IP === "0.0.0.0" ? "all interfaces (0.0.0.0)" : PUBLISH_IP}.`);
  if (Object.keys(users).length === 0) console.log("No users yet — open the panel to create the first account.");
});
