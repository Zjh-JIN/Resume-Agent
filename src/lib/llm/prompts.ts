import type { AnalyzeInput, AnalyzeResult } from "@/lib/schema/resume";

export function buildAnalyzePrompt(input: AnalyzeInput): string {
  return `
你是招聘与简历优化专家。请根据以下岗位和候选人信息，输出严格 JSON（不要 markdown）：

{
  "jobSpec": {
    "jobTitle": "string",
    "company": "string?",
    "jdText": "string",
    "requiredSkills": ["string"],
    "niceToHaveSkills": ["string"]
  },
  "userProfile": {
    "basicInfo": {"name":"string","contact":"string","location":"string?"},
    "rawText": "string",
    "skills": [{"name":"string","level":"known|learn_1_4w|learn_4w_plus","evidence":"string?"}]
  },
  "matchSummary": {
    "mustHaveCoveragePct": 0-100 number,
    "topMatchedSkills": ["string"],
    "notes": ["string"]
  }
}

要求：
1) requiredSkills 必须尽量来自 JD 原文；
2) mustHaveCoveragePct 要与 requiredSkills 和候选人已知能力一致；
3) notes 至少 2 条，简短可解释；
4) 只输出 JSON，不要任何额外文字。

岗位标题: ${input.jobTitle}
公司: ${input.company ?? ""}
JD:
${input.jdText}

候选人基本信息:
${JSON.stringify(input.userBasicInfo)}

候选人原始经历文本:
${input.userRawText}

候选人技能(可为空):
${JSON.stringify(input.userSkills)}
`.trim();
}

export function buildGeneratePrompt(params: {
  analysis: AnalyzeResult;
}): string {
  const { analysis } = params;
  return `
你是中文简历生成与排版优化专家。请基于已分析数据，一次性输出 4 份简历 JSON（仅 JSON，无 markdown）。

变体约束：
1) conservative：只能使用 level=known 的技能和证据
2) robust：可使用 known + learn_1_4w，措辞保守，强调学习计划
3) aggressive：可使用 known + learn_1_4w + learn_4w_plus，措辞偏成长路径但不虚构经历
4) minimal：满足 JD 要求的最小技能与最小信息，内容精简

输出结构（严格）：
{
  "matchSummary": {...},
  "resumes": {
    "conservative": ResumeData,
    "robust": ResumeData,
    "aggressive": ResumeData,
    "minimal": ResumeData
  }
}

ResumeData 关键要求：
- 必填 candidate/skills/experience
- density 只能 regular|compact|extracompact
- 每个 bullet 用中文，1-2 行可读
- priority 1-10，越高越重要
- layout.density 要结合匹配度决定，匹配低时可更紧凑
- 禁止杜撰公司、学历、项目、结果数字；不确定可写“参与/协助”

已分析数据:
${JSON.stringify(analysis)}
`.trim();
}
