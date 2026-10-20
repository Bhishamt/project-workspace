#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

console.log("🔍 Starting Project Workspace pre-flight validation...\n");

let passed = true;

async function check(title, fn) {
  try {
    await fn();
    console.log(`  ✓ ${title}`);
  } catch (err) {
    passed = false;
    console.error(`  ✗ ${title}: ${err.message}`);
  }
}

// 1. Validate package.json
await check("package.json exists and has valid scripts", () => {
  const pkgPath = path.join(rootDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
  const requiredScripts = ["start", "start:server", "test", "validate"];

  for (const script of requiredScripts) {
    if (!pkg.scripts?.[script]) {
      throw new Error(`Missing required script in package.json: '${script}'`);
    }
  }
});

// 2. Validate source modules
const requiredSrcFiles = [
  "app.js",
  "config.js",
  "event-bus.js",
  "health.js",
  "index.js",
  "logger.js",
  "router.js",
  "server.js",
  "store.js"
];

for (const file of requiredSrcFiles) {
  await check(`src/${file} exists`, () => {
    const fullPath = path.join(rootDir, "src", file);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`File does not exist: src/${file}`);
    }
  });
}

// 3. Test dynamic import of modules
for (const file of ["app.js", "config.js", "event-bus.js", "health.js", "logger.js", "router.js", "server.js", "store.js"]) {
  const modulePath = path.join(rootDir, "src", file);
  await check(`Dynamic import src/${file}`, async () => {
    await import(`file://${modulePath.replace(/\\/g, "/")}`);
  });
}

// 4. Validate documentation
await check("README.md and ARCHITECTURE.md exist", () => {
  const readme = path.join(rootDir, "README.md");
  const arch = path.join(rootDir, "docs", "ARCHITECTURE.md");
  if (!fs.existsSync(readme)) throw new Error("README.md missing");
  if (!fs.existsSync(arch)) throw new Error("docs/ARCHITECTURE.md missing");
});

console.log("");
if (passed) {
  console.log("✅ All pre-flight checks passed successfully!\n");
  process.exit(0);
} else {
  console.error("❌ Pre-flight validation failed.\n");
  process.exit(1);
}
