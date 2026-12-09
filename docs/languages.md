# Articles in more than one language

**English** · [简体中文](languages.zh-CN.md) · [日本語](languages.ja.md)

With `"languages": ["ja", "zh"]` in config.json, each language of an article is a file of its own,
next to the others:

```
src/content/news/202608101200.md      ja, the first language: no suffix
src/content/news/202608101200.zh.md   zh: <id>.<lang>.md
src/content/news/202105061030.zh.md   an article that only exists in zh
```

The first language has no suffix, so a site that has been running in one language adds a second
without moving a file. An article doesn't need every language: one in only one of them is as
normal as one in all.

In the editor an article is one row in the list, whichever languages it has, with a tag for each:
faded for a language it doesn't have yet, amber for one that is a draft. Above the title are its
languages: a click opens another, and one it lacks starts a translation, with the date and the
cover image already filled in. Saving it makes `<id>.<lang>.md`. "View on site" goes to `url` for the
first language and to `urls` for the others (`"urls": { "zh": "/zh/news/{id}/" }`); a language
with neither has no link. A new article has the languages above its title too, the first one
picked: choose another before saving, and it is written in that language alone — `<id>.zh.md`, with
no first-language file and nothing marking it as a translation.

**A translation knows when it is out of date.** A translation started in the editor says in its
frontmatter what it was translated from:

```yaml
translatedFrom:
  lang: ja
  sha: 3f9c2e1d…       # the git hash of the ja file when the translation was started
  words: 0a1b2c3d4e5f6a  # a short hash of its title, summary, tags and body
```

When the source's words change, the translation's tag turns red, in the list and above the title.
A save that leaves the words alone — published, a new date, a new cover — doesn't count. Opening
the translation says so, and **What changed in it** shows the source's lines as they were and as
they are: since git keeps every version, the one it was translated from is read back by its hash.
Once the translation says the same, **Up to date** records the source as it is now with the next
save. No server, no database: only git's hashes.

On the site, `simple-git-cms/languages` has what a page needs — see
[integrations/astro/README.md](../integrations/astro/README.md#articles-in-more-than-one-language).
