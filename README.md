# Nano Banana API 🍌

Gemini AIを使った画像生成APIサーバー。Renderで簡単デプロイ。

## エンドポイント

### `GET /health`
サーバーの死活確認。

### `POST /generate`
画像を生成する。

**リクエスト body (JSON):**
```json
{
  "prompt": "生成したい画像の説明（必須）",
  "size": "1K",
  "aspect": "16:9",
  "model": "flash",
  "refs": ["data:image/png;base64,..."]
}
```

| パラメータ | 必須 | デフォルト | 説明 |
|---|---|---|---|
| `prompt` | ✅ | - | 画像の説明テキスト |
| `size` | ❌ | `1K` | `512` / `1K` / `2K` / `4K` |
| `aspect` | ❌ | `1:1` | `16:9` / `9:16` / `4:3` / `3:4` / `1:1` など |
| `model` | ❌ | `flash` | `flash` (速い・安い) / `pro` (高品質) |
| `refs` | ❌ | - | 参照画像のbase64配列（data URL形式） |

**レスポンス:**
```json
{
  "success": true,
  "imageBase64": "iVBORw0KGgoAAAANS...",
  "mimeType": "image/png",
  "dimensions": { "width": 1024, "height": 1024 },
  "model": "gemini-2.0-flash-preview-image-generation"
}
```

## Renderへのデプロイ手順

### 1. GitHubにリポジトリを作成
```bash
git init
git add .
git commit -m "initial commit"
git remote add origin https://github.com/あなたのユーザー名/nano-banana-api.git
git push -u origin main
```

### 2. Renderでサービスを作成
1. https://render.com にアクセス、GitHubでサインアップ
2. 「New +」→「Web Service」
3. GitHubリポジトリを連携して選択
4. 以下を設定：
   - **Runtime**: Node
   - **Build Command**: `curl -fsSL https://bun.sh/install | bash && export PATH="$HOME/.bun/bin:$PATH" && bun install`
   - **Start Command**: `export PATH="$HOME/.bun/bin:$PATH" && bun run src/server.ts`
5. 「Environment Variables」に `GEMINI_API_KEY` を追加
6. 「Create Web Service」をクリック

### 3. デプロイ完了！
`https://nano-banana-api-xxxx.onrender.com` のようなURLが発行される。

## 使用例

```bash
# 基本的な画像生成
curl -X POST https://あなたのAPI.onrender.com/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "minimal tech logo on white background", "size": "1K"}'

# アスペクト比指定
curl -X POST https://あなたのAPI.onrender.com/generate \
  -H "Content-Type: application/json" \
  -d '{"prompt": "cinematic landscape", "size": "2K", "aspect": "16:9"}'
```

## コスト目安（Gemini API）

| サイズ | Flash | Pro |
|---|---|---|
| 512 | ~$0.045/枚 | - |
| 1K | ~$0.067/枚 | ~$0.134/枚 |
| 2K | ~$0.101/枚 | ~$0.201/枚 |
| 4K | ~$0.151/枚 | ~$0.302/枚 |

無料枠：1日1500リクエストまで無料（Flash）
