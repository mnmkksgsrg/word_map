import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const { word } = await request.json();
    console.log("Analyzing word:", word); // デバッグ用

    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash", // より高速で安定したモデルに変更
      generationConfig: { responseMimeType: "application/json" } // JSONモードを明示
    });

    const prompt = `
      単語「${word}」の類義語分布分析をJSON形式で行ってください。
      
      【ルール】
      1. 用法（categories）を最大4つ。
      2. 各用法につき、類義語（synonyms）を10個。
      3. score（代替可能性）は 10〜100 の間で意図的にバラけさせること。
      4. 余計な解説は一切含めず、純粋なJSONのみを出力してください。
      
      【スキーマ】
      {
        "word": "入力単語",
        "categories": [ { "id": number, "label": "用法名", "desc": "説明" } ],
        "synonyms": [ { "word": "類語", "category": "用法名", "score": number, "register": "シーン" } ]
      }
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    try {
      // JSONモードを有効にしているので、textをそのままパース可能
      return NextResponse.json(JSON.parse(text));
    } catch (parseError) {
      console.error("JSON Parse Error. Raw text:", text); // 失敗時に中身を確認
      return NextResponse.json({ error: "Invalid response format from AI" }, { status: 500 });
    }
  } catch (error: any) {
    console.error("Gemini API Error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
