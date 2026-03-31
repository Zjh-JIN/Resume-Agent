import { NextResponse } from "next/server";
import { dashscopeChatCompletion, parseLLMJson } from "@/lib/llm/dashscope";
import { buildGeneratePrompt } from "@/lib/llm/prompts";
import {
  analyzeInputSchema,
  analyzeResultSchema,
  resumeBundleSchema,
} from "@/lib/schema/resume";

function normalizeResumeShape(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const bundle = input as Record<string, unknown>;
  const resumes = bundle.resumes as Record<string, unknown> | undefined;
  if (!resumes || typeof resumes !== "object") return input;

  const variants = ["conservative", "robust", "aggressive", "minimal"] as const;
  for (const variant of variants) {
    const rawResume = resumes[variant];
    if (!rawResume || typeof rawResume !== "object") continue;
    const resume = rawResume as Record<string, unknown>;

    if (Array.isArray(resume.skills)) {
      resume.skills = {
        title: "技能",
        density: "compact",
        skills: resume.skills,
      };
    }

    if (Array.isArray(resume.experience)) {
      resume.experience = {
        title: "工作经历",
        density: "compact",
        priority: 9,
        items: resume.experience,
      };
    }
  }

  return bundle;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = analyzeInputSchema.parse(body);

    const analyzeResult = await dashscopeChatCompletion({
      model: "qwen3.5-plus",
      temperature: 0.2,
      messages: [
        { role: "system", content: "你是结构化信息抽取助手，只输出 JSON。" },
        {
          role: "user",
          content: `
请输出 JSON（不要 markdown），结构和要求如下：
${JSON.stringify({
  jobSpec: {
    jobTitle: "string",
    company: "string?",
    jdText: "string",
    requiredSkills: ["string"],
    niceToHaveSkills: ["string"],
  },
  userProfile: {
    basicInfo: { name: "string", contact: "string", location: "string?" },
    rawText: "string",
    skills: [{ name: "string", level: "known|learn_1_4w|learn_4w_plus", evidence: "string?" }],
  },
  matchSummary: {
    mustHaveCoveragePct: 66,
    topMatchedSkills: ["string"],
    notes: ["string"],
  },
})}

输入：
${JSON.stringify(input)}
`.trim(),
        },
      ],
    });

    const analysisData = parseLLMJson<unknown>(analyzeResult.content);
    const analysis = analyzeResultSchema.parse(analysisData);

    const generated = await dashscopeChatCompletion({
      model: "qwen3.5-plus",
      temperature: 0.45,
      maxTokens: 4000,
      messages: [
        { role: "system", content: "你是简历生成助手，只输出 JSON。" },
        {
          role: "user",
          content: buildGeneratePrompt({ analysis }),
        },
      ],
    });

    let parsedBundle: unknown;
    try {
      parsedBundle = parseLLMJson<unknown>(generated.content);
    } catch {
      // 一次自修正重试
      const retry = await dashscopeChatCompletion({
        model: "qwen3.5-plus",
        temperature: 0.1,
        maxTokens: 4000,
        messages: [
          {
            role: "system",
            content: "你必须只返回合法 JSON，禁止输出 markdown 和解释。",
          },
          {
            role: "user",
            content: `修正以下输出为合法 JSON，仅返回 JSON:\n${generated.content}`,
          },
        ],
      });
      parsedBundle = parseLLMJson<unknown>(retry.content);
    }

    const normalized = normalizeResumeShape(parsedBundle);
    const bundle = resumeBundleSchema.parse(normalized);
    return NextResponse.json(bundle);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "generate failed";
    const status =
      message.includes("DashScope network error") ||
      message.includes("DashScope request failed")
        ? 502
        : 400;
    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}

