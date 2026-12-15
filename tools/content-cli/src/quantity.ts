/**
 * Content quantity settings. The counting and rule code are common
 * (`@proginone/content-kit` quantity.ts); this file holds the JavaScript, React and Next.js
 * families and the product targets (D-007, D-013, D-020).
 */
import type {
  ConceptSource,
  CourseSource,
  ExerciseSource,
  LessonSource,
} from '@proginone/content-schema';
import { ASSESSMENT_ITEM_RANGE } from '@proginone/content-kit';
import type {
  QuantityCategory,
  QuantityLanguageKit,
  QuantityLevel,
  QuantityRange,
  QuantityRule,
} from '@proginone/content-kit';

/** JavaScript units, React component units and Next.js app units. */
export type Family = 'js' | 'react' | 'next';

/** Base category of each exercise type. */
const BASE_CATEGORY: Readonly<Record<string, Exclude<QuantityCategory, 'apply'>>> = {
  mcq_single: 'concept',
  mcq_multi: 'concept',
  true_false: 'concept',
  find_false_statement: 'concept',
  predict_output: 'code',
  fill_blank: 'code',
  parsons: 'code',
  find_bug_line: 'code',
  trace_variables: 'code',
  order_execution: 'code',
  fix_bug: 'debug',
  implement_function: 'implement',
  web_task: 'implement',
};

/** Difficulty from which implementation and debugging items count as 응용 (L4+). */
export const APPLY_MIN_DIFFICULTY = 4;

const isWebDebugging = (ex: Pick<ExerciseSource, 'type'> & { spec?: ExerciseSource['spec'] }) =>
  ex.type === 'web_task' && ex.spec?.['debugging'] === true;

/** The category an exercise counts toward, or null for a type outside the table. */
export function categoryOf(
  ex: Pick<ExerciseSource, 'type' | 'difficulty'> & { spec?: ExerciseSource['spec'] },
): QuantityCategory | null {
  const base = isWebDebugging(ex) ? 'debug' : BASE_CATEGORY[ex.type];
  if (base === undefined) return null;
  if ((base === 'debug' || base === 'implement') && ex.difficulty >= APPLY_MIN_DIFFICULTY)
    return 'apply';
  return base;
}

/** Practice items per unit. */
export const UNIT_RANGES: Record<Family, Record<LessonSource['importance'], QuantityRange>> = {
  js: {
    core: { min: 20, max: 30 },
    standard: { min: 10, max: 20 },
    minor: { min: 10, max: 20 },
  },
  // React units are production-heavy: each practice item is a multi-file component task.
  react: {
    core: { min: 10, max: 16 },
    standard: { min: 8, max: 12 },
    minor: { min: 8, max: 12 },
  },
  // Next units are whole App Router projects; each practice item is a multi-file task.
  next: {
    core: { min: 10, max: 16 },
    standard: { min: 8, max: 12 },
    minor: { min: 8, max: 12 },
  },
};

/** Practice items per primary concept, by the concept's importance. */
export const CONCEPT_MINIMUMS: Record<Family, Record<ConceptSource['importance'], number>> = {
  js: { core: 6, standard: 4, minor: 3 },
  react: { core: 3, standard: 2, minor: 2 },
  next: { core: 3, standard: 2, minor: 2 },
};

/** Target share of each category (0–1); the common rule allows the product's ±10%p. */
export const CATEGORY_TARGETS: Record<Family, Record<QuantityCategory, QuantityRange>> = {
  js: {
    concept: { min: 0.25, max: 0.25 },
    code: { min: 0.25, max: 0.25 },
    debug: { min: 0.2, max: 0.2 },
    implement: { min: 0.2, max: 0.2 },
    apply: { min: 0.1, max: 0.1 },
  },
  react: {
    concept: { min: 0.25, max: 0.25 },
    code: { min: 0.125, max: 0.125 },
    debug: { min: 0.125, max: 0.125 },
    implement: { min: 0.5, max: 0.5 },
    apply: { min: 0, max: 0 },
  },
  next: {
    concept: { min: 0.25, max: 0.25 },
    code: { min: 0.125, max: 0.125 },
    debug: { min: 0.125, max: 0.125 },
    implement: { min: 0.5, max: 0.5 },
    apply: { min: 0, max: 0 },
  },
};

/**
 * Severity of each rule. Shortfalls block; over-count and assessment coverage only warn
 * (Phase 2 has no assessments yet).
 */
export const QUANTITY_LEVELS: Record<Family, Record<QuantityRule, QuantityLevel>> = {
  js: {
    'unit-count': 'error',
    'unit-count-over': 'warning',
    'concept-min': 'error',
    'type-mix': 'error',
    'type-diversity': 'error',
    'assessment-coverage': 'warning',
  },
  react: {
    'unit-count': 'error',
    'unit-count-over': 'warning',
    'concept-min': 'error',
    'type-mix': 'error',
    'type-diversity': 'error',
    'assessment-coverage': 'warning',
  },
  next: {
    'unit-count': 'error',
    'unit-count-over': 'warning',
    'concept-min': 'error',
    'type-mix': 'error',
    'type-diversity': 'error',
    'assessment-coverage': 'warning',
  },
};

/** The quantity family of a course. */
export const familyOf = (course: CourseSource): Family =>
  course.language === 'react' ? 'react' : course.language === 'next' ? 'next' : 'js';

/** This repository's quantity and type-mix settings (`ContentLanguageKit.quantity`). */
export const reactNextQuantity: QuantityLanguageKit = {
  familyOf,
  categoryOf,
  unitRanges: UNIT_RANGES,
  conceptMinimums: CONCEPT_MINIMUMS,
  categoryTargets: CATEGORY_TARGETS,
  levels: QUANTITY_LEVELS,
  familyLabel: (family) =>
    family === 'react' ? 'React' : family === 'next' ? 'Next.js' : 'JavaScript',
  assessmentRange: (course) => (familyOf(course) === 'js' ? ASSESSMENT_ITEM_RANGE : null),
  exemptFromDiversity: () => false,
};
