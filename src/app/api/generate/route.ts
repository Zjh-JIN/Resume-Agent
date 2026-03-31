import { dashscopeChatCompletion, parseLLMJson } from "@/lib/llm/dashscope";
import { buildGeneratePrompt } from "@/lib/llm/prompts";
import {
  analyzeInputSchema,
  analyzeResultSchema,
  resumeBundleSchema,
} from "@/lib/schema/resume";
import type { WorkflowStatus } from "@/lib/workflow/types";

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

function sendStatus(
  controller: ReadableStreamDefaultController,
  status: WorkflowStatus
) {
  const data = `data: ${JSON.stringify({ type: "status", data: status })}\n\n`;
  controller.enqueue(new TextEncoder().encode(data));
}

function sendChunk(
  controller: ReadableStreamDefaultController,
  chunk: string
) {
  const data = `data: ${JSON.stringify({ type: "chunk", data: chunk })}\n\n`;
  controller.enqueue(new TextEncoder().encode(data));
}

function sendResult(
  controller: ReadableStreamDefaultController,
  result: unknown
) {
  const data = `data: ${JSON.stringify({ type: "result", data: result })}\n\n`;
  controller.enqueue(new TextEncoder().encode(data));
}

export async function POST(req: Request) {
  const body = await req.json();
  const input = analyzeInputSchema.parse(body);

  const stream = new ReadableStream({
    async start(controller) {
      try {
        sendStatus(controller, {
          currentStep: "analyzing_jd",
          progress: 20,
          message: "正在分析岗位需求...",
        });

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

        sendChunk(controller, "分析完成");

        const analysisData = parseLLMJson<unknown>(analyzeResult.content);
        const analysis = analyzeResultSchema.parse(analysisData);

        sendStatus(controller, {
          currentStep: "extracting_skills",
          progress: 40,
          message: "正在提取技能要求...",
        });

        sendChunk(controller, `识别到 ${analysis.jobSpec.requiredSkills.length} 项必需技能`);

        sendStatus(controller, {
          currentStep: "matching_profile",
          progress: 60,
          message: "正在匹配候选人信息...",
        });

        sendChunk(controller, `匹配度: ${analysis.matchSummary.mustHaveCoveragePct}%`);

        sendStatus(controller, {
          currentStep: "generating_resumes",
          progress: 80,
          message: "正在生成简历...",
        });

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

        sendStatus(controller, {
          currentStep: "completed",
          progress: 100,
          message: "简历生成完成！",
        });

        sendResult(controller, bundle);
        controller.close();
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "生成失败";
        const errorData = `data: ${JSON.stringify({ type: "error", data: message })}\n\n`;
        controller.enqueue(new TextEncoder().encode(errorData));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
