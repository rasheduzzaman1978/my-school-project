// tools/build-partials.js
// সব HTML পেজে data-include এর জায়গায় partial-এর HTML সরাসরি বসায়।
// ব্যবহার:  node tools/build-partials.js          (আপডেট করে)
//           node tools/build-partials.js --check  (শুধু যাচাই, কিছু লেখে না)
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'partials', 'tools']);
const CHECK_ONLY = process.argv.includes('--check');

// প্রথমবার: <div data-include="..."></div>
const PLACEHOLDER = /([ \t]*)<div\s+data-include="([^"]+)"\s*>\s*<\/div>/g;
// পরের বার: আগে বসানো মার্কারসহ অংশ
const BLOCK = /([ \t]*)<!-- include: (\S+) -->[\s\S]*?<!-- \/include: \2 -->/g;

const cache = new Map();

function readPartial(ref) {
  // "../school-site/..." বা "./school-site/..." হলেও মূল ফোল্ডার থেকে খোঁজা হয়
  const rel = ref.replace(/^(\.\.?\/)+/, '');
  if (!cache.has(rel)) {
    const file = path.join(ROOT, rel);
    cache.set(rel, fs.existsSync(file)
      ? fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').trim()
      : null);
  }
  return cache.get(rel);
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, out);
    } else if (entry.name.toLowerCase().endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

let changed = 0;
let missing = 0;

for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';   // Windows/Linux লাইন-এন্ডিং বজায় রাখা

  const replacer = (match, indent, ref) => {
    const html = readPartial(ref);
    if (html === null) {
      console.warn(`  ⚠ partial পাওয়া যায়নি: ${ref}  (${path.relative(ROOT, file)})`);
      missing++;
      return match; // না পেলে আগের মতোই রেখে দেয়
    }
    return `${indent}<!-- include: ${ref} -->${eol}` +
           html.replace(/\r?\n/g, eol) +
           `${eol}${indent}<!-- /include: ${ref} -->`;
  };

  const out = src.replace(BLOCK, replacer).replace(PLACEHOLDER, replacer);

  if (out !== src) {
    changed++;
    console.log((CHECK_ONLY ? '✗ পুরোনো: ' : '✓ আপডেট: ') + path.relative(ROOT, file));
    if (!CHECK_ONLY) fs.writeFileSync(file, out, 'utf8');
  }
}

console.log(CHECK_ONLY
  ? (changed ? `\n${changed}টি পেজ পুরোনো। node tools/build-partials.js চালান।` : '\nসব পেজ হালনাগাদ আছে।')
  : `\nমোট ${changed}টি পেজ আপডেট হয়েছে।`);

if (missing || (CHECK_ONLY && changed)) process.exit(1);