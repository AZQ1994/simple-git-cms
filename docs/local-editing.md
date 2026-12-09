# Editing on your own machine

**English** · [简体中文](local-editing.zh-CN.md) · [日本語](local-editing.ja.md)

From a clone of this repository, `npm run dev` builds the editor and serves it at
http://localhost:4173. Given the path of a site's checkout, it edits that site:

```bash
npm install
npm run dev ../my-site
```

`npm run dev` creates `dev.config.json` at the repository root on first run (gitignored). It is
copied into `dist/` after every build, so it survives rebuilds.

**It edits the files on this machine, not GitHub.** `npm run dev ../my-site` puts that checkout
behind the editor: there is nothing to sign in to, the list is read from each collection's `dir` on disk,
and saving writes the article and its images and commits them there — one commit, the same message
the editor would have used, and only the paths it touched, so anything else you had staged stays
staged. Pushing is yours to do, which is the point: the editor writes the files, git still decides
what goes out. With no path given it edits the repository the editor itself is in, which is what
an install inside a site looks like.

A repository in the middle of a merge or a rebase is written to but not committed, and the editor
says so. If a file changed on disk while it was open here — you edited it in your own editor — the
save stops and offers you both versions, exactly as it does when someone else changes it on GitHub.
