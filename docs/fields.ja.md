# 自分でフィールドを定義する

[English](fields.md) · [简体中文](fields.zh-CN.md) · **日本語**

どの記事にもタイトル、日付、タグ、要約があります。種類ごとに独自のフィールド——イベントの会場や
開催日、講座の受講料など——を足すと、記事のフォームの日付とタグの下にそれぞれの入力欄が出ます：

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

| 設定 | 意味 |
|---|---|
| `name` | frontmatter のキー（必須）。`title`、`description`、`date`、`tags`、`draft` 、その種類の `imageField`、config.json に `toc` があるときの `toc` はエディターがすでに書くので使えません |
| `label` | フォームに出る名前。省くと `name` |
| `type` | `text`（既定）、`number`、`select`、`boolean`（チェックボックス）、`date`、`plugin`（サイトが用意する入力欄。[下記](#入力欄を自分で作る)） |
| `required` | 公開には入力が必要です。下書きは空のままでも保存できます |
| `default` | 新しい記事の初期値 |
| `placeholder` | 空の入力欄に出るヒント |
| `list` | サイドバーの一覧で日付の横に値を表示し、検索の対象にもします |
| `multiline` | `text` のみ：複数行の入力欄 |
| `min` / `max` / `step` / `unit` | `number` のみ。公開には数が `min` と `max` の範囲内である必要があります（下書きは範囲外でも保存できます）。`step` は入力欄の矢印で一度に動く量。`unit` は入力欄の横に出るだけで、ファイルには書きません |
| `options` | `select` のみ（必須）：選択肢。値だけ、またはファイルに入る値と画面の表示を変えたいときは `{ "value", "label" }` |
| `module` | `plugin` のみ（必須）：エディターと同じサイト上のスクリプトのアドレス。`/` か `./` で始めます |

frontmatter にはその型のまま入ります：

```yaml
venue: Main hall
seats: 120
status: open
online: true
starts: 2026-11-15
```

- 数値は数値、チェックは `true`、日付は `YYYY-MM-DD`、選択肢はその `value`。日付を知っている YAML
  リーダー（Astro のものもそう）は `2026-11-15` を文字ではなく日付として読むので、サイトの schema
  でも日付として書いてください（`z.coerce.date()`）。
- 空のフィールドやチェックしていないボックスはファイルに書きません。既定値はサイトの schema で。
- 変更したフィールドは frontmatter の同じ位置に残ります。記事になかったフィールドは後ろに、
  config.json の順で並びます。
- **誰も触っていないフィールドはまったく書きません**。そのため、入力欄では表示できない値——数値の
  フィールドに入った文字や、あとで一覧から消えた選択肢——も、開いて保存しただけでは変わりません。
  フォームはファイルに何が入っているかを示し、誰かが変えるまでそのままです。
- プレビューページには `article.fields` として、保存前の値が渡ります。

## 入力欄を自分で作る

どの型も合わないとき——数行の表を埋める、ほかのフィールドから金額を計算する——は、サイト側で入力欄を用意できます：

```json
{ "name": "costs", "label": "Costs", "type": "plugin", "module": "/editor-plugins/costs.js" }
```

スクリプトはエディターと同じサイトに置く ES module で（[エディターを締めておく](security.ja.md)のポリシーはほかのサイトのスクリプトを読み込みません）、`mount` を export します：

```js
export function mount(el, { value, get, set, onFieldChange, field, lang }) {
  // el に入力欄を描きます。value はファイルのこの項目のコピーです。
  // get('seats')：ほかのフィールドの今の値（未保存の変更も含む）。
  // set(newValue)：ファイルに書く値。文字列、数値、リスト、オブジェクト。null なら書きません。
  // onFieldChange((name) => …)：ほかのフィールドが変わったときに呼ばれます。
}
```

- `set()` に渡した値はそのまま frontmatter に入るので、サイトは計算済みの値を読むだけです。`set()` が
  呼ばれるまでは触っていない扱いで、ファイルの値はそのまま残ります。
- `mount` の実行中に `set()` に渡した値は、そのフィールドの初期値です。次の保存で書き込まれますが、
  記事を開いただけで「未保存の変更あり」にはなりません。今と同じ値を渡しても変更にはなりません。
- **スクリプトはエディターの中で、ログインしている人として動きます**。その人がリポジトリでできることは
  すべてできます。エディター自身のコードと同じように扱い、サイト自身のスクリプトだけを、ほかの変更と同じく
  レビューしたうえで使ってください。
- `required` は何か入っていれば入力済みとみなします。`list` は文字列か数値のときだけ表示します。
- スクリプトが読み込めない、または `mount` を export していないときは、フィールドの下にそう表示し、
  ファイルの値はそのまま残ります。
