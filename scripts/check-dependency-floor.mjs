#!/usr/bin/env node
// Regression guard for BT-2027-008: fail if the installed Next.js is older than
// the patched 15.5.31 (15.5.29 still carries the Dec 2026 high advisories),
// or if React is still on 18 (react-three-fiber 9 / drei 10 need React 19).
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function parse(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v);
  if (!m) throw new Error(`Unparseable version: ${v}`);
  return m.slice(1).map(Number);
}

function gte(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

const checks = [
  { name: "next", min: "15.5.31" },
  { name: "react", min: "19.2.0" },
  { name: "react-dom", min: "19.2.0" },
  { name: "@react-three/fiber", min: "9.0.0" },
  { name: "@react-three/drei", min: "10.0.0" },
];

let failed = false;
for (const { name, min } of checks) {
  const version = require(`${name}/package.json`).version;
  const ok = gte(parse(version), parse(min));
  console.log(`${ok ? "OK  " : "FAIL"} ${name}@${version} (min ${min})`);
  if (!ok) failed = true;
}

if (failed) {
  console.error("Dependency security floor not met.");
  process.exit(1);
}
