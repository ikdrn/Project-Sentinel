# Contributing to AI-Powered Project Sentinel

プロジェクトへの貢献をありがとうございます！

## 開発環境のセットアップ

1. リポジトリをクローン:
```bash
git clone https://github.com/yourusername/ai-project-sentinel.git
cd ai-project-sentinel
```

2. 依存関係をインストール:
```bash
npm install
npm run install:all
```

3. Docker環境を起動:
```bash
docker-compose up -d
```

4. 環境変数を設定:
```bash
# 各サービスの .env.example を .env にコピーして編集
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
cp ai-service/.env.example ai-service/.env
cp monitoring/.env.example monitoring/.env
```

## コーディング規約

### JavaScript/Node.js
- ESLintの設定に従う
- 関数にはJSDocコメントを記述
- async/awaitを使用（Promiseチェーンは避ける）
- エラーハンドリングを必ず実装

### コミットメッセージ
```
<type>(<scope>): <subject>

<body>

<footer>
```

Types:
- `feat`: 新機能
- `fix`: バグ修正
- `docs`: ドキュメント
- `style`: フォーマット
- `refactor`: リファクタリング
- `test`: テスト追加
- `chore`: ビルド・設定変更

例:
```
feat(backend): Add JWT authentication middleware

Implements secure authentication using JWT tokens
with refresh token support.

Closes #123
```

## プルリクエストのプロセス

1. 新しいブランチを作成:
```bash
git checkout -b feature/your-feature-name
```

2. 変更をコミット:
```bash
git add .
git commit -m "feat: your feature description"
```

3. テストを実行:
```bash
npm test
```

4. プッシュとPR作成:
```bash
git push origin feature/your-feature-name
```

5. GitHub上でPRを作成し、レビュー依頼

## テスト

```bash
# すべてのテストを実行
npm test

# 特定のサービスのテスト
cd backend && npm test
cd frontend && npm test
```

## 質問・議論

- GitHub Issuesで質問やバグ報告
- GitHub Discussionsで機能提案や議論

## ライセンス

このプロジェクトはMITライセンスです。貢献されたコードもMITライセンスの下で公開されます。
