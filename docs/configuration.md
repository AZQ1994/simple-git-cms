# config.json

**English** · [简体中文](configuration.zh-CN.md) · [日本語](configuration.ja.md)

Put it next to the editor's `index.html`, modelled on `config.example.json`.

| Field | Meaning |
|---|---|
| `title` / `siteName` / `logo` | What the interface calls itself |
| `lang` | Starting interface language: `en`, `zh` or `ja`. Omit it to follow the browser. Whatever the person picks from the menu wins. |
| `repo` / `branch` | Where the content lives |
| `siteUrl` | Your site's address, used for "View on site" — and to load images when the editor is not on the same domain |
| `timeZone` | Used for dates shown, for image folders, and for new article IDs |
| `auth.base` | The URL of the sign-in relay |
| `languages` | The languages articles are written in, when more than one, e.g. `["ja", "zh"]`; the first is the default. See [Articles in more than one language](languages.md) |
| `collections` | The kinds of article the site has, as a list (at least one). With more than one, the sidebar has a menu to switch between them. Each entry: |
| `collections[].dir` | The article directory inside the repository; one `<id>.md` per article (required) |
| `collections[].name` | What the address bar calls it (`?c=news`): letters, digits, `-` and `_`. Defaults to the last part of `dir`; no two may be the same |
| `collections[].label` | What the interface calls it, e.g. `News` |
| `collections[].url` | The article's URL on the site; `{id}` is substituted. With `languages`, the first language's |
| `collections[].urls` | With `languages`: the URL in each of the others, e.g. `{ "zh": "/zh/news/{id}/" }`. A language not listed has no "View on site" |
| `collections[].imageField` | The frontmatter field the cover image goes in, e.g. `image`. Left out, there is no cover image control |
| `collections[].preview` | This collection's preview page on your site ([The preview page](preview.md)). Leave it out and there is no Preview button |
| `collections[].fields` | Frontmatter fields of this collection's own, each with an input in the form; see [Fields of your own](fields.md) |
| `collections[].languages` | This collection's own languages, instead of `languages`. `["ja"]` keeps it to one |
| `media.dir` / `media.url` | Where images live in the repository / their path prefix on the site. New images go in a `<date>/` subdirectory. |
| `media.maxWidth` / `media.quality` | Maximum width and webp quality when compressing on upload |
| `media.maxFileMB` | The largest attachment that may be uploaded, in MB (20 by default; see below) |
| `blocks` | Blocks this site defines for itself; see [Blocks of your own](blocks.md) |
| `deploy.skipCiForDrafts` | Add `[skip ci]` when saving drafts (default true) |
| `toc` | Your site runs rehype-toc, a table of contents for long articles: the same options it is given (`{}` for its defaults), so the preview shows it too. See [integrations/astro](../integrations/astro/README.md#table-of-contents) |
| `actions` | Buttons in the sidebar, each starting a workflow that has a `workflow_dispatch` trigger, then following the run; see [Action buttons](#action-buttons). The GitHub App needs **Actions: Read and write** for them ([auth/README.md](../auth/README.md)) |

```json
"collections": [
  { "name": "news", "label": "News", "dir": "src/content/news", "url": "/news/{id}/", "imageField": "image", "preview": "/news/preview/" },
  { "name": "notices", "label": "Notices", "dir": "src/content/notices", "url": "/notices/{id}/" }
]
```

Everything else — the repository, images, blocks, deployment, action buttons — is shared by all
of them. Each article's id is only unique within its collection, so the address bar carries both
(`?c=notices&id=202610120800`).

**How large `media.maxFileMB` should be.** The file never passes through the sign-in relay — the
browser sends it straight to GitHub — so what limits it is where the site is published and what
GitHub will keep. Cloudflare Pages and Cloudflare Workers static assets allow a single file of at
most 25 MiB on every plan, which is what the default of 20 leaves a margin under. GitHub refuses a
file over 100MB outright and warns above 50MB, and the upload is base64, which makes the request
itself a third larger again. Worth knowing too: every version of an attachment stays in the
repository's history for good, so a brochure that is replaced each year is better kept in object
storage with a link to it in the article. A few MB, once, is what this is for.

`config.schema.json` is installed next to it, so an editor that understands JSON Schema completes
the fields and marks a typo as you write. The editor checks the file at startup as well, and names
every problem at once — including settings it doesn't recognise, which used to be ignored in
silence.

## Action buttons

Each entry in `actions` is a button in the sidebar. A click asks for confirmation (and says so if
the open article has unsaved changes, which the workflow won't see), starts the workflow through
the GitHub API, and the line under the button follows the run until it succeeds or fails.

```json
"actions": [
  { "label": "Publish to the live site", "workflow": "release.yml", "url": "https://example.com" },
  { "label": "Rebuild the test site", "workflow": "site.yml", "inputs": { "clean": "true" } }
]
```

| Field | Meaning |
|---|---|
| `label` | The button's text (required) |
| `workflow` | The workflow's file name or id; it needs a `workflow_dispatch` trigger (required) |
| `ref` | The branch it runs on (default `branch`) |
| `inputs` | Inputs passed to the workflow, always these values |
| `confirm` | What the confirmation asks (by default it names the button, the workflow and the branch) |
| `url` | Linked once the run succeeds, e.g. the site it published |

Anyone who can sign in can press them — the same people who can edit. To limit who may publish,
give the workflow's job an environment with required reviewers on GitHub.

## Upgrading from 0.x

1.0 replaces `collection` with the list `collections`, and moves
`preview.url` into each entry as `preview`. The editor names both if it finds the old ones, and so
does `npx simple-git-cms install` when it installs next to an old config.json. What
was

```json
"collection": { "label": "news", "dir": "src/content/news", "url": "/news/{id}/" },
"preview": { "url": "/news/preview/" }
```

is now

```json
"collections": [{ "label": "news", "dir": "src/content/news", "url": "/news/{id}/", "preview": "/news/preview/" }]
```

Links to articles from before (`?id=…`) still open in the first collection.
