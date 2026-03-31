import { z } from "zod";

export const skillLevelSchema = z.enum(["known", "learn_1_4w", "learn_4w_plus"]);
export const densitySchema = z.enum(["regular", "compact", "extracompact"]);

export const jobSpecSchema = z.object({
  jobTitle: z.string().min(1),
  company: z.string().optional(),
  jdText: z.string().min(1),
  requiredSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
});

export const userSkillSchema = z.object({
  name: z.string().min(1),
  level: skillLevelSchema,
  evidence: z.string().optional(),
});

export const userProfileSchema = z.object({
  basicInfo: z.object({
    name: z.string().min(1),
    contact: z.string().min(1),
    location: z.string().optional(),
  }),
  rawText: z.string().min(1),
  skills: z.array(userSkillSchema).default([]),
});

const candidateSchema = z.object({
  name: z.string().min(1),
  contact: z.string().min(1),
  location: z.string().optional(),
});

const bulletSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  density: densitySchema,
  priority: z.number().int().min(1).max(10),
  bullets: z.array(z.string().min(1)),
});

const skillsSectionSchema = z.object({
  title: z.string().min(1),
  density: densitySchema,
  skills: z.array(
    z.object({
      name: z.string().min(1),
      level: skillLevelSchema,
      evidence: z.string().optional(),
      matched: z.boolean().optional(),
    })
  ),
});

const experienceSchema = z.object({
  title: z.string().min(1),
  density: densitySchema,
  priority: z.number().int().min(1).max(10),
  items: z.array(
    z.object({
      company: z.string().min(1),
      role: z.string().min(1),
      duration: z.string().min(1),
      location: z.string().optional(),
      bullets: z.array(z.string().min(1)),
      matchedBullets: z.array(z.string()).optional(),
    })
  ),
});

const projectSchema = z.object({
  title: z.string().min(1),
  density: densitySchema,
  priority: z.number().int().min(1).max(10),
  items: z.array(
    z.object({
      name: z.string().min(1),
      duration: z.string().optional(),
      summary: z.string().optional(),
      bullets: z.array(z.string().min(1)),
    })
  ),
});

const educationSchema = z.object({
  title: z.string().min(1),
  density: densitySchema,
  priority: z.number().int().min(1).max(10),
  items: z.array(
    z.object({
      school: z.string().min(1),
      degree: z.string().optional(),
      duration: z.string().optional(),
      details: z.string().optional(),
    })
  ),
});

export const resumeDataSchema = z.object({
  candidate: candidateSchema,
  summary: bulletSectionSchema.optional(),
  skills: skillsSectionSchema,
  experience: experienceSchema,
  projects: projectSchema.optional(),
  education: educationSchema.optional(),
  layout: z
    .object({
      density: densitySchema,
      maxBulletsPerSection: z.number().int().min(2).max(8).optional(),
    })
    .optional(),
});

export const matchSummarySchema = z.object({
  mustHaveCoveragePct: z.number().min(0).max(100),
  topMatchedSkills: z.array(z.string()),
  notes: z.array(z.string()),
});

export const resumeBundleSchema = z.object({
  matchSummary: matchSummarySchema,
  resumes: z.object({
    conservative: resumeDataSchema,
    robust: resumeDataSchema,
    aggressive: resumeDataSchema,
    minimal: resumeDataSchema,
  }),
});

export const analyzeInputSchema = z.object({
  jobTitle: z.string().min(1),
  company: z.string().optional(),
  jdText: z.string().min(1),
  userBasicInfo: z.object({
    name: z.string().min(1),
    contact: z.string().min(1),
    location: z.string().optional(),
  }),
  userRawText: z.string().min(1),
  userSkills: z
    .array(
      z.object({
        name: z.string().min(1),
        level: skillLevelSchema,
        evidence: z.string().optional(),
      })
    )
    .default([]),
});

export const analyzeResultSchema = z.object({
  jobSpec: jobSpecSchema,
  userProfile: userProfileSchema,
  matchSummary: matchSummarySchema,
});

export type AnalyzeInput = z.infer<typeof analyzeInputSchema>;
export type AnalyzeResult = z.infer<typeof analyzeResultSchema>;
export type ResumeBundle = z.infer<typeof resumeBundleSchema>;
