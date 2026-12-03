/**
 * Build file statis untuk Vercel (outputDirectory: dist).
 * Menyalin hanya file yang disajikan publik; mengecualikan source server, API, dan backup.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');

function copyFile(rel) {
  const src = path.join(root, rel);
  const dst = path.join(out, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

function copyDir(rel) {
  fs.cpSync(path.join(root, rel), path.join(out, rel), { recursive: true });
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

copyFile('index.html');
copyDir('pages');
copyDir('assets');

// Data publik (tanpa folder backups)
const dataDir = path.join(root, 'data');
for (const name of fs.readdirSync(dataDir)) {
  if (name === 'backups') continue;
  const full = path.join(dataDir, name);
  if (fs.statSync(full).isFile()) copyFile(path.join('data', name));
}

function count(dir) {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    n += e.isDirectory() ? count(path.join(dir, e.name)) : 1;
  }
  return n;
}
console.log(`dist siap: ${count(out)} file -> ${out}`);
