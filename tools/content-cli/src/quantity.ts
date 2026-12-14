/**
 * Phase 0 content quantity settings. The counting and rule code are common
 * (`@proginone/content-kit` quantity.ts); Phase 0 has one small modern-JavaScript unit, so the
 * targets are provisional and every rule is a warning. Phase 2 tightens them to the product
 * targets (D-007).
 */
import type {
  ConceptSource,
  CourseSource,
  ExerciseSource,
  LessonSource,
} from '@proginone/content-schema';
import type {
  QuantityCategory,
  QuantityLanguageKit,
  QuantityLevel,
  QuantityRange,
  QuantityRule,
} from '@proginone/content-kit';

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

/** Provisional Phase 0 practice items per unit. Phase 2 uses the product targets. */
export const UNIT_RANGES = {
  js: { core: { min: 4, max: 8 }, standard: { min: 4, max: 8 }, minor: { min: 4, max: 8 } },
} as const satisfies Record<'js', Record<LessonSource['importance'], QuantityRange>>;

const CONCEPT_MINIMUMS = {
  js: { core: 1, standard: 1, minor: 1 },
} as const satisfies Record<'js', Record<ConceptSource['importance'], number>>;

const ALL_CATEGORIES: QuantityRange = { min: 0, max: 1 };
const CATEGORY_TARGETS: Record<'js', Record<QuantityCategory, QuantityRange>> = {
  js: {
    concept: ALL_CATEGORIES,
    code: ALL_CATEGORIES,
    debug: ALL_CATEGORIES,
    implement: ALL_CATEGORIES,
    apply: ALL_CATEGORIES,
  },
};

const WARNING: Record<QuantityRule, QuantityLevel> = {
  'unit-count': 'warning',
  'unit-count-over': 'warning',
  'concept-min': 'warning',
  'type-mix': 'warning',
  'type-diversity': 'warning',
  'assessment-coverage': 'warning',
};

/** Phase 0 quantity and type-mix settings (`ContentLanguageKit.quantity`). */
export const reactNextQuantity: QuantityLanguageKit = {
  familyOf: (_course: CourseSource) => 'js',
  categoryOf,
  unitRanges: UNIT_RANGES,
  conceptMinimums: CONCEPT_MINIMUMS,
  categoryTargets: CATEGORY_TARGETS,
  levels: { js: WARNING },
  familyLabel: () => 'JavaScript',
  assessmentRange: () => null,
  exemptFromDiversity: () => true,
};
