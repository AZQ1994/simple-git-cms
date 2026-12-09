# config.json

[English](configuration.md) · [简体中文](configuration.zh-CN.md) · **日本語**

エディターと同じディレクトリに、`config.example.json` を参考にして置きます。

| 項目 | 説明 |
|---|---|
| `title` / `siteName` / `logo` | 画面に出る名前とロゴ |
| `lang` | 画面の最初の言語：`en` / `zh` / `ja`。省略するとブラウザの言語に従います。本人がメニューで選んだ言語が優先されます |
| `repo` / `branch` | コンテンツのあるリポジトリ |
| `siteUrl` | サイトのアドレス。「サイトで見る」に使うほか、エディターがサイトと別ドメインにあるときは画像の読み込みにも使います |
| `timeZone` | 日付の表示、画像フォルダー、新しい記事の番号に使うタイムゾーン |
| `auth.base` | ログイン中継のアドレス |
| `languages` | 記事を書く言語（2 つ以上のとき）。例：`["ja", "zh"]`。最初のものが既定の言語です。[多言語の記事](languages.ja.md)を参照 |
| `collections` | サイトにある記事の種類のリスト（1 つ以上）。2 つ以上あるとサイドバーに切り替えのメニューが出ます。各項目： |
| `collections[].dir` | 記事のディレクトリ（リポジトリ内のパス）。記事 1 本につき `<id>.md` が 1 つ（必須） |
| `collections[].name` | アドレスバーでの名前（`?c=news`）。英数字と `-`・`_` だけ。省くと `dir` の最後の部分になります。重複はできません |
| `collections[].label` | 画面に出る名前（例：`ニュース`） |
| `collections[].url` | 記事の URL。`{id}` が置き換わります。`languages` があるときは最初の言語の URL |
| `collections[].urls` | `languages` があるとき、ほかの言語の URL。例：`{ "zh": "/zh/news/{id}/" }`。書いていない言語には「サイトで見る」が出ません |
| `collections[].imageField` | アイキャッチ画像を書き込む frontmatter の項目名（例：`image`）。省くとアイキャッチ画像の欄は出ません |
| `collections[].preview` | この種類の記事のサイト側プレビューページ（[プレビューページ](preview.ja.md)）。空なら「プレビュー」ボタンは出ません |
| `collections[].fields` | この種類の記事独自の frontmatter のフィールド。フォームにそれぞれ入力欄が出ます。[自分でフィールドを定義する](fields.ja.md)を参照 |
| `collections[].languages` | この種類の記事だけの言語。`languages` の代わりに使われます。`["ja"]` なら 1 言語だけ |
| `media.dir` / `media.url` | 画像のリポジトリ内ディレクトリ / サイト上のパス。新しい画像は `<日付>/` の下に入ります |
| `media.maxWidth` / `media.quality` | アップロード時に圧縮する最大幅と webp の品質 |
| `media.maxFileMB` | 添付ファイルの上限サイズ（MB、既定は 20。理由は下記） |
| `blocks` | このサイトが自分で定義するブロック。[自分でブロックを定義する](blocks.ja.md)を参照 |
| `deploy.skipCiForDrafts` | 下書きの保存に `[skip ci]` を付ける（既定は true） |
| `toc` | サイトで rehype-toc（長い記事の目次）を使っているときに書きます。中身はプラグインに渡すオプションと同じで（既定のままなら `{}`）、プレビューにも目次が出ます。[integrations/astro](../integrations/astro/README.ja.md#記事の目次) を参照 |
| `actions` | サイドバーの実行ボタン。それぞれ `workflow_dispatch` トリガーのある workflow を実行し、進行状況を表示します。各項目：`label`（ボタンの文字、必須）、`workflow`（ファイル名。例：`release.yml`、必須）、`ref`（ブランチ、既定は `branch`）、`inputs`（workflow に毎回渡す値）、`confirm`（確認ダイアログの文言）、`url`（成功後に表示するリンク）。GitHub App に **Actions: Read and write** が必要です（[auth/README.ja.md](../auth/README.ja.md)） |

```json
"collections": [
  { "name": "news", "label": "News", "dir": "src/content/news", "url": "/news/{id}/", "imageField": "image", "preview": "/news/preview/" },
  { "name": "notices", "label": "Notices", "dir": "src/content/notices", "url": "/notices/{id}/" }
]
```

それ以外の設定——リポジトリ、画像、ブロック、デプロイ、実行ボタン——はすべての種類で共通です。記事の id
が重ならないのは同じ種類の中だけなので、アドレスバーには両方が入ります（`?c=notices&id=202610120800`）。

**`media.maxFileMB` をどこまで上げられるか。** ファイルはログイン中継を通りません——ブラウザーが
GitHub へ直接送ります——ので、効いてくるのはサイトをどこに公開しているかと、GitHub が何を置かせて
くれるかです。Cloudflare Pages と Cloudflare Workers の静的アセットは、どのプランでも 1 ファイル
25 MiB までです。既定の 20 はその下に取った余裕です。GitHub は 100MB を超えるファイルを拒否し、
50MB を超えると警告します。しかもアップロードは base64 なので、リクエスト自体はさらに 3 分の 1 大きく
なります。もう一つ知っておきたいのは、添付ファイルは版ごとにリポジトリの履歴へ残り続けることです。
毎年差し替えるパンフレットはオブジェクトストレージに置いて記事からリンクするほうが向いています。
数 MB のものを一度きり、というのがこの機能の用途です。

`config.schema.json` も隣に入るので、JSON Schema を解釈するエディターなら項目を補完し、打ち間違い
をその場で指摘します。エディター自身も起動時にこのファイルを検査し、問題を一度にすべて並べます。
知らない設定も含めて——以前はそれが黙って無視されていました。

## 0.x からの更新

1.0 で `collection` はリストの `collections` に変わり、`preview.url` は各項目の
`preview` に移りました。古い書き方があるとエディターがその 2 か所を示します。`npx simple-git-cms install` も、
隣の config.json が古い書き方ならインストールのあとで知らせます。以前の

```json
"collection": { "label": "news", "dir": "src/content/news", "url": "/news/{id}/" },
"preview": { "url": "/news/preview/" }
```

は、こう書きます。

```json
"collections": [{ "label": "news", "dir": "src/content/news", "url": "/news/{id}/", "preview": "/news/preview/" }]
```

以前の記事へのリンク（`?id=…`）は、最初の種類の記事として開きます。
