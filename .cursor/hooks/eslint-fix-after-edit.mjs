import { spawnSync } from "node:child_process";

const chunks = [];
for await (const chunk of process.stdin) {
  chunks.push(chunk);
}

const raw = Buffer.concat(chunks).toString("utf8");
let payload = {};

try {
  payload = raw ? JSON.parse(raw) : {};
} catch {
  process.exit(0);
}

const source = JSON.stringify(payload);
const pathMatch = source.match(/"((?:src\/|src\\\\)[^"]+\.ts)"/i);
if (!pathMatch) {
  process.exit(0);
}

const filePath = pathMatch[1].replace(/\\\\/g, "/");
spawnSync("npx", ["eslint", "--fix", filePath], {
  stdio: "ignore",
  shell: true
});
