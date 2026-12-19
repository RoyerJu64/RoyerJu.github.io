#!/usr/bin/env node
// Rebuild api/context.js (the chatbot's knowledge bundle) from the files in /context.
//   node scripts/build-context.mjs
// Each context/<Name>.txt becomes the key <name> (lowercased). Profile comes first.
// Everything bundled here is sent to the LLM provider and can be quoted by the bot:
// only put in /context what is already public on the site.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CONTEXT_DIR = join(ROOT, 'context');
const OUT = join(ROOT, 'api/context.js');

// Bundle order (the profile is always loaded; reports are injected on demand by api/chat.js).
const ORDER = ['profile', 'report_dg_inria', 'report_gpu_particles', 'report_tiny_diffusion', 'report_rl_sailing', 'report_kym', 'slides_kym'];

const files = readdirSync(CONTEXT_DIR).filter((f) => f.endsWith('.txt'));
const entries = files.map((f) => {
  return [f.replace(/\.txt$/, '').toLowerCase(), readFileSync(join(CONTEXT_DIR, f), 'utf8')];
});
const rank = (k) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length);
entries.sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));

// ASCII-only JSON (non-ASCII as \uXXXX), matching the historical bundle format.
const asciiJson = (s) => JSON.stringify(s).replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

const body = entries.map(([k, v]) => `${JSON.stringify(k)}: ${asciiJson(v)}`).join(',\n');
writeFileSync(
  OUT,
  `// Auto-generated context bundle for the chatbot.\n// Regenerate if you edit the files in /context.\nexport const CONTEXT = {\n${body}\n};\n`,
);
console.log(`api/context.js: ${entries.map(([k, v]) => `${k} (${v.length})`).join(', ')}`);
