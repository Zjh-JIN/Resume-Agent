export type WorkflowStep = 
  | "analyzing_jd"
  | "extracting_skills"
  | "matching_profile"
  | "generating_resumes"
  | "completed";

export type WorkflowStatus = {
  currentStep: WorkflowStep;
  progress: number;
  message: string;
};

export const WORKFLOW_STEPS: Record<WorkflowStep, string> = {
  analyzing_jd: "分析岗位需求",
  extracting_skills: "提取技能要求",
  matching_profile: "匹配候选人信息",
  generating_resumes: "生成简历",
  completed: "完成",
};
