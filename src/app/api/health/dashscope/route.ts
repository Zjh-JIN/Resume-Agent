import { NextResponse } from "next/server";
import { dashscopeChatCompletion } from "@/lib/llm/dashscope";

export async function GET() {
  try {
    const result = await dashscopeChatCompletion({
      model: "qwen3.5-plus",
      temperature: 0,
      maxTokens: 16,
      messages: [
        { role: "system", content: "你是健康检查助手，只回复 pong。" },
        { role: "user", content: "ping" },
      ],
    });

    return NextResponse.json({
      ok: true,
      model: "qwen3.5-plus",
      reply: result.content,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "health check failed";
    return NextResponse.json(
      {
        ok: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

