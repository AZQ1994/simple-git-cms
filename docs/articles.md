# The article format

**English** · [简体中文](articles.zh-CN.md) · [日本語](articles.ja.md)

```markdown
---
title: "A title"
description: "Summary — optional; taken from the start of the body when absent"
date: 2026-10-21T03:00:00.000Z
tags: ["tag one", "tag two"]
draft: true            # only present on drafts
---

The body, in Markdown. ![](/uploads/20261021/abc.webp "An image caption")
```

Frontmatter fields the editor doesn't recognise are preserved untouched. A new article's filename —
its id — is the year, month, day, hour and minute it was created.

Anything else in the body that the editor has no node for — an `<iframe>`, a `<div>`, an HTML
comment, a component your site expands — is held as a block of raw HTML and written back exactly as
it was. It shows as a box with its source in it, which is also how to put something into an article
that the toolbar has no button for. Pasting markup into the body does the same: an embed pasted
from a video service arrives as the card or the box the file would have given it, rather than as
the text of a tag — or as nothing, which is what an editor does with a tag it has no node for. Everything inside such a box belongs to the box, which is what
makes it editable — so each one carries its own way in and out: the arrow keys reach it, Enter
steps in, Esc steps back out, and the × in its corner or Backspace in an empty one takes it away.

Markdown keeps those boxes apart — it ends a block of HTML at the first blank line and never looks
further — but the page they land on does not: `<div style="color: red">aaaaaa` with no closing tag
wraps everything after it, the rest of the site's page included. So the editor reads the body's HTML
as one run — across the boxes, across blank lines, and through the sentences, since a tag typed
into a line of text is HTML too. Whatever opened what nothing closes is marked where it stands:
the box, or those very characters in the sentence. Saving names the tag and the line before the
file goes in, whether you press Save or Update. It is a warning, not a refusal: it
is your markup, and you may be halfway through writing it.

A table in the body is a plain GFM table: a header row, one line of text per cell, no merged
cells. A hand-written one is laid out once on the first save — padded to the column widths, with
the colons following them — and left alone after that. The site needs nothing installed to show it,
since Astro and friends run remark-gfm already; it will want some CSS of its own.

A table that needs more than a pipe table can say is written as HTML, which Markdown passes
through untouched. Whether the editor treats those as tables or as source is your site's call: a
`{ "tag": "table", "edit": "table" }` block ([Blocks of your own](blocks.md)) adds an **advanced table** to the insert menu,
turns the HTML tables already in your articles into tables you can edit, and adds a button for
merging and splitting cells. Without it an HTML table is a box of source, like any other markup
the editor was not told about. Either way nothing is lost — and an HTML table with anything the
editor could not write back exactly, such as a class of its own, stays a box of source even with
the block defined.
