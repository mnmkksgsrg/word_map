import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const { word } = await request.json();
    if (!word) return NextResponse.json({ error: "No word" }, { status: 400 });

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
      単語「${word}」を、意味の広がり（多義性）に基づいた銀河マップとして分析し、JSONでのみ回答してください。
      
      【分析ルール】
      1. 「${word}」の主要な意味グループを最大4つ特定し、簡潔に命名してください。
      2. 各グループに属する類語を10個ずつ（合計最大40個）抽出してください。
      3. 各類語に以下を付与：
         - score: 「${word}」との代替可能性（0:遠い 〜 100:ほぼ同じ）
         - register: [文語, 口語, 共通, ビジネス, 詩的, 俗語, 古語] から選択
      
      【出力形式】
      {
        "word": "${word}",
        "categories": [
          {"id": 1, "label": "意味1の名前", "desc": "この範囲の意味の定義"},
          ...
        ],
        "synonyms": [
          {"word": "類語", "category": "意味1の名前", "score": 85, "register": "文語"},
          ...
        ]
      }
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON Parse Error");
    
    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
