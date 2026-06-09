// 癒し水族館アプリで共有する型定義

/** /api/generate へのリクエストボディ（ユーザーの今の気分・ひとこと） */
export type HealingRequest = {
  mood: string;
  /** 応答する生き物のペルソナID（lib/fish.ts の Persona.id） */
  personaId: string;
};

/** /api/generate からのレスポンス（成功時）。お魚からの癒しメッセージ */
export type HealingResponse = {
  message: string;
  /** 応答した生き物の表示名（例: "ポチ"） */
  name: string;
};

/** API エラーレスポンス */
export type ErrorResponse = {
  error: string;
};
