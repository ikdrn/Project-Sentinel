# システムアーキテクチャ

## 概要

AI-Powered Project Sentinelは、マイクロサービスアーキテクチャを採用した、リアルタイムプロジェクト管理アプリケーションです。

## アーキテクチャ図

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend Layer                       │
│                    Next.js + React.js                        │
│              (SSR, Gantt Charts, Dashboard)                  │
└───────────────────┬─────────────────────────────────────────┘
                    │ HTTPS/REST API
┌───────────────────▼─────────────────────────────────────────┐
│                      API Gateway                             │
│              (Load Balancer, Rate Limiting)                  │
└────┬────────────────┬─────────────────┬─────────────────────┘
     │                │                 │
┌────▼─────┐  ┌──────▼───────┐  ┌─────▼──────────┐
│ Backend  │  │  AI Service  │  │  Monitoring    │
│ Service  │  │ (LangChain   │  │  Service       │
│(Node.js) │  │  + GNN)      │  │ (Real-time     │
│          │  │              │  │  KPI)          │
└────┬─────┘  └──────┬───────┘  └─────┬──────────┘
     │               │                 │
     │   ┌───────────▼─────────────────▼───────┐
     │   │      Apache Kafka (Event Bus)       │
     │   │  (task.*, project.*, kpi.*, etc.)   │
     │   └─────────────────────────────────────┘
     │
┌────▼─────────────────────────────────────────────┐
│              Data Layer                          │
│  ┌──────────────┐  ┌────────┐  ┌─────────┐     │
│  │ PostgreSQL + │  │ Redis  │  │   S3    │     │
│  │ TimescaleDB  │  │ Cache  │  │ Storage │     │
│  └──────────────┘  └────────┘  └─────────┘     │
└──────────────────────────────────────────────────┘
```

## マイクロサービス詳細

### 1. Backend Service (Port 3001)

**責務:**
- タスク・プロジェクト管理API
- ユーザー認証・認可（JWT）
- データベースCRUD操作
- Kafkaイベント発行

**技術スタック:**
- Node.js + Express
- PostgreSQL (pg driver)
- JWT認証
- KafkaJS

**主要エンドポイント:**
- `POST /api/auth/login` - ログイン
- `POST /api/auth/register` - ユーザー登録
- `GET /api/projects` - プロジェクト一覧
- `POST /api/projects` - プロジェクト作成
- `GET /api/tasks/project/:id` - タスク一覧
- `POST /api/tasks` - タスク作成
- `GET /api/kpi/dashboard/:id` - KPIダッシュボード

### 2. AI Service (Port 3002)

**責務:**
- LangChainエージェントによるタスク最適化
- GNN脆弱性検知
- 自然言語クエリ処理
- AI推薦システム

**技術スタック:**
- Node.js + Express
- LangChain
- TensorFlow.js (GNN)
- OpenAI API

**主要エンドポイント:**
- `POST /api/agent/query` - AI自然言語クエリ
- `GET /api/agent/recommendations/:id` - AI推薦
- `POST /api/vulnerability/scan` - コード脆弱性スキャン
- `GET /api/vulnerability/stats/:id` - 脆弱性統計

**Kafka購読トピック:**
- `task.created` → タスク最適化提案
- `task.updated` → 依存関係分析
- `project.created` → 初期リスク分析

### 3. Monitoring Service (Port 3003, WS 3004)

**責務:**
- リアルタイムKPI計算
- WebSocketによる即時通知
- メトリクス集計・キャッシング
- アラート生成

**技術スタック:**
- Node.js + Express
- WebSocket (ws)
- Redis (メトリクスキャッシュ)
- KafkaJS

**Kafka購読トピック:**
- `task.*` → KPI再計算
- `kpi.update` → ダッシュボード更新
- `vulnerability.detected` → セキュリティアラート

**WebSocketイベント:**
- `kpi_update` - KPI更新通知
- `vulnerability_alert` - 脆弱性アラート
- `task_completion` - タスク完了通知

### 4. Frontend (Port 3000)

**責務:**
- ユーザーインターフェース
- Ganttチャート可視化
- リアルタイムダッシュボード
- AI対話UI

**技術スタック:**
- Next.js 14 (SSR)
- React 18
- Tailwind CSS
- DHTMLX Gantt (or ScheduleJS)
- Recharts (グラフ)
- React Query (状態管理)

## データフロー

### タスク作成フロー

```
1. User → Frontend: タスク作成リクエスト
2. Frontend → Backend API: POST /api/tasks
3. Backend → PostgreSQL: タスク保存
4. Backend → Kafka: task.created イベント発行
5. Kafka → AI Service: タスク最適化分析開始
6. Kafka → Monitoring: KPI再計算
7. Monitoring → WebSocket → Frontend: リアルタイム更新
8. AI Service → (非同期): 最適化提案を保存
```

### 脆弱性検知フロー

```
1. User → Frontend: コードスキャンリクエスト
2. Frontend → AI Service: POST /api/vulnerability/scan
3. AI Service → GNN Model: コード解析
4. GNN Model → AI Service: 脆弱性検知結果
5. AI Service → PostgreSQL: 脆弱性レコード保存
6. AI Service → Kafka: vulnerability.detected イベント
7. Kafka → Monitoring → WebSocket → Frontend: アラート通知
```

## データベーススキーマ

### 主要テーブル

1. **users** - ユーザー情報
2. **projects** - プロジェクト
3. **tasks** - タスク（Ganttチャート用）
4. **task_dependencies** - タスク依存関係
5. **kpi_metrics** - KPIメトリクス（TimescaleDB hypertable）
6. **vulnerabilities** - 検知された脆弱性
7. **ai_agent_logs** - AIエージェントログ

## イベント駆動アーキテクチャ

### Kafkaトピック

| トピック | 発行元 | 購読者 | 用途 |
|---------|-------|-------|------|
| task.created | Backend | AI, Monitoring | タスク作成通知 |
| task.updated | Backend | AI, Monitoring | タスク更新通知 |
| task.completed | Backend | Monitoring | タスク完了通知 |
| project.created | Backend | AI | プロジェクト作成通知 |
| kpi.update | Backend | Monitoring | KPI更新 |
| vulnerability.detected | AI Service | Monitoring | 脆弱性検知通知 |

## スケーラビリティ戦略

1. **水平スケーリング**: 各マイクロサービスはステートレス設計、Kubernetes HPA対応
2. **データベース**: Read ReplicaでRead負荷分散
3. **キャッシング**: Redis活用でDB負荷削減
4. **非同期処理**: Kafka経由で重い処理を分散
5. **CDN**: S3 + CloudFront で静的アセット配信

## セキュリティ対策

1. **認証**: JWT + Refresh Token
2. **通信**: すべてTLS/SSL暗号化
3. **入力検証**: express-validatorで全入力検証
4. **CORS**: 厳格なオリジン制限
5. **Rate Limiting**: API Gateway レベルで実装
6. **Secrets管理**: AWS Secrets Manager
7. **脆弱性スキャン**: GNNモデルで継続的監視

## モニタリング・ロギング

1. **アプリケーションログ**: Winston → CloudWatch Logs
2. **メトリクス**: Prometheus + Grafana
3. **トレーシング**: AWS X-Ray
4. **アラート**: CloudWatch Alarms → SNS

## デプロイメント

### 開発環境
- Docker Compose（ローカル開発）

### 本番環境
- **インフラ**: AWS (ECS Fargate or EKS)
- **IaC**: Terraform
- **CI/CD**: GitHub Actions
- **コンテナレジストリ**: Amazon ECR
