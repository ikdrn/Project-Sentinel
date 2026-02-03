# クイックスタートガイド

## 前提条件

- Node.js 18以上
- Docker & Docker Compose
- Git

## 5分で起動

### 1. リポジトリクローン

```bash
git clone https://github.com/yourusername/ai-project-sentinel.git
cd ai-project-sentinel
```

### 2. Docker環境起動

```bash
# PostgreSQL, Kafka, Redis を起動
docker-compose up -d

# 起動確認（すべてhealthyになるまで待つ）
docker-compose ps
```

### 3. 環境変数設定

```bash
# バックエンド
cp backend/.env.example backend/.env

# フロントエンド
cp frontend/.env.local.example frontend/.env.local

# AIサービス（OpenAI APIキーが必要）
cp ai-service/.env.example ai-service/.env
# ai-service/.env を編集してOPENAI_API_KEYを設定

# モニタリング
cp monitoring/.env.example monitoring/.env
```

### 4. 依存関係インストール

```bash
# ルートプロジェクトの依存関係
npm install

# 各サービスの依存関係
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
cd ai-service && npm install && cd ..
cd monitoring && npm install && cd ..
```

または一括インストール:
```bash
npm run install:all
```

### 5. サービス起動

**ターミナル1: バックエンド**
```bash
cd backend
npm run dev
```

**ターミナル2: フロントエンド**
```bash
cd frontend
npm run dev
```

**ターミナル3: AIサービス** (オプション)
```bash
cd ai-service
npm run dev
```

**ターミナル4: モニタリング** (オプション)
```bash
cd monitoring
npm run dev
```

### 6. アクセス

- **フロントエンド**: http://localhost:3000
- **バックエンドAPI**: http://localhost:3001
- **AIサービス**: http://localhost:3002
- **モニタリング**: http://localhost:3003
- **Kafka UI**: http://localhost:8080

## 初回セットアップ

### データベース初期化

データベースは docker-compose 起動時に自動的に初期化されます。

### テストユーザー作成

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### サンプルプロジェクト作成

1. フロントエンドにアクセス: http://localhost:3000
2. 登録したユーザーでログイン
3. 「プロジェクト作成」からサンプルプロジェクトを作成
4. タスクを追加してGanttチャートを試す

## トラブルシューティング

### Dockerコンテナが起動しない

```bash
# ログ確認
docker-compose logs

# 再起動
docker-compose down
docker-compose up -d
```

### ポートが既に使用されている

`.env` ファイルでポート番号を変更:
```bash
# backend/.env
PORT=3011  # 3001から変更

# frontend/.env.local
PORT=3010  # 3000から変更
```

### Kafkaに接続できない

```bash
# Kafkaの起動確認
docker-compose ps kafka

# Kafkaログ確認
docker-compose logs kafka

# Kafkaヘルスチェック
docker exec sentinel-kafka kafka-broker-api-versions --bootstrap-server localhost:9092
```

### データベースに接続できない

```bash
# PostgreSQL接続確認
docker exec sentinel-postgres pg_isready -U sentinel

# データベース接続テスト
docker exec -it sentinel-postgres psql -U sentinel -d sentinel_db
```

## 次のステップ

- [アーキテクチャドキュメント](./ARCHITECTURE.md)を読む
- [APIドキュメント](./API.md)でエンドポイントを確認
- [貢献ガイド](../CONTRIBUTING.md)を確認して開発に参加
