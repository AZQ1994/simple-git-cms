#!/usr/bin/env node
// The notes for a GitHub release: that version's section of CHANGELOG.md, without its heading, and
// with its links to files in the repository pointing at them as they were at the release's tag —
// a release page has no "relative to the repository". Run by publish.yml:
//   node scripts/release-notes.mjs v1.1.0
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = 'https://github.com/AZQ1994/simple-git-cms';

/**
 * @param {string} changelog The whole of CHANGELOG.md.
 * @param {string} tag Such as `v1.1.0`.
 * @returns {string} The section's text, or throws if the changelog has no section for it.
 */
export function releaseNotes(changelog, tag) {
  const version = tag.replace(/^v/, '');
  const lines = changelog.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`## ${version} `) || l === `## ${version}`);
  if (start < 0) throw new Error(`CHANGELOG.md has no section for ${version}`);
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  const section = lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
  // [text](README.md#x) → [text](…/blob/<tag>/README.md#x); web addresses and #anchors stay as they are
  return `${section.replace(/\]\((?![a-z]+:|#)([^)\s]+)\)/g, `](${REPO}/blob/${tag}/$1)`)}\n`;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2];
  if (!tag) {
    console.error('Usage: node scripts/release-notes.mjs <tag, e.g. v1.1.0>');
    process.exit(1);
  }
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  process.stdout.write(releaseNotes(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8'), tag));
}
