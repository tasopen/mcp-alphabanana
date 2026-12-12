# mcp-alphabanana

<img src="https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/mcp-alphabanana.png" width="48" alt="mcp-alphabanana logo" /> [![npm version](https://img.shields.io/npm/v/@tasopen/mcp-alphabanana)](https://www.npmjs.com/package/@tasopen/mcp-alphabanana)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[English](README.md) | 日本語

mcp-alphabanana は、Google Gemini を使って画像アセットを生成する Model Context Protocol (MCP) サーバーです。高速な画像生成・透過出力・参照画像ガイダンス・柔軟な出力形式を必要とする MCP 対応クライアントやエージェントワークフロー向けに設計されています。

キーワード: MCP サーバー、Model Context Protocol、Gemini AI、画像生成、FastMCP

主な特長:
- 既定の Nano Banana 3 で 8K の直接生成とネイティブ透過 PNG に対応
- WebP や、ネイティブ透過を使わない PNG ではクロマキー処理に対応
- ローカル参照画像を使ったマルチ画像スタイルガイダンス
- エージェントワークフロー向けの file / base64 / combine 出力

![alphabanana demo](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/alphabanana.gif)

## クイックスタート

npm パッケージには、Node.js 22 系の 22.14 以降、24 系、または 26.0 以降を使用してください。

npx で MCP サーバーを起動:

```bash
npx -y @tasopen/mcp-alphabanana
```

または MCP 設定ファイルに追加:

```json
{
  "mcp": {
    "servers": {
      "mcp-alphabanana": {
        "command": "npx",
        "args": ["-y", "@tasopen/mcp-alphabanana"],
        "env": {
          "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
        }
      }
    }
  }
}
```

起動前に `GEMINI_API_KEY` を設定してください。

Claude Desktop の場合は、`mcp-alphabanana-latest.mcpb` をダウンロードしてから、Claude Desktop の設定から 拡張機能 として追加してください。Windows では、ローカルファイルを扱いやすくするため `FileSystem` 拡張機能の追加も推奨です。  
[![Download MCPB](https://img.shields.io/badge/Download-mcpb-blue?logo=github&style=flat-square)](https://github.com/tasopen/mcp-alphabanana/releases/latest/download/mcp-alphabanana-latest.mcpb)

## Claude Registry 向け情報

Claude registry / MCPB 向けメタデータは `manifest.json` に定義しており、512x512 の静的アイコンとして `images/mcp-alphabanana.png` を同梱しています。

各プラットフォーム向けの `sharp` ネイティブランタイムは optional dependencies として宣言してあり、`.mcpb` インストール時に postinstall フックへ依存せず適切な事前ビルド済みバイナリを解決できるようにしています。

- Stable MCPB URL: `https://github.com/tasopen/mcp-alphabanana/releases/latest/download/mcp-alphabanana-latest.mcpb`
- 版付き MCPB URL パターン: `https://github.com/tasopen/mcp-alphabanana/releases/download/vVERSION/mcp-alphabanana-VERSION.mcpb`
- サポート: [GitHub Issues](https://github.com/tasopen/mcp-alphabanana/issues)

## MCP サーバーについて

このリポジトリは、AI エージェントが Google Gemini を使って画像を生成できる MCP サーバーを提供します。

以下のような MCP 対応クライアントで利用できます:

- Claude Desktop
- VS Code MCP
- Cursor

[FastMCP 4](https://www.npmjs.com/package/fastmcp) を使ってシンプルなコードベースと柔軟な出力オプションを実現しています。

Glama MCP Server badge:  
<a href="https://glama.ai/mcp/servers/tasopen/mcp-alphabanana">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/tasopen/mcp-alphabanana/badge" />
</a>
## 利用可能なツール

### generate_image

透過処理・ローカル参照画像・Grounding・Reasoning メタデータを任意で指定しながら、Google Gemini で画像を生成します。

Claude Desktop では、中〜大きめの画像は `outputType=file` を優先してください。`base64` や `combine` は Claude のコンテキストを消費するため、クライアント側のサイズ上限に達しやすくなります。Windows では FileSystem 拡張を使って、書き込み可能な絶対 `outputPath` とローカル `referenceImages` のパスを選ばせるのが安全です。

主なパラメータ:

- `prompt` (string): 生成したい画像の説明
- `model`: `NanoBanana3`（既定）、`NanoBanana2.1`、`Lite3.1`、`Pro3`、別名 `flash` / `pro`
- `outputWidth` / `outputHeight`: 通常モードでの出力画像ピクセルサイズ
- `noresize` + `aspectRatio` + `output_resolution`: リサイズせず Gemini ネイティブサイズを返す
- `output_resolution`: `1K`、`2K`、`4K`、`8K`。`8K` は `NanoBanana3` のみ対応
- `output_format`: `png`、`jpg`、`webp`
- `outputType`: `file`、`base64`、`combine`
- `outputPath`: `outputType` が `file` または `combine` の場合に必須
- `transparent`: `NanoBanana3` の PNG はネイティブ透過、その他の PNG / WebP はクロマキー処理
- `referenceImages`: ローカル参照画像ファイルの配列（任意）
- `grounding_type` / `thinking_mode`: Gemini の高度な制御（`thinking_mode`: `minimal` / `medium` / `high`、既定 `medium`）

### モデル選択

| 入力モデルID | 内部モデルID | 説明 |
| --- | --- | --- |
| `NanoBanana3` | `gemini-nano-banana-3` | **既定。** 1K / 2K / 4K / 8K、ネイティブ透過 PNG。 |
| `NanoBanana2.1` | `gemini-nano-banana-2.1` | 以前の既定。1K / 2K / 4K。 |
| `Lite3.1` | `gemini-3.1-flash-lite-image` | 超高速かつコスト効率の高い 1K 専用モデル。Search Grounding 非対応。 |
| `Pro3` | `gemini-3-pro-image` | 高品質モデル。1K / 2K / 4K。 |
| `flash` | `gemini-nano-banana-3` | `NanoBanana3` の別名。 |
| `pro` | `gemini-3-pro-image` | `Pro3` へのエイリアス。 |

**1.7.0 への移行:** `flash` の参照先は `NanoBanana3` に変わりました。`Flash3.1` は `NanoBanana3`、`Flash2.5` は `Lite3.1` に置き換えてください。以前の既定モデルを使い続けるには `model: "NanoBanana2.1"` を指定します。変更の詳細は[変更履歴](CHANGELOG.md)を参照してください。

### 8K の直接生成とネイティブ透過

8K 生成には `NanoBanana3`、`outputType: "file"`、絶対パスの `outputPath` が必要です。クライアントの待機時間は少なくとも 300 秒に設定してください。8K では `base64` と `combine` を使用できません。

通常モードで指定できる最終寸法は、各辺 8～8192 ピクセルです。いずれかの辺が 4096 ピクセルを超える場合、`output_resolution` を省略すると 8K が自動選択され、それより低い解像度を明示するとエラーになります。`noresize: true` ではモデルが生成した寸法をそのまま使うため、片辺が 8192 ピクセルを超える場合があります。下記の縦長の使用例を参照してください。

### パラメータ

`generate_image` ツールの全パラメータ一覧。

| パラメータ | 型 | 既定値 | 説明 |
|-----------|------|---------|-------------|
| `prompt` | string | 必須 | 生成したい画像の説明 |
| `outputFileName` | string | 必須 | 出力ファイル名（拡張子がなければ自動付与） |
| `outputType` | enum | `combine` | `file`、`base64`、または `combine` |
| `model` | enum | `NanoBanana3` | 上記のモデル一覧を参照 |
| `output_resolution` | string | 自動 | `1K` / `2K` / `4K` / `8K`（`8K` は `NanoBanana3` のみ）。`noresize=true` の場合は必須 |
| `noresize` | boolean | `false` | 生成後リサイズを行わず、Gemini ネイティブの寸法を返す |
| `aspectRatio` | enum | optional | `noresize=true` の場合に必須。例: `1:1`、`16:9`、`4:5` |
| `outputWidth` | integer | `noresize=true` 以外では必須 | 出力幅（ピクセル） |
| `outputHeight` | integer | `noresize=true` 以外では必須 | 出力高さ（ピクセル） |
| `output_format` | enum | `png` | `png` / `jpg` / `webp` |
| `outputPath` | string | `file` / `combine` 時に必須 | 出力ディレクトリの絶対パス |
| `transparent` | boolean | `false` | 背景透過（PNG / WebP のみ） |
| `transparentColor` | string または null | `null` | 透過カラーキーの上書き指定 |
| `colorTolerance` | integer | `30` | 透過カラーのマッチング許容範囲 |
| `fringeMode` | enum | `auto` | `auto` / `crisp` / `hd` |
| `resizeMode` | enum | `crop` | `crop` / `stretch` / `letterbox` / `contain` |
| `grounding_type` | enum | `none` | `none` / `text` / `image` / `both`（対応モデル：`NanoBanana3` / `NanoBanana2.1` / `Pro3`） |
| `thinking_mode` | enum | `medium` | `minimal` / `medium` / `high`。`Pro3` は `minimal` / `high` のみで、非対応値は `minimal` に切り替え |
| `include_thoughts` | boolean | `false` | メタデータ有効時にモデルの推論フィールドを返す |
| `include_metadata` | boolean | `false` | JSON 出力に grounding / reasoning メタデータを含める |
| `referenceImages` | array | `[]` | 最大 14 ファイル |
| `debug` | boolean | `false` | デバッグ用途の中間ファイルを保存 |

## mcp-alphabanana を選ぶ理由

- **ウォーターマークなし:** API ネイティブ生成によるクリーンな画像。
- **Thinking / Grounding 対応:** 複雑なプロンプトへの忠実度向上と検索連携による正確な描写。
- **即戦力の出力仕様:** 透過 WebP と正確なアスペクト比に対応し、Web・ゲーム素材としてそのまま使用可能。

## 主な機能

- **Nano Banana 3 が既定**（`gemini-nano-banana-3`、8K 直接生成とネイティブ透過 PNG）
- **Nano Banana 2 Lite** (`Lite3.1`): 素早いドラフト作成や低レイテンシな反復試行に適した、超高速かつコスト効率の高い 1K 専用モデル
- **高度なマルチ画像推論**（参照画像を最大 14 枚）
- **思考・検索グラウンディング対応**（`NanoBanana3` / `NanoBanana2.1` / `Pro3`）
- **透過 PNG / WebP 出力**（ネイティブ PNG またはクロマキー処理）
- **複数の出力形式**: file / base64 / combine
- **柔軟なリサイズモード**: crop / stretch / letterbox / contain

## 出力サンプル

mcp-alphabanana で生成したサンプルを [images/examples](images/examples) に収録しています。

| ピクセルアートアセット | 参照画像を使ったゲームシーン | フォトリアル生成 |
| --- | --- | --- |
| ![ピクセルアート宝箱](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/pixel-art-treasure-chest.png) | ![参照画像ダンジョン報酬シーン](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/reference-image-dungeon-loot.webp) | ![フォトリアル旅行ポスター](https://raw.githubusercontent.com/tasopen/mcp-alphabanana/main/images/examples/photoreal-travel-poster.jpg) |

## 設定

`GEMINI_API_KEY` を MCP 設定（例: `mcp.json`）で指定します。

例:

- `mcp.json` で OS 環境変数を参照する場合:

```json
{
  "env": {
    "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
  }
}
```

- `mcp.json` に直接キーを記載する場合:

```json
{
  "env": {
    "GEMINI_API_KEY": "your_api_key_here"
  }
}
```

### VS Code 連携

VS Code 設定（`.vscode/settings.json` またはユーザー設定）に追加してください。`env` は `mcp.json` もしくは VS Code MCP 設定経由で指定できます。

```json
{
  "mcp": {
    "servers": {
      "mcp-alphabanana": {
        "command": "npx",
        "args": ["-y", "@tasopen/mcp-alphabanana"],
        "env": {
          "GEMINI_API_KEY": "${env:GEMINI_API_KEY}"
        }
      }
    }
  }
}
```

**任意:** 書き込み失敗時の保存先を変更したい場合は、`env` に `MCP_FALLBACK_OUTPUT` を追加してください。

## 使用例

#### 基本生成

```json
{
  "prompt": "金の縁取りがある木製のピクセルアート宝箱",
  "outputFileName": "chest",
  "outputType": "base64",
  "outputWidth": 64,
  "outputHeight": 64,
  "transparent": true
}
```

`model` を省略すると `NanoBanana3` が選ばれます。既定の PNG 形式で `transparent: true` を指定すると、この小さなプレビューにはネイティブ透過が使われます。

#### リサイズなしでネイティブサイズを返す

```json
{
  "prompt": "バナナのマスコットが入ったフラットなアプリアイコン",
  "outputFileName": "banana-icon-native",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "noresize": true,
  "aspectRatio": "1:1",
  "output_resolution": "1K",
  "output_format": "png"
}
```

`NanoBanana3` で `1:1` と `1K` を指定すると、リサイズせずに `1024 × 1024` で出力します。

#### リサイズなしの 8K 透過 PNG

```json
{
  "prompt": "飛ぶカワセミをかたどった七宝焼きのブローチ。ブローチだけを中央に置き、全体が画面に収まる構図",
  "model": "NanoBanana3",
  "outputFileName": "kingfisher-brooch-8k",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "noresize": true,
  "aspectRatio": "9:16",
  "output_resolution": "8K",
  "output_format": "png",
  "transparent": true
}
```

`/path/to/output` は書き込み可能なディレクトリの絶対パス（Windows では `C:/images` など）に置き換えてください。この縦長画像は `6120 × 10880` で出力されます。元のアルファチャンネルを保持するため、`transparentColor` は指定しません。

#### 応用例（縦型ポスター + Thinking）

```json
{
  "prompt": "ヨーロッパの黄金色の夕暮れの田園風景の上を翼を広げた若いカップルが手をつないで飛ぶ、縦型フォトリアル旅行ポスター。ブドウ畑・村・森・川・丘の上の中世の城が広がる風景。上部に大きな見出し FLY THE COUNTRYSIDE、下部に Magical Wings Day Tours のブランド表記。",
  "model": "NanoBanana3",
  "output_resolution": "1K",
  "outputFileName": "photoreal-travel-poster",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 848,
  "outputHeight": 1264,
  "output_format": "jpg",
  "thinking_mode": "high",
  "include_metadata": true
}
```

#### Grounding サンプル（検索連携）

```json
{
  "prompt": "『きのうの主なニュース』という題のテレビニュース風の画像を作成してください。日本時間で昨日の日本国内の主要ニュースを Google 検索で３件調べ、信頼できる報道で事実を確認してください。画像には日付と各ニュースの短く読みやすい見出しを載せ、すべて日本語で表記してください。文字が背景に埋もれない、すっきりした報道番組風のデザインにしてください。実在する放送局のロゴは使わず、見出しや事実は捏造しないでください。",
  "model": "NanoBanana3",
  "outputFileName": "yesterday_top_stories",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 1024,
  "outputHeight": 1024,
  "grounding_type": "text",
  "thinking_mode": "high",
  "include_metadata": true,
  "include_thoughts": true
}
```

このサンプルでは Google Search Grounding を有効化し、JSON に grounding / reasoning メタデータを返します。

#### 参照画像つき生成

この例では、以前の既定モデル `NanoBanana2.1` を明示的に選択しています。

```json
{
  "prompt": "参照画像を使って、コインと財宝で満たされた開いた宝箱を映すゲーム画面を生成して。8ビットダンジョンクローラーのスタイル、バトル報酬シーン、ダンジョン回廊の背景、画面下部に4人パーティのステータスUI",
  "model": "NanoBanana2.1",
  "output_resolution": "1K",
  "outputFileName": "reference-image-dungeon-loot",
  "outputType": "file",
  "outputPath": "/path/to/output",
  "outputWidth": 600,
  "outputHeight": 448,
  "output_format": "webp",
  "transparent": false,
  "referenceImages": [
    {
      "description": "宝箱のスタイル参照",
      "filePath": "/path/to/references/pixel-art-treasure-chest.png"
    }
  ]
}
```

## 透過と出力形式

- **PNG:** `NanoBanana3` で `transparent: true` を指定し、`transparentColor` を省略すると、半透明も含めて元のアルファチャンネルを保持します。`noresize: true` の場合は生成された PNG をそのまま保存します。`transparentColor` を指定するか別のモデルを使うと、サーバー側でクロマキー処理を行います。
- **WebP:** `transparent: true` を指定すると、`NanoBanana3` でもサーバー側のクロマキー処理で透過画像を作ります。
- **JPEG:** 透過には対応していません。`transparent` を指定しても不透明な画像になります。

`colorTolerance` と `fringeMode` はクロマキー処理にのみ適用されます。

## 開発

```bash
# 開発モード（MCP CLI）
npm run dev

# MCP Inspector（Web UI）
npm run inspect

# 本番ビルド
npm run build
```

## ライセンス

MIT
