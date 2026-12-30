import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI belum dikonfigurasi. Pemilik website perlu menambahkan OPENAI_API_KEY di Environment Variables Vercel." },
      { status: 503 }
    );
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
    return NextResponse.json({ error: "Percakapan tidak valid atau terlalu panjang." }, { status: 400 });
  }

  const safeMessages = messages.map((message) => {
    if (!message || !["user", "assistant"].includes(message.role) || typeof message.content !== "string") {
      return null;
    }
    return { role: message.role, content: message.content.slice(0, 6000) };
  });

  if (safeMessages.some((message) => message === null)) {
    return NextResponse.json({ error: "Ada pesan yang tidak valid." }, { status: 400 });
  }

  if (!safeMessages.some((message) => message?.role === "user")) {
    return NextResponse.json({ error: "Kirim pesan terlebih dahulu." }, { status: 400 });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content:
              "Kamu adalah VORTEX AI, asisten digital yang ramah, cerdas, dan membantu. Jawab terutama dalam Bahasa Indonesia kecuali pengguna meminta bahasa lain. Berikan jawaban yang jelas, jujur, aman, dan praktis. Jangan mengaku telah melakukan tindakan di luar chat. Jika tidak tahu, katakan dengan jujur.",
          },
          ...safeMessages,
        ],
        temperature: 0.7,
        max_tokens: 1200,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || "Layanan AI sedang tidak tersedia.";
      return NextResponse.json({ error: message }, { status: response.status === 429 ? 429 : 502 });
    }

    const answer = data?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return NextResponse.json({ error: "AI belum memberikan jawaban. Coba lagi." }, { status: 502 });
    }

    return NextResponse.json({ answer: answer.trim() });
  } catch {
    return NextResponse.json({ error: "Tidak dapat terhubung ke layanan AI. Periksa koneksi lalu coba lagi." }, { status: 502 });
  }
}
