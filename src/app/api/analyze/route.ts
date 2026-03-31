import { NextResponse } from "next/server";
import { dashscopeChatCompletion, parseLLMJson } from "@/lib/llm/dashscope";
import { buildAnalyzePrompt } from "@/lib/llm/prompts";
import {
  analyzeInputSchema,
  analyzeResultSchema,
  type AnalyzeInput,
} from "@/lib/schema/resume";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsedInput = analyzeInputSchema.parse(body) as AnalyzeInput;

    const result = await dashscopeChatCompletion({
      model: "qwen3.5-plus",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: "你是结构化信息抽取助手，只输出 JSON。",
        },
        {
          role: "user",
          content: buildAnalyzePrompt(parsedInput),
        },
      ],
    });

    const data = parseLLMJson<unknown>(result.content);
    const validated = analyzeResultSchema.parse(data);
    return NextResponse.json(validated);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "analyze failed";
    const status =
      message.includes("DashScope network error") ||
      message.includes("DashScope request failed")
        ? 502
        : 400;
    return NextResponse.json(
      {
        error: message,
      },
      { status }
    );
  }
}

