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

[Developing](README.md#developing) in the README says what `npm run dev` edits and how.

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
- **The README** comes in three languages; change all three, or say in the pull request which ones
  you could not, and they will be filled in. The Content-Security-Policy in them must stay
  identical — a test checks that too.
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
