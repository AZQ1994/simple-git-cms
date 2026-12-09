# Simple Git CMS

**English** · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

![The Simple Git CMS editor, showing an article with a captioned image](docs/screenshot.png)

**[Try it in your browser](https://simple-git-cms.azq1994.com/demo/)** — the real editor, with a service worker standing in for GitHub. Nothing to sign in to.

A content editor for static sites that uses a **GitHub repository as its backend**. Articles are
Markdown files in the repository; the editor is a plain static page that reads and writes them
through the GitHub API, straight from the editor's browser. **No server of your own, and no
database.**

It suits Astro, Hugo and friends: someone writes an article, drops in images and publishes; behind
the scenes that is one git commit, and your existing CI builds and deploys the site.

## What it does

- **WYSIWYG editing that leaves your files alone**: open an article and save it, and what nobody
  touched is written back exactly as it was — shortcodes, HTML, components your site expands
  itself included
- **Images and attachments**: paste or drop several at once, compressed to webp in the browser;
  crop, caption, place side by side. A PDF goes in as it is
- **Tables, code, a cover image**, and **blocks of your own** — a video, a notice box, an HTML
  table with merged cells — each with an editor of its own
- **Several kinds of article** (news, notices, events), each with **fields of your own** — a venue,
  a price, a status
- **Articles in more than one language**, with a warning when a translation falls behind its source
- **Drafts, publishing, history**: every version of an article to look at or restore; one commit
  per save, and a choice of versions when someone else changed it meanwhile
- **Preview** in your own site's layout, before anything is saved; nothing in progress is lost to
  a crash or a closed tab
- **Deployment progress** after publishing, and buttons that start workflows of your own
- **Sign-in with a GitHub App**, or a fine-grained token. Whoever can push can edit, and git
  records who changed what
- **Interface in English, 简体中文 and 日本語**, light or dark

## Getting started

### 1. Install the editor

In your site's repository:

```bash
npm install --save-dev simple-git-cms
npx simple-git-cms install public/editor   # a static directory, so the URL is /editor/
```

Installing only overwrites the editor's own files; `config.json` and `logo.png` in the target
directory are left alone. To upgrade, install a newer version and run the second line again.

### 2. Write `config.json`

Put it next to the editor's `index.html`. At its smallest:

```json
{
  "repo": "owner/site",
  "auth": { "base": "https://cms-auth.example.com" },
  "collections": [{ "label": "News", "dir": "src/content/news", "url": "/news/{id}/" }],
  "media": { "dir": "public/uploads", "url": "/uploads" }
}
```

[config.json](docs/configuration.md) has every setting; `config.example.json`, installed next to
it, has most of them filled in.

### 3. Deploy the sign-in relay

See [auth/README.md](auth/README.md). Cloudflare Workers is the documented route, but the relay is
a single standard-web-API file — Deno Deploy, Vercel, Netlify, Bun and plain Node all work.

### 4. Set up the site side

[integrations/astro](integrations/astro/README.md) shows captions, side-by-side images and a table
of contents on your site. For the Preview button, add [a preview page](docs/preview.md).

### 5. Add your editors

They need a GitHub account, collaborator access to the repository (Write), and the GitHub App
installed on it.

## Documentation

| | |
|---|---|
| [config.json](docs/configuration.md) | Every setting, action buttons, how large attachments may be, upgrading from 0.x |
| [The article format](docs/articles.md) | What a file looks like, and what the editor does with HTML and tables in it |
| [Fields of your own](docs/fields.md) | Frontmatter fields with inputs in the form, and inputs your site writes itself |
| [Blocks of your own](docs/blocks.md) | Turning the tags your articles already use into blocks with an editor |
| [Articles in more than one language](docs/languages.md) | One file per language, and translations that know when they are out of date |
| [The preview page](docs/preview.md) | Showing an unsaved article in your site's own layout |
| [Locking the editor down](docs/security.md) | The Content-Security-Policy to serve the editor with |
| [Editing on your own machine](docs/local-editing.md) | `npm run dev ../my-site`: the editor on a local checkout, no GitHub |
| [The sign-in relay](auth/README.md) | Deploying it, and the GitHub App |
| [Astro and rehype](integrations/astro/README.md) | Captions, side-by-side images, a table of contents, languages on the site |

## Known limits

- Editors need a GitHub account. Letting people in without one would mean adding your own sign-in
  service that commits as the GitHub App.
- Title, date, tags and summary are always there, whatever [fields](docs/fields.md) a collection
  adds, and a collection is one flat directory: articles in its subdirectories are not listed
- The preview converts Markdown in the browser, so Markdown plugins your site adds separately are
  not reflected in it
- Image addresses pointing somewhere else (pasted from another page) are refused on save — download
  the image and upload it again
- The GitHub token is kept in `localStorage`, which is the usual trade-off for an editor with no
  backend: anyone who can inject a script into the editor's origin can read it. Serve the editor
  from a domain you control, don't put untrusted scripts on it, and give it the policy in
  [Locking the editor down](docs/security.md).

## Contributing

Pull requests are welcome — [CONTRIBUTING.md](CONTRIBUTING.md) says how to build, test and what a
change needs. A security problem goes through [SECURITY.md](SECURITY.md) instead of an issue.

## License

[MIT](LICENSE). The relay in `auth/` derives from
[sveltia/sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) and carries its MIT notice
in [auth/LICENSE](auth/LICENSE); the bundled dependencies are listed in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
