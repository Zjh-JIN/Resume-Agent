export type SkillLevel = "known" | "learn_1_4w" | "learn_4w_plus";

export type ResumeCandidate = {
  name: string;
  contact: string;
  location?: string;
};

export type ResumeDensity = "regular" | "compact" | "extracompact";

export type ResumeSkillsSection = {
  title: string;
  density: ResumeDensity;
  // skills will be rendered in 2 columns and/or grouped.
  skills: Array<{
    name: string;
    level: SkillLevel;
    evidence?: string;
    matched?: boolean;
  }>;
};

export type ResumeTextSection = {
  id: string; // stable id for rendering/truncation
  title: string;
  density: ResumeDensity;
  priority: number; // higher means more important
  bullets: string[];
};

export type ResumeExperienceSection = {
  title: string;
  density: ResumeDensity;
  priority: number;
  items: Array<{
    company: string;
    role: string;
    duration: string;
    location?: string;
    bullets: string[];
    // 供匹配度/证据选择：哪些 bullet 更贴合岗位
    matchedBullets?: string[];
  }>;
};

export type ResumeProjectSection = {
  title: string;
  density: ResumeDensity;
  priority: number;
  items: Array<{
    name: string;
    duration?: string;
    summary?: string;
    bullets: string[];
  }>;
};

export type ResumeEducationSection = {
  title: string;
  density: ResumeDensity;
  priority: number;
  items: Array<{
    school: string;
    degree?: string;
    duration?: string;
    details?: string;
  }>;
};

export type ResumeData = {
  candidate: ResumeCandidate;
  // summary / highlights 等文本模块
  summary?: ResumeTextSection;
  skills: ResumeSkillsSection;
  experience: ResumeExperienceSection;
  projects?: ResumeProjectSection;
  education?: ResumeEducationSection;
  // 帮助 layoutEngine 做裁剪策略（可选）
  layout?: {
    density: ResumeDensity;
    maxBulletsPerSection?: number;
  };
};

export type MatchSummary = {
  mustHaveCoveragePct: number; // 0-100
  topMatchedSkills: string[];
  // 用于前端展示，帮助解释为什么这样排
  notes: string[];
};

export type ResumeBundle = {
  matchSummary: MatchSummary;
  resumes: {
    conservative: ResumeData;
    robust: ResumeData;
    aggressive: ResumeData;
    minimal: ResumeData;
  };
};

