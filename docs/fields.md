# Fields of your own

**English** · [简体中文](fields.zh-CN.md) · [日本語](fields.ja.md)

Every article has a title, a date, tags and a summary. A collection can add fields of its own — an
event's venue and start date, a course's fee — and the article form gets an input for each, under
the date and tags:

```json
{
  "name": "events", "label": "Events", "dir": "src/content/events", "url": "/events/{id}/",
  "fields": [
    { "name": "starts", "label": "Starts", "type": "date", "required": true },
    { "name": "venue", "label": "Venue", "required": true },
    { "name": "seats", "label": "Seats", "type": "number", "min": 0, "unit": "people" },
    { "name": "status", "label": "Status", "type": "select", "list": true, "default": "open",
      "options": [{ "value": "open", "label": "Open" }, { "value": "full", "label": "Full" }] },
    { "name": "online", "label": "Online", "type": "boolean" },
    { "name": "access", "label": "Getting there", "multiline": true }
  ]
}
```

| Setting | Meaning |
|---|---|
| `name` | The frontmatter key (required). Not `title`, `description`, `date`, `tags`, `draft`, the collection's `imageField`, or `toc` when config.json has `toc`, which the editor already writes |
| `label` | What the form calls it; `name` when left out |
| `type` | `text` (the default), `number`, `select`, `boolean` (a checkbox), `date`, or `plugin` (an input the site provides; [below](#an-input-of-your-own)) |
| `required` | Publishing needs it filled in. A draft can be saved without it |
| `default` | What a new article starts with |
| `placeholder` | A hint in the empty input |
| `list` | Show the value in the sidebar's list, next to the date, and let the search find it |
| `multiline` | `text` only: room for several lines |
| `min` / `max` / `step` / `unit` | `number` only. Publishing needs the number within `min` and `max`; a draft can be saved outside them. `step` is how far the input's arrows move it. `unit` is shown next to the input and is not written to the file |
| `options` | `select` only (required): the choices, as values, or as `{ "value", "label" }` to show something other than what the file holds |
| `module` | `plugin` only (required): the address of its script on the editor's own site, starting with `/` or `./` |

They go in the frontmatter as what they are:

```yaml
venue: Main hall
seats: 120
status: open
online: true
starts: 2026-11-15
```

- A number is a number, a ticked box is `true`, a date is `YYYY-MM-DD`, a choice is its `value`.
  YAML readers that know dates — Astro's among them — read `2026-11-15` as a date rather than text,
  so describe it as one in the site's schema (`z.coerce.date()`).
- An empty field, or an unticked box, is left out of the file. Give it its default in the site's
  schema.
- Changing a field keeps its place in the frontmatter; one an article didn't have goes after the
  others, in the order config.json lists them.
- **A field nobody touched is not written at all**, so what the file says survives being opened and
  saved — even when it is something the input can't show, such as text in a number field or a
  choice that has since left the list. The form says what the file has there, and it stays that
  way until someone changes it.
- The preview page gets them as `article.fields`, before they are saved.

## An input of your own

When none of the types fits — a few rows to fill in, a figure worked out from the other fields — a
field can have an input the site writes itself:

```json
{ "name": "costs", "label": "Costs", "type": "plugin", "module": "/editor-plugins/costs.js" }
```

The script is an ES module on the editor's own site — the policy in
[Locking the editor down](security.md) loads no other — and exports `mount`:

```js
export function mount(el, { value, get, set, onFieldChange, field, lang }) {
  // Draw the input into el. value is a copy of what the file has here.
  // get('seats') is another field as it stands now, unsaved changes included.
  // set(newValue) is what goes in the file: text, a number, a list or a group; null leaves it out.
  // onFieldChange((name) => …) is called when someone changes one of the other fields.
}
```

- Whatever `set()` is given goes into the frontmatter as it is, so the site reads a finished value
  rather than working it out again. Until `set()` is called the field is untouched, and the file
  keeps what it had.
- A value given to `set()` while `mount` runs is where the field starts: it is saved with the next
  save, but opening an article doesn't make it unsaved. Giving back the value the field already
  has changes nothing.
- **The script runs inside the editor, as the person signed in**: it can do anything they can do
  in the repository. Treat it like the editor's own code — only your site's own scripts, reviewed
  like any other change.
- `required` counts it as filled in once it holds anything. `list` shows it only when it is text or
  a number.
- A script that doesn't load, or exports no `mount`, is named under the field, and the file keeps
  its value.
