"use client";

import { useState } from "react";
import ResumePreview from "@/components/ResumePreview";
import type { ResumeBundle } from "@/lib/schema/resume";

type SkillRow = {
  name: string;
  level: "known" | "learn_1_4w" | "learn_4w_plus";
  evidence: string;
};

const defaultSkills: SkillRow[] = [
  { name: "TypeScript", level: "known", evidence: "2年项目使用经验" },
  { name: "React", level: "known", evidence: "独立负责中后台页面开发" },
  { name: "Node.js", level: "learn_1_4w", evidence: "已有基础，可快速补齐" },
  { name: "Kubernetes", level: "learn_4w_plus", evidence: "仅了解概念与基础操作" },
];

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bundle, setBundle] = useState<ResumeBundle | null>(null);

  const [jobTitle, setJobTitle] = useState("前端开发工程师");
  const [company, setCompany] = useState("某互联网公司");
  const [jdText, setJdText] = useState("");
  const [name, setName] = useState("张三");
  const [contact, setContact] = useState("zhangsan@email.com | 13800001111");
  const [location, setLocation] = useState("上海");
  const [userRawText, setUserRawText] = useState("");
  const [skills, setSkills] = useState<SkillRow[]>(defaultSkills);

  async function handleGenerate() {
    setError("");
    setBundle(null);
    setLoading(true);

    try {
      const resp = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobTitle,
          company,
          jdText,
          userBasicInfo: { name, contact, location },
          userRawText,
          userSkills: skills,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error ?? "生成失败");
      }
      setBundle(data as ResumeBundle);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "请求失败";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="pageWrap">
      <main className="mainWrap">
        <h1 className="text-2xl font-bold">Resume Agent 原型（Qwen 3.5 Plus）</h1>
        <p className="text-sm text-zinc-600">
          输入岗位与候选人信息，自动生成 4 份不同策略简历，并按内容密度动态排版。
        </p>

        <section className="panel">
          <h2 className="panelTitle">输入信息</h2>

          <div className="grid2">
            <label className="field">
              <span>岗位名称</span>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </label>
            <label className="field">
              <span>公司</span>
              <input value={company} onChange={(e) => setCompany(e.target.value)} />
            </label>
          </div>

          <label className="field">
            <span>JD 文本</span>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={8}
              placeholder="粘贴岗位描述..."
            />
          </label>

          <div className="grid3">
            <label className="field">
              <span>姓名</span>
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              <span>联系方式</span>
              <input value={contact} onChange={(e) => setContact(e.target.value)} />
            </label>
            <label className="field">
              <span>地点</span>
              <input value={location} onChange={(e) => setLocation(e.target.value)} />
            </label>
          </div>

          <label className="field">
            <span>候选人经历文本</span>
            <textarea
              value={userRawText}
              onChange={(e) => setUserRawText(e.target.value)}
              rows={8}
              placeholder="粘贴候选人项目/经历描述..."
            />
          </label>

          <div className="field">
            <span>技能清单（掌握周期）</span>
            <div className="skillEditor">
              {skills.map((s, idx) => (
                <div key={idx} className="skillRow">
                  <input
                    value={s.name}
                    onChange={(e) => {
                      const next = [...skills];
                      next[idx].name = e.target.value;
                      setSkills(next);
                    }}
                    placeholder="技能名"
                  />
                  <select
                    value={s.level}
                    onChange={(e) => {
                      const next = [...skills];
                      next[idx].level = e.target.value as SkillRow["level"];
                      setSkills(next);
                    }}
                  >
                    <option value="known">已会</option>
                    <option value="learn_1_4w">1-4周可学</option>
                    <option value="learn_4w_plus">4周以上可学</option>
                  </select>
                  <input
                    value={s.evidence}
                    onChange={(e) => {
                      const next = [...skills];
                      next[idx].evidence = e.target.value;
                      setSkills(next);
                    }}
                    placeholder="证据/说明"
                  />
                </div>
              ))}
            </div>
          </div>

          <button className="primaryBtn" onClick={handleGenerate} disabled={loading}>
            {loading ? "生成中..." : "生成4份简历"}
          </button>
          <p className="text-xs text-zinc-500">
            可先访问 <code>/api/health/dashscope</code> 检查模型连通性，再点击生成。
          </p>
          {error ? <p className="errorText">{error}</p> : null}
        </section>

        {bundle ? (
          <>
            <section className="panel">
              <h2 className="panelTitle">匹配摘要</h2>
              <div className="text-sm">
                必选技能覆盖率：{bundle.matchSummary.mustHaveCoveragePct}%
              </div>
              <div className="text-sm">
                Top 匹配技能：{bundle.matchSummary.topMatchedSkills.join("、")}
              </div>
              <ul className="list-disc pl-5 text-sm text-zinc-700">
                {bundle.matchSummary.notes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <h2 className="panelTitle">四种策略简历预览（HTML）</h2>
              <div className="resumeGrid">
                <ResumePreview
                  variantLabel="保守简历（仅已会）"
                  resume={bundle.resumes.conservative}
                />
                <ResumePreview
                  variantLabel="稳健简历（已会 + 1-4周）"
                  resume={bundle.resumes.robust}
                />
                <ResumePreview
                  variantLabel="激进简历（含4周+）"
                  resume={bundle.resumes.aggressive}
                />
                <ResumePreview
                  variantLabel="最小模范简历（满足JD）"
                  resume={bundle.resumes.minimal}
                />
              </div>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}
