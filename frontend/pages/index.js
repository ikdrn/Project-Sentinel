import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-100">
      <Head>
        <title>AI-Powered Project Sentinel</title>
        <meta name="description" content="AI-Powered Project Management with Real-time Security Monitoring" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold text-gray-900 mb-4">
            Project Sentinel
          </h1>
          <p className="text-2xl text-gray-600 mb-8">
            AIエージェント × リアルタイム監視 × セキュリティ検知
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/dashboard" className="btn-primary text-lg">
              ダッシュボード
            </Link>
            <Link href="/projects" className="btn-secondary text-lg">
              プロジェクト一覧
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <FeatureCard
            title="AIタスクスケジューリング"
            description="LangChainエージェントが依存関係を分析し、最適なスケジュールを自動生成"
            icon="🤖"
          />
          <FeatureCard
            title="リアルタイムKPI監視"
            description="Kafkaストリーミングで進捗率、予算、チーム負荷を即座に可視化"
            icon="📊"
          />
          <FeatureCard
            title="GNN脆弱性検知"
            description="グラフニューラルネットワークでコードの脆弱性を高精度に検知"
            icon="🔒"
          />
        </div>

        <div className="card max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold mb-6">技術スタック</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <TechItem label="フロントエンド" value="Next.js + React" />
            <TechItem label="バックエンド" value="Node.js + Express" />
            <TechItem label="データベース" value="PostgreSQL + TimescaleDB" />
            <TechItem label="イベント処理" value="Apache Kafka" />
            <TechItem label="AI/ML" value="LangChain + TensorFlow.js" />
            <TechItem label="インフラ" value="AWS + Docker + Kubernetes" />
          </div>
        </div>

        <div className="mt-16 text-center">
          <h2 className="text-2xl font-bold mb-4">主要機能</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {[
              'Ganttチャートスケジューリング',
              'タスク依存関係管理',
              'リアルタイム進捗追跡',
              'AI自動タスク調整',
              'セキュリティ脆弱性スキャン',
              'カスタムKPIレポート',
              '自然言語タスク作成',
              'チーム負荷分析',
              '予算監視アラート'
            ].map((feature, idx) => (
              <div key={idx} className="bg-white rounded-lg p-4 shadow">
                <p className="text-sm font-medium text-gray-800">{feature}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="bg-gray-800 text-white py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p>© 2026 AI-Powered Project Sentinel</p>
          <p className="text-sm text-gray-400 mt-2">
            Built with Next.js, LangChain, and GNN Technology
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, description, icon }) {
  return (
    <div className="card hover:shadow-lg transition-shadow">
      <div className="text-5xl mb-4">{icon}</div>
      <h3 className="text-xl font-bold mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function TechItem({ label, value }) {
  return (
    <div className="flex justify-between items-center py-2 border-b border-gray-200">
      <span className="font-semibold text-gray-700">{label}:</span>
      <span className="text-gray-600">{value}</span>
    </div>
  );
}
