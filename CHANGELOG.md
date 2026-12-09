# Changelog

Dates are the release date. Each entry is what changed for someone using the editor; the commits
behind it are in the repository history.

Versions follow semantic versioning: a site only has to change something for a new major version,
and [Versions](CONTRIBUTING.md#versions) says what that covers.

## 1.1.0 — 2026-12-10

Articles in more than one language, fields and inputs of your own, and a table of contents for long
articles. Saving now leaves the parts of a file nobody touched as they were. Nothing in config.json
has to change to upgrade.

- **Fields of your own** (`collections[].fields` in config.json). A collection can add frontmatter
  fields — text, a number, a choice from a list, a checkbox or a date — and the article form gets an
  input for each, under the date and tags. They are written as the type they are; an empty one is
  left out. Before publishing, `required` ones have to be filled in and a number has to be within
  its `min` and `max`, though a draft can be saved either way; `list` ones show in the sidebar and
  are found by the search. A field nobody changed is never rewritten, so a value the input can't
  show stays in the file as it was, and the form says what it is. See
  [Fields of your own](docs/fields.md).
- **An input of your own** (`"type": "plugin"`). When none of the types fits, a field's input can be
  a script on the site: it draws into the form, reads the other fields as they stand, hears when
  they change, and hands back a value — a list, a group — that is saved into the frontmatter as it
  is. A value it hands back while it mounts doesn't make the article unsaved. It runs as the
  person signed in, so it should be the site's own, reviewed code. See
  [An input of your own](docs/fields.md#an-input-of-your-own).
- **Deployment progress for sites built by a host's GitHub App.** After a save, the editor now also
  follows the check run that Cloudflare Pages, Vercel or Netlify posts on the commit, when no GitHub
  Actions workflow builds the site. Before, the indicator spun until it gave up. The GitHub App
  needs **Checks: Read-only** for this ([auth/README.md](auth/README.md)).
- **A table of contents for long articles.** A new rehype plugin, `simple-git-cms/rehype-toc`,
  gives every `##` and `###` heading an id to link to, and puts a list of them at the top of any
  article with three or more. `toc: false` in an article's frontmatter leaves it out. With the
  same options as `toc` in config.json, the editor's preview and history show it too, and the
  article form gets a Table of contents checkbox that writes that `toc: false`. See
  [integrations/astro](integrations/astro/README.md#table-of-contents).
- **`languages` in config.json**, for articles in more than one language. Each language of an
  article is a file of its own next to the others — `<id>.md` for the first language,
  `<id>.<lang>.md` for the rest — so a site in one language adds a second without moving a file.
  A collection can have its own `languages`.
- **`simple-git-cms/languages`** for the site: keep file names whole as ids, list one language's
  articles, and find every language of one article for a language switcher and hreflang.
- **In the editor an article is one row**, whichever languages it has, tagged with each — faded
  where a translation is missing. Above the title, a click opens another language, or starts a
  translation with the date and cover already filled in. `npm run dev` accepts ids with a language
  suffix.
- **A translation knows when it is out of date.** One started in the editor keeps what it was
  translated from (`translatedFrom` in its frontmatter: the source's git hash, and a hash of its
  words). When the source's words change its tag turns red — publishing it or a new date doesn't
  count — and opening it shows which lines of the source changed since, read back from git, with a
  button to mark it up to date.
- **A new article can be in any of the languages.** Its languages are above the title, the first
  one picked; choosing another before saving makes it `<id>.<lang>.md` on its own, with no
  first-language file and no `translatedFrom`. Before, a new article could only be started in the
  first language.
- **A new article never takes an id another language already has.** The id used to be checked
  against `<id>.md` only, so an article that existed only as `<id>.zh.md` could have a new article
  saved over its missing first language as if it were its translation.
- **An article's words are drawn in a font for its own language.** The interface picks its font
  from the interface language, so a Japanese article opened in a Chinese interface (or the other way
  round) was drawn in the other language's font, with some characters in the wrong form. The title,
  body, description, tags and text fields, and the title in the list, now carry the article's
  language and take a font for it; labels and buttons stay in the interface's.
- **"View on site" for every language** (`collections[].urls`). With `languages`, `url` is the first
  language's address and `urls` gives the others', e.g. `{ "zh": "/zh/news/{id}/" }`; the button
  used to be shown for the first language only. A language with no address still has none.
- **The foot of the sidebar no longer runs off a phone's screen.** With a long "Sign out" (ログアウト
  in Japanese) and the phone's own wider language menu, the row was wider than the sidebar; it now
  goes onto a second line when it doesn't fit.
- **Saving no longer rewrites the parts of a file nobody touched.** The editor writes Markdown its own
  way, so opening a file and saving it used to change blocks that were never edited: a shortcode a
  site expands itself, such as `[gallery ids="1,2"]`, came back as `\[gallery ids="1,2"\]`, an
  `&amp;` became `&`, `*` lists became `-` lists. Now each block that comes out the same on the page
  as it did in the file is saved exactly as the file had it, and only what was edited, added or
  moved is written the editor's way. Tables are still tidied up so their columns line up, as
  before.
- **The documentation is in [`docs/`](docs/)**, in English, Chinese and Japanese.
  The README is now how to get started and where to read more; config.json, fields, blocks,
  languages, the preview page and the Content-Security-Policy each have a page of their own.

## 1.0.0 — 2026-10-27

More than one kind of article: news, notices, events, each in its own directory, in one editor.
This changes config.json; see [Upgrading from 0.x](docs/configuration.md#upgrading-from-0x).

- **`collections` in config.json.** A list of the site's kinds of article, each with its own `dir`,
  `url`, `label`, `imageField` and `preview` page, and a `name` for the address bar (by default the
  last part of `dir`). With more than one, the sidebar's label becomes a menu that switches between
  them: the list, the cover field, the Preview button and View on site all follow the one picked.
  Switching away from unsaved changes asks first. The repository, images, blocks, saving,
  publishing, deployment and action buttons are the same for all of them.
- **The address bar says which collection** as well as which article (`?c=notices&id=…`), since an
  id is only unique within its own directory. A reload or a link comes back to both; a link from
  before 1.0 (`?id=…`) opens in the first collection, and one naming a collection there no longer
  is opens the first one.
- **Breaking: `collection` is now `collections`, and `preview.url` is each entry's `preview`.** An
  old config.json is not silently half-used: the editor says what each of the two became and how
  to write it, and so does `npx simple-git-cms install` when the config.json it leaves in place is
  an old one.
- **`npm run dev`** serves every collection's directory, and only those.
- **The automatic summary follows the body.** A summary the editor generated used to be taken for
  one written by hand the next time the article was opened, and stayed as it was however the body
  changed. Now it shows as automatic and is taken from the body again on every save; one written
  by hand is kept. Summaries generated by earlier versions are recognised too.
- **Cleaner automatic summaries.** HTML tags and components (`<aside>`, `<YouTube />`), code
  blocks and tables are left out, the text inside a tag is kept, `snake_case` keeps its
  underscore, and an English word is not cut in half at the end.
- **Alt text for images.** The caption form has a second field for alt text. Left empty, the
  caption is used, instead of the empty alt that told screen readers to skip the image.
  `rehype-figures` does the same on the site for captioned images that have no alt text, which
  covers articles saved before this.

## 0.9.0 — 2026-10-24

Article history: every earlier version of an article, to look through and to bring back.

- **History.** A History button next to Preview lists every commit that changed the open article,
  newest first, with when, who and the commit message. Clicking one shows the article as that
  commit left it — title, date, tags, cover and body, drawn the way the site would draw it — and
  Preview on the site shows it in the site's own layout. Looking changes nothing in the editor
  and writes nothing. The version is drawn in a sandbox where nothing in it can run.
  Works against GitHub (no new permission: Contents: Read already covers it) and on the local dev
  server (`git log` / `git show`).
- **Restore a version.** In the history, Restore this version puts it in the editor as unsaved
  changes; saving is the usual save, and its commit message says which version it came from
  (`Update article: … (restored from <when>, <sha>)`). Whether the article is published stays as it
  is now, and a save someone else made meanwhile is still a conflict. Restoring the latest version
  with unsaved changes on top is going back to what is saved. With unsaved changes in the editor,
  it first says they will be replaced and by which version; afterwards the notice offers Undo for
  ten seconds, and until then the browser's copy of the unsaved work is still the work that was
  replaced, so a reload in that time offers it back.

## 0.8.0 — 2026-10-24

Buttons that start GitHub Actions workflows, so a site can keep the editor on its test copy only;
and a sidebar that can be made wider.

- **`actions` in config.json.** Each entry is a sidebar button: a `label`, a `workflow` with a
  `workflow_dispatch` trigger, and optionally the `ref` to run on (the content branch by default),
  fixed `inputs`, the `confirm` text, and a `url` to link once it succeeds. A click confirms —
  warning about unsaved changes in the open article — starts the workflow, and the line under the
  button follows the run to the end. The typical use: the editor lives on a test site built from
  `main`, and a button publishes `main` to the live site, which is built without the editor. The
  GitHub App needs **Actions: Read and write** for them; without `actions`, nothing changes and
  Read-only is still enough. See [Action buttons](docs/configuration.md#action-buttons).
- **Resizable sidebar.** Drag the sidebar's right edge to make the article list wider or narrower
  (or focus it and use the arrow keys); the width is kept in the browser, and a double-click puts
  it back. Phones keep the drawer as it was.

## 0.7.0 — 2026-10-23

The sign-in relay can live under a site's own path.

- **`PUBLIC_URL` for the relay.** Set it to where the browser reaches the relay — e.g.
  `https://example.com/cms-auth` — and the relay answers under that path, sends sign-in back to
  `…/cms-auth/callback`, and keeps its cookies to that path. So the relay can run on the site's own
  server without a domain of its own, and a reverse proxy that hands it plain `http` no longer
  puts the wrong address in the callback. Without it, nothing changes. See
  [auth/README.md](auth/README.md).

## 0.6.0 — 2026-10-23

The editor is on npm.

- **On npm.** `npm install --save-dev simple-git-cms`, then `npx simple-git-cms install
  public/editor`: the editor comes already built, and upgrading is `npm update` and installing
  again. The preview client and the rehype plugin are imported from the package
  (`simple-git-cms/preview-client`, `simple-git-cms/rehype-figures`) instead of copied in. After
  this first one, releases are published from GitHub Actions, with a provenance statement linking
  each to the commit it was built from.

## 0.5.0 — 2026-10-23

Articles imported from another system now come back exactly as they went in, and the preview is
sent the cover image and the rest of the frontmatter.

- **Lists keep their spacing.** A list with a blank line between its items — the way turndown and
  so most imported articles write them — was saved as a tight one, which the site draws closer
  together. It stays loose now, and keeps the spaces after its markers (`-   `), so it goes back
  byte for byte. A rule keeps its spelling too (`* * *`).
- **Extra blank lines are no longer an empty paragraph.** Three blank lines in a row were read as a
  blank line of their own and saved as `&nbsp;`, adding space to the page that was never there.
  They are one blank line now, which is all the site ever made of them.
- **The preview is sent the cover image and the rest of the frontmatter**: `article.image`, as an
  address the page can load even before it is uploaded, and `article.fields`. A preview page
  written for 0.4.0 ignores them and works as before.

## 0.4.0 — 2026-10-23

The release that made the editor usable for a real article rather than a plain one: tables,
attachments, cover images, site-defined blocks, and a firm answer to what happens to HTML the
editor doesn't understand. Everything an article file contains now survives a round trip
byte for byte.

### Writing

- **Tables**, created in the editor and written to the file as clean GFM — padded to the column
  width, CJK counted as two cells wide, no `&nbsp;` in empty cells. A table typed by hand is
  reformatted once and then left alone.
- **HTML tables**, for the cases GFM cannot hold: merged cells, and a switch between the two
  spellings. Only where `config.json` asks for it, so an ordinary table keeps an ordinary toolbar.
- **Attachments**: a PDF or any other file goes up as it is, under its own name, and is linked
  from the body. Same path as images, so saving, conflicts and draft recovery were unchanged.
- **Cover image**, uploaded, cropped, replaced or removed from the article's own panel — and it
  can reuse a picture already in the body instead of uploading a second copy.
- **Code blocks and inline code**, with the escaping rules stopping at the backtick.
- **Pasted markup** is treated as markup rather than as text.

### HTML in an article

- **Nothing unrecognised is dropped any more.** A `<div>`, a comment or a component the site
  expands itself becomes an editable source box and is written back exactly as it was found.
- **Blocks the site defines itself**: name a tag in `config.json` and the editor edits it as a
  small form — a card of fields, a table, or its own source. An element is claimed by its tag,
  the attributes it must carry, and optionally what one of them starts with, so one kind of
  `<iframe>` can be a video block without every iframe becoming one. Attributes the definition
  never mentioned are kept and editable, folded away.
- **The file's own spelling is kept**: `<iframe></iframe>` is not rewritten as `<iframe />`, and
  bare attributes such as `allowfullscreen` are not dropped.
- **A tag that is never closed is marked where it stands** — in the box or in the sentence — and
  saving says which tag and on which line before it goes out. One unclosed `<div>` wraps the rest
  of the page it lands on, and Markdown cannot see that on its own.
- **Elements written across a blank line** — a notice with two paragraphs in it — are read back as
  the one element they are.

### Around the editor

- **The list loads in two steps**: which files there are, then their text in batches, newest
  first, so it appears without waiting for the last article. The text is cached in the browser
  under git's own hash of it, so opening the editor again downloads only what changed.
- **Nothing in progress is lost**: unsaved work, images included, is kept as you type and offered
  back after a crash, a closed tab or a reload.
- **A reload comes back to the article that was open**, and its address can be shared.
- **Boxes can be left with the keyboard**: Enter steps in, Escape steps out, Backspace takes an
  empty one away, and dragging one moves that one thing and nothing else.
- Dark mode, a favicon, and tags are no longer required.

### Configuration, security, project

- **`config.json` is checked at startup** and says everything that is wrong with it at once,
  against a schema that editors can use for completion.
- **A Content-Security-Policy for the editor**, with CI keeping the policy in the README and the
  policy the tests run under from drifting apart.
- **Browser tests**: the built editor driven in a real Chrome against an in-memory GitHub, so the
  interface that gets clicked is the one that makes the commit.
- `app.js` split into modules by responsibility, ESLint added, and the cropper loaded on demand
  (first load 207KB → 194KB gzipped).
- **A site of its own** at simple-git-cms.azq1994.com, with a demo that runs the real editor
  against a service worker standing in for GitHub, and three site templates the preview can switch
  between.
- **Node 22 or newer** to build and test the editor; CI runs the oldest supported line and the
  newest (22 and 26). Node 20 reached its end of life in April 2026.

## 0.3.0 — 2026-10-21

Interface in English, Chinese and Japanese; the sign-in relay no longer tied to Cloudflare.

## 0.2.1 — 2026-10-21

While developing locally, images in the editor are loaded from the local site, as the preview does.

## 0.2.0 — 2026-10-21

Preview: the article being edited, in the site's own layout, at desktop or phone width, including
changes and images that have not been saved yet.

## 0.1.4 — 2026-10-21

`app.js` and `app.css` carry a content fingerprint in their address, so an upgrade is not served
from the browser's cache.

## 0.1.3 — 2026-10-21

Signing in through a GitHub App, with the token limited to the repositories the App is installed
on and refreshed automatically when it expires.

## 0.1.2 — 2026-10-21

Blank lines in the editor are saved as `&nbsp;` so the site shows them as blank lines; leading and
trailing blank lines are dropped.

## 0.1.1 — 2026-10-21

## 0.1.0 — 2026-10-21

First release: a content editor for static sites that uses a GitHub repository as its backend.
