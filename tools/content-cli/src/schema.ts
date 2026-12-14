import { conceptSchema, courseSchema } from '@proginone/content-schema';
import { z } from 'zod';

/**
 * This repository's language kit on top of the common content schemas (D-092). The common
 * schemas leave language-specific values open; here they are narrowed or added. Always extend the
 * common schema; never redefine it. Phase 0 serves modern JavaScript only.
 */

/** Course languages this repository serves. React/Next.js join in later phases. */
export const COURSE_LANGUAGES = ['javascript'] as const;
export type CourseLanguage = (typeof COURSE_LANGUAGES)[number];

/** courses/<course>/course.yaml */
export const reactNextCourseSchema = courseSchema.extend({
  language: z.enum(COURSE_LANGUAGES),
});
export type ReactNextCourseSource = z.infer<typeof reactNextCourseSchema>;

/** One entry of content/concepts/<lang>.yaml, with the MDN reference path. */
export const reactNextConceptSchema = conceptSchema.extend({
  /** MDN path, e.g. `Web/JavaScript/Reference/Statements/return`; built into `concepts.doc_url`. */
  mdn: z
    .string()
    .regex(/^Web\/[\w./-]+$/)
    .optional(),
});
export type ReactNextConceptSource = z.infer<typeof reactNextConceptSchema>;
export const reactNextConceptsFileSchema = z.array(reactNextConceptSchema);

/**
 * The reference document URL stored in content.db `concepts.doc_url`. The parameter stays open so
 * the common tooling can hand in any concept shape (`ContentLanguageKit.docUrlOf`).
 */
export const docUrlOf = (concept: Record<string, unknown>): string | null => {
  const mdn = concept['mdn'];
  return typeof mdn === 'string' ? `https://developer.mozilla.org/ko/docs/${mdn}` : null;
};
