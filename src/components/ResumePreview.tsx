"use client";

import React, { useMemo } from "react";
import type { ResumeData, ResumeDensity, ResumeTextSection } from "@/lib/resume/types";

function densityClass(density: ResumeDensity | undefined) {
  switch (density) {
    case "compact":
      return "density-compact";
    case "extracompact":
      return "density-extracompact";
    case "regular":
    default:
      return "density-regular";
  }
}

function shrinkOnce(resume: ResumeData): ResumeData {
  const next: ResumeData = JSON.parse(JSON.stringify(resume));

  // 1) 技能列表裁剪
  const maxSkills = 14;
  if (next.skills.skills.length > maxSkills) {
    next.skills.skills = next.skills.skills.slice(0, maxSkills);
    return next;
  }

  // 2) 摘要裁剪
  if (next.summary?.bullets?.length) {
    if (next.summary.bullets.length > 2) {
      next.summary.bullets = next.summary.bullets.slice(
        0,
        next.summary.bullets.length - 1
      );
      return next;
    }
  }

  // 3) 经历 bullet 裁剪
  if (next.experience.items?.length) {
    const lastItemIdx = next.experience.items.length - 1;
    const bullets = next.experience.items[lastItemIdx].bullets ?? [];
    if (bullets.length > 0) {
      next.experience.items[lastItemIdx].bullets = bullets.slice(0, bullets.length - 1);
      return next;
    }
  }

  // 4) 项目 bullet 裁剪
  if (next.projects?.items?.length) {
    const lastItemIdx = next.projects.items.length - 1;
    const bullets = next.projects.items[lastItemIdx].bullets ?? [];
    if (bullets.length > 0) {
      next.projects.items[lastItemIdx].bullets = bullets.slice(0, bullets.length - 1);
      return next;
    }
  }

  return next;
}

function estimateWeight(resume: ResumeData): number {
  const summaryBullets = resume.summary?.bullets.length ?? 0;
  const skillsCount = resume.skills.skills.length;
  const expBullets = resume.experience.items.reduce((sum, item) => sum + item.bullets.length, 0);
  const projBullets =
    resume.projects?.items.reduce((sum, item) => sum + item.bullets.length, 0) ?? 0;
  const eduCount = resume.education?.items.length ?? 0;

  return summaryBullets * 2 + skillsCount * 1.3 + expBullets * 3 + projBullets * 2 + eduCount;
}

function fitDraft(input: ResumeData, maxWeight = 66): ResumeData {
  let draft = input;
  let guard = 0;
  while (estimateWeight(draft) > maxWeight && guard < 10) {
    draft = shrinkOnce(draft);
    guard += 1;
  }
  return draft;
}

function TextSection({ section }: { section: ResumeTextSection }) {
  return (
    <section className="resume-section">
      <div className="resume-section-title">
        {section.title}
      </div>
      <ul className="resume-bullets">
        {section.bullets.map((b, idx) => (
          <li key={idx}>{b}</li>
        ))}
      </ul>
    </section>
  );
}

export default function ResumePreview({
  variantLabel,
  resume,
}: {
  variantLabel: string;
  resume: ResumeData;
}) {
  const density = useMemo(() => resume.layout?.density ?? "regular", [resume.layout]);
  const draft = useMemo(() => fitDraft(resume), [resume]);

  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm text-zinc-600">{variantLabel}</div>
      <div className={`a4 ${densityClass(density)}`}>
        <div className="a4Content">
          <header className="resume-header">
            <div className="resume-name">{draft.candidate.name}</div>
            <div className="resume-contact">{draft.candidate.contact}</div>
          </header>

          {draft.summary ? <TextSection section={draft.summary} /> : null}

          <section className="resume-section">
            <div className="resume-section-title">{draft.skills.title}</div>
            <div className="skills-grid">
              {draft.skills.skills.map((s, idx) => (
                <div key={idx} className="skill-item">
                  <span className="skill-name">{s.name}</span>
                  <span className="skill-level">
                    {s.level === "known" ? "已会" : s.level === "learn_1_4w" ? "1-4周" : "4周+"}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="resume-section">
            <div className="resume-section-title">{draft.experience.title}</div>
            <div className="resume-list">
              {draft.experience.items.map((it, idx) => (
                <div className="resume-item" key={idx}>
                  <div className="resume-item-top">
                    <div className="resume-item-main">
                      <div className="resume-item-company">{it.company}</div>
                      <div className="resume-item-role">{it.role}</div>
                    </div>
                    <div className="resume-item-duration">{it.duration}</div>
                  </div>
                  <ul className="resume-bullets">
                    {it.bullets.map((b, bidx) => (
                      <li key={bidx}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {draft.projects ? (
            <section className="resume-section">
              <div className="resume-section-title">{draft.projects.title}</div>
              <div className="resume-list">
                {draft.projects.items.map((p, idx) => (
                  <div className="resume-item" key={idx}>
                    <div className="resume-item-top">
                      <div className="resume-item-main">
                        <div className="resume-item-company">{p.name}</div>
                        {p.summary ? <div className="resume-item-role">{p.summary}</div> : null}
                      </div>
                      {p.duration ? (
                        <div className="resume-item-duration">{p.duration}</div>
                      ) : null}
                    </div>
                    <ul className="resume-bullets">
                      {p.bullets.map((b, bidx) => (
                        <li key={bidx}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {draft.education ? (
            <section className="resume-section">
              <div className="resume-section-title">{draft.education.title}</div>
              <div className="resume-list">
                {draft.education.items.map((e, idx) => (
                  <div className="resume-item" key={idx}>
                    <div className="resume-item-top">
                      <div className="resume-item-main">
                        <div className="resume-item-company">{e.school}</div>
                        {e.degree ? (
                          <div className="resume-item-role">{e.degree}</div>
                        ) : null}
                      </div>
                      {e.duration ? (
                        <div className="resume-item-duration">{e.duration}</div>
                      ) : null}
                    </div>
                    {e.details ? <div className="resume-details">{e.details}</div> : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

