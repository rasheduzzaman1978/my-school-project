// tools/remove-build-info-tag.js
// সব HTML পেজ থেকে build-info.js-এর script লাইন (কমেন্টসহ) সরায়
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', '.github', 'node_modules']);

// পুরো লাইন: সাধারণ ট্যাগ এবং <!-- ... --> এর ভেতরের ট্যাগ দুটোই
const LINE = /^[ \t]*(?:<!--[ \t]*)?<script\b[^>]*build-info\.js[^>]*>\s*<\/script>(?:[ \t]*-->)?[ \t]*(?:\r?\n|$)/gim;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) walk(full, out);
    } else if (e.name.toLowerCase().endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

let total = 0;
for (const file of walk(ROOT)) {
  const src = fs.readFileSync(file, 'utf8');
  let count = 0;
  const out = src.replace(LINE, () => { count++; return ''; });
  if (count) {
    fs.writeFileSync(file, out, 'utf8');
    total += count;
    console.log(`✓ ${count}টি সরানো: ${path.relative(ROOT, file)}`);
  }
}

console.log(total ? `\nমোট ${total}টি লাইন সরানো হয়েছে।` : '\nকোনো লাইন পাওয়া যায়নি।');