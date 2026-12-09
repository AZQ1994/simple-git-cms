// The GitHub release's notes, taken from the changelog.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { releaseNotes } from '../scripts/release-notes.mjs';

const changelog = `# Changelog

Intro.

## Unreleased

- Not yet.

## 1.1.0 — 2026-12-11

What it is about.

- **A thing.** See [the README](README.md#a-thing), [auth](auth/README.md) and [npm](https://www.npmjs.com/).

## 1.0.0 — 2026-10-27

- Older.
`;

test("a release's notes are its section of the changelog, without the heading", () => {
  const notes = releaseNotes(changelog, 'v1.1.0');
  assert.ok(notes.startsWith('What it is about.\n\n- **A thing.**'));
  assert.ok(!notes.includes('Older') && !notes.includes('Not yet') && !notes.includes('## '));
});

test('links to files in the repository point at them as they were at the tag', () => {
  const notes = releaseNotes(changelog, 'v1.1.0');
  assert.ok(notes.includes('[the README](https://github.com/AZQ1994/simple-git-cms/blob/v1.1.0/README.md#a-thing)'));
  assert.ok(notes.includes('[auth](https://github.com/AZQ1994/simple-git-cms/blob/v1.1.0/auth/README.md)'));
  assert.ok(notes.includes('[npm](https://www.npmjs.com/)'), 'a web address is left as it is');
});

test('the last section runs to the end of the file, and a version with no section is an error', () => {
  assert.equal(releaseNotes(changelog, 'v1.0.0'), '- Older.\n');
  assert.throws(() => releaseNotes(changelog, 'v9.9.9'), /no section for 9\.9\.9/);
});

test('the latest release in the changelog has notes', () => {
  const real = fs.readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  const [, version] = /^## (\d+\.\d+\.\d+)/m.exec(real);
  assert.ok(releaseNotes(real, `v${version}`).trim());
});
