import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompt";
import { getPersona } from "@/lib/fish";

export const runtime = "nodejs";

const GROQ_MODEL = "llama-3.3-70b-versatile";
const MAX_MOOD_LENGTH = 200;

/** Groq からの JSON 文字列を { message } として取り出す。失敗時は空文字。 */
function parseMessage(text: string): string {
  try {
    const parsed = JSON.parse(text) as { message?: unknown };
    return typeof parsed?.message === "string" ? parsed.message.trim() : "";
  } catch {
    return "";
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const mood: string = typeof body?.mood === "string" ? body.mood.trim() : "";
  const personaId: string = typeof body?.personaId === "string" ? body.personaId.trim() : "";

  if (!mood) {
    return NextResponse.json(
      { error: "今の気分を入力してください。" },
      { status: 400 },
    );
  }
  if (mood.length > MAX_MOOD_LENGTH) {
    return NextResponse.json(
      { error: `気分は${MAX_MOOD_LENGTH}文字以内で入力してください。` },
      { status: 400 },
    );
  }

  const persona = getPersona(personaId);
  if (!persona) {
    return NextResponse.json(
      { error: "生き物の指定が正しくありません。" },
      { status: 400 },
    );
  }

  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json(
      { error: "サーバーの設定が不足しています（APIキーが未設定です）。" },
      { status: 500 },
    );
  }

  let message = "";
  try {
    const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
    const completion = await client.chat.completions.create({
      model: GROQ_MODEL,
      response_format: { type: "json_object" },
      temperature: 0.8,
      max_tokens: 256,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(mood, persona) },
      ],
    });
    message = parseMessage(completion.choices[0]?.message?.content ?? "{}");
  } catch (e) {
    console.error("Groq API error:", e);
  }

  if (!message) {
    return NextResponse.json(
      {
        error:
          "お魚がうまく言葉を見つけられませんでした。もう一度試してみてください。",
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ message, name: persona.name });
}
