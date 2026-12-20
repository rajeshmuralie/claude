// Rebuild index.json and sign every file the app downloads.
// Usage: PROFILES_KEY=/path/to/profiles-signing-ed25519.pem node tools/sign.mjs
// The app only accepts files whose .sig verifies against the public key built into it.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const keyPath = process.env.PROFILES_KEY;
if (!keyPath) { console.error('set PROFILES_KEY to the private key (.pem)'); process.exit(1); }
const key = crypto.createPrivateKey(fs.readFileSync(keyPath));
const sign = (file) => {
  const sig = crypto.sign(null, fs.readFileSync(file), key).toString('base64');
  fs.writeFileSync(file + '.sig', sig + '\n');
};
const ID = /^[a-z0-9][a-z0-9-]{1,47}$/;
const OP = /^0x6[0-9a-f]{2}$/;
const fail = (f, m) => { console.error(`${f}: ${m}`); process.exit(1); };

const entries = [];
for (const name of fs.readdirSync(path.join(root, 'profiles')).filter((n) => n.endsWith('.json')).sort()) {
  const file = path.join(root, 'profiles', name), p = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (p.schema !== 1) fail(name, 'schema must be 1');
  if (!ID.test(p.id) || name !== p.id + '.json') fail(name, 'id must match the file name');
  if (!Number.isInteger(p.version) || p.version < 1) fail(name, 'version must be a whole number ≥ 1 (bump it on every change)');
  if (!['synclink', 'uac'].includes(p.driver)) fail(name, 'driver must be synclink or uac (other drivers need app code first)');
  for (const c of p.controls || []) {
    for (const op of [c.set, c.get, ...(c.resp || [])]) if (!OP.test(op)) fail(name, `${c.key}: opcode ${op} must be a kind-6 SyncLink opcode like 0x600`);
    if (c.type === 'choice' && !(c.options?.length > 0)) fail(name, `${c.key}: choice needs options`);
    if (c.type === 'range' && !(c.min < c.max)) fail(name, `${c.key}: range needs min < max`);
  }
  sign(file);
  entries.push({ id: p.id, version: p.version, name: p.name, driver: p.driver, file: 'profiles/' + name, match: p.match,
    sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') });
}
const index = { schema: 1, updated: new Date().toISOString(), profiles: entries };
fs.writeFileSync(path.join(root, 'index.json'), JSON.stringify(index, null, 2) + '\n');
sign(path.join(root, 'index.json'));
console.log(`signed index.json + ${entries.length} profile(s)`);
