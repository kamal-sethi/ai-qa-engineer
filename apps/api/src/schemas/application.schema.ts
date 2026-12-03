import { z } from "zod";
import { parseAndValidateUrlString } from "../utils/urlSecurity.js";

export const createApplicationSchema = z.object({
  name: z
    .string({ error: "Application name is required" })
    .trim()
    .min(1, "Application name is required")
    .max(120, "Application name must be at most 120 characters"),
  url: z
    .string({ error: "Application URL is required" })
    .trim()
    .min(1, "Application URL is required")
    .superRefine((value, ctx) => {
      try {
        parseAndValidateUrlString(value);
      } catch (err) {
        ctx.addIssue({
          code: "custom",
          message: err instanceof Error ? err.message : "Invalid URL",
        });
      }
    }),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
