import { z } from "zod";

/**
 * Saved study-session position ("resume state") for the /words module.
 * Shared by the client (WordsModule), the PUT /api/words/resume route and
 * the GET /api/words/progress response so every side validates identically.
 * Anything that does not parse cleanly is treated as "no resume".
 */

const wordN = z.number().int().min(1).max(880);

export const resumeStateSchema = z
  .object({
    id: z.string().min(1).max(40),
    title: z.string().min(1).max(120),
    subtitle: z.string().max(200),
    base: z.array(wordN).max(880),
    groups: z
      .array(
        z.object({
          label: z.string().min(1).max(60),
          ns: z.array(wordN).min(1).max(880)
        })
      )
      .max(60)
      .optional(),
    queue: z.array(wordN).min(1).max(880),
    index: z.number().int().min(0),
    mode: z.enum(["en2zh", "zh2en"]),
    // Pace mode the session was in; older saved states predate it and read as "fast".
    pace: z.enum(["fast", "normal"]).default("fast"),
    shuffled: z.boolean(),
    groupIdx: z.number().int().min(-1).max(60)
  })
  .superRefine((state, ctx) => {
    if (state.index >= state.queue.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["index"],
        message: "index out of queue bounds"
      });
    }
    if (state.groups && state.groupIdx >= state.groups.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["groupIdx"],
        message: "groupIdx out of groups bounds"
      });
    }
  });

export type ResumeState = z.infer<typeof resumeStateSchema>;

/** Parse an unknown value into a valid ResumeState, or null when absent/malformed. */
export function parseResumeState(value: unknown): ResumeState | null {
  if (value === null || value === undefined) return null;
  const parsed = resumeStateSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
