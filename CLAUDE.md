# 癒し水族館アプリ

## 概要
気分を入力すると、水槽の魚からAI癒しメッセージが届くWebアプリ。

## 技術スタック
- Next.js（App Router）+ React + TypeScript
- Tailwind CSS v4（スタイル）
- CSS animation（魚の動き）
- Groq API（無料枠・サーバーサイドの API Route 経由で呼び出し）
- Vercel（デプロイ）

## 参考
漫才ジェネレーター（manzai-generator）のAPI呼び出し部分を流用している。

## フェーズ1（今回作る）
- 魚1匹がゆらゆら泳ぐ水槽ビジュアル
- 気分・一言を入力するフォーム
- 送信するとその魚からAI癒しメッセージがふきだしで表示される
- Vercelにデプロイして公開

## フェーズ2（後で追加）
- 魚を複数匹に増やせる
- 魚ごとに名前・性格が違う
- 群れで泳ぐアニメーション

## AIプロンプト方針
- 魚のキャラクターとして癒し系のやさしい口調
- ユーザーの気分を受け止めて短いメッセージを返す
- ネガティブな気分にも寄り添う

## Groq API
- モデル: llama-3.3-70b-versatile（推奨）
- APIキーは .env.local で管理（GROQ_API_KEY）
- APIキーをブラウザに露出させないため、サーバーの API Route（app/api/generate/route.ts）から呼び出す

## ディレクトリ構成
- app/page.tsx … 水槽ビジュアル＋入力フォーム＋ふきだし（クライアント）
- app/api/generate/route.ts … Groq を呼ぶサーバー側 API Route
- lib/prompt.ts … システムプロンプト／ユーザープロンプト
- lib/types.ts … 共有の型定義
