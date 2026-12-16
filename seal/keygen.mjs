// Makes the matcher key pair.
//   public key  -> matcher.pub.json            (serve it next to the bundle; the browser seals to it)
//   secret key  -> ../keys/matcher.secret.json  (never deployed, never committed; only the matcher needs it)
// Refuses to overwrite an existing key unless run with --force: orders sealed to the old key
// can only be opened with the old secret.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { keygen, toB64, SCHEME } from "./core.mjs";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "..");
const pubFile = path.join(here, "matcher.pub.json");
const secFile = path.join(root, "keys", "matcher.secret.json");

if (existsSync(secFile) && !process.argv.includes("--force")) {
  console.error(`${path.relative(root, secFile)} already exists. Use --force to replace it.`);
  process.exit(1);
}
const { publicKey, secretKey, kid } = keygen();
const created = new Date().toISOString();
await mkdir(path.dirname(secFile), { recursive: true });
await writeFile(secFile, JSON.stringify({ scheme: SCHEME, kid, created, secretKey: toB64(secretKey) }, null, 2) + "\n", { mode: 0o600 });
await writeFile(pubFile, JSON.stringify({ scheme: SCHEME, kid, created, publicKey: toB64(publicKey) }, null, 2) + "\n");
console.log(`matcher key ${kid}\n  public: ${path.relative(root, pubFile)}\n  secret: ${path.relative(root, secFile)} (keep private)`);
