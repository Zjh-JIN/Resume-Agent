import { NextResponse } from "next/server";
import { dashscopeChatCompletion, parseLLMJson } from "@/lib/llm/dashscope";
import { z } from "zod";

const inputSchema = z.object({
  jdText: z.string().min(1),
  userRawText: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { jdText, userRawText } = inputSchema.parse(body);

    const result = await dashscopeChatCompletion({
      model: "qwen3.5-plus",
      temperature: 0.3,
      messages: [
        { role: "system", content: "你是技能分析助手，只输出 JSON。" },
        {
          role: "user",
          content: `
根据JD和候选人信息，输出技能建议JSON（不要markdown）：

{
  "skills": [
    {"name": "技能名", "level": "known|learn_1_4w|learn_4w_plus", "evidence": "说明"}
  ]
}

要求：
1) 从JD提取关键技能
2) 根据候选人经历判断level
3) evidence简短说明

JD:
${jdText}

候选人经历:
${userRawText}
`.trim(),
        },
      ],
    });

    const data = parseLLMJson<unknown>(result.content);
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "分析失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
