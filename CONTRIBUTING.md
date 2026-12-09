# Contributing

Thanks for wanting to help. Issues and pull requests are welcome in English, Chinese or Japanese.
Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

For anything bigger than a fix, open an issue first and say what you have in mind. The editor is
deliberately small — no server, no database, the file written back exactly as it was read — and
it is easier to agree on the shape of a change before the code exists.

A security problem goes through [SECURITY.md](SECURITY.md), not an issue.

## Setting up

Node 22 or newer, and a Chrome for the browser tests.

```bash
npm install
npm run dev     # build, then serve the editor at http://localhost:4173
```

`npm run dev` creates `dev.config.json` at the repository root on first run (gitignored). It is
copied into `dist/` after every build, so it survives rebuilds. Given a path, it edits that site's
checkout on disk instead of GitHub — see [Editing on your own machine](docs/local-editing.md).
Setting `localStorage['simple-git-cms-api']` on localhost sends the GitHub API through a local
proxy instead; that is what the browser tests use, and it takes precedence over the files.

To try a build in a site of your own: `npm run build`, then
`node scripts/install.mjs ../my-site/public/editor`.

### Where things are

| Directory | What's in it |
|---|---|
| `src/` | The editor. `github.js` (reading and writing GitHub, usable on its own from Node), `article.js` (the file format), `fields.js` (what a collection's own fields read and write), `images.js` (compression and cropping), `i18n/` (interface languages), and the interface split across `store.js`, `dom.js`, `lang.js`, `auth.js`, `list.js`, `editor.js`, `doc.js`, `field-form.js`, `preview-ui.js` and `history.js`; `schema.js` says what a document may contain and how it is written back as Markdown, `html-scan.js` whether its HTML closes what it opens — `app.js` reads the config and starts them up |
| `public/` | The page, its styles, `config.example.json` and `config.schema.json` |
| `auth/` | The "Sign in with GitHub" relay — one dependency-free file ([details](auth/README.md)) |
| `integrations/` | What a site imports: the rehype plugins in `astro/`, `languages.js`, `preview-client.js` |
| `docs/` | The documentation the README links to, in English, Chinese and Japanese |
| `scripts/` | Building, `npm run dev` and its local API, `npx simple-git-cms install`, the license notices |
| `test/` | `npm test` — saving, conflicts and retries against a fake GitHub API, plus translation coverage. No network. `npm run test:e2e` drives the built editor in a real browser ([details](test/e2e/README.md)) |
| `www/` | The project's own site, [simple-git-cms.azq1994.com](https://simple-git-cms.azq1994.com) ([details](www/README.md)) |

### Translations

Each language is one flat file of strings in `src/i18n/` — `en.js`, `zh.js`, `ja.js`. To add one,
copy `en.js`, translate the values, and add it to `locales` in `src/i18n/index.js`. The tests fail
on any key that is missing, extra, empty, or whose `{placeholders}` don't match English, so a new
language can't ship half-done.

## Before you open a pull request

```bash
npm run lint
npm test
npm run build && npm run test:e2e
```

CI runs the same, on the oldest and the newest Node it supports.

- **A file has to come back as it went in.** If your change touches reading or writing Markdown,
  add a case to `test/markdown.test.mjs` that opens a file and saves it again. Anything the editor
  shows a person belongs in `test/e2e/editor.test.mjs` as well.
- **A dependency** — added, removed or upgraded — means running `npm run licenses` and committing
  the regenerated `THIRD-PARTY-NOTICES.md`. CI checks it.
- **Interface text** goes in all three files in `src/i18n/`. The tests fail on a key that is
  missing from any of them.
- **The README and `docs/`** come in three languages; change all three, or say in the pull request
  which ones you could not, and they will be filled in. The README stays short: how to get
  started, and links. Anything more goes in a page of `docs/`. The Content-Security-Policy in
  `docs/security*.md` must stay identical — a test checks that too.
- **The changelog**: add a line under `## Unreleased` in `CHANGELOG.md`, written for someone using
  the editor rather than for someone reading the code.

Comments in the code explain why something is the way it is, in sentences. Match what is around
the part you change.

**Written with an AI tool?** That is fine — much of this repository is. But you are the author:
read every line before you open the pull request, and be ready to say why each change is there.

## Versions

Versions follow [semantic versioning](https://semver.org). What a site depends on, and so what
only changes in a new major version, is:

- `config.json`: a setting renamed, removed or read differently;
- the article files: frontmatter, file names (such as `<id>.<lang>.md`), and Markdown the editor
  writes back;
- the modules in `exports` in `package.json` (`simple-git-cms/rehype-toc`, `languages`,
  `preview-client` and the rest), and what an input of your own (`"type": "plugin"`) is given and
  hands back;
- `npx simple-git-cms install` and the files it copies.

Anything else — a new setting, something new in the editor, a fix — is a minor or a patch
release. A change that breaks one of these is marked **Breaking** in the changelog, with what to
change.

## Releasing

For the maintainer.

1. In a pull request: `npm version <version> --no-git-tag-version`, and in `CHANGELOG.md` turn
   `## Unreleased` into `## <version> — <date>`, with a sentence or two first on what the release
   is about. Merge it.
2. Tag the merge on `main` and push the tag:
   `git tag v<version> && git push origin v<version>`.
3. [publish.yml](.github/workflows/publish.yml) checks the tag against `package.json`, runs the
   tests, and waits for approval in the `npm` environment. Once approved it publishes to npm and
   makes the GitHub release, its notes taken from that version's section of the changelog.

## License

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
