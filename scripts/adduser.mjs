#!/usr/bin/env node
// Create or reset a Vulnforge login from the command line.
//   node scripts/adduser.mjs <username> <password>
// Passwords are stored scrypt-hashed with a per-user random salt in data/users.json.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const USERS_FILE = join(DATA_DIR, "users.json");

const [, , username, password] = process.argv;
if (!username || !password) {
  console.error("Usage: node scripts/adduser.mjs <username> <password>");
  process.exit(1);
}
if (!/^[\w.-]{2,32}$/.test(username)) { console.error("Username must be 2-32 chars: letters, digits, . _ -"); process.exit(1); }
if (password.length < 8) { console.error("Password must be at least 8 characters."); process.exit(1); }

let store = { users: {} };
if (existsSync(USERS_FILE)) { try { store = JSON.parse(readFileSync(USERS_FILE, "utf8")); store.users ||= {}; } catch {} }

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(password, salt, 64).toString("hex");
const existed = !!store.users[username];
store.users[username] = { salt, hash, created: Date.now() };

mkdirSync(DATA_DIR, { recursive: true });
writeFileSync(USERS_FILE, JSON.stringify(store, null, 2), { mode: 0o600 });
console.log(`${existed ? "Reset password for" : "Created"} user '${username}'. Restart the server if it is running.`);
