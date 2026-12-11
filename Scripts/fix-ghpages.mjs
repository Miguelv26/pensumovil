import fs from "node:fs";
import path from "node:path";

const repo = "pensumovil";
const outDir = path.resolve("out");
const rootNext = path.join(outDir, "_next");
const targetDir = path.join(outDir, repo);
const targetNext = path.join(targetDir, "_next");

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

if (!fs.existsSync(rootNext)) {
  console.error("ERROR: No existe out/_next. ¿Corriste `npm run build`?");
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });

// Copiar _next a /pensumovil/_next
copyDir(rootNext, targetNext);

// Asegurar .nojekyll (para que GH Pages no rompa _next)
fs.writeFileSync(path.join(outDir, ".nojekyll"), "");

console.log(`OK: Copiado out/_next -> out/${repo}/_next y creado .nojekyll`);
