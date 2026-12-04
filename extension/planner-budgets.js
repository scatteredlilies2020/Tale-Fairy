import { plannerContextLimit } from './planner-capacity.js?context-guard=1&concise-prompts=1&portable-frame=1&horizon-links=3&planner-depth=1';

// One resolver sizes every Tale Fairy planner request. The planner's context
// window and the chosen depth are the only inputs. Each Advanced override
// replaces exactly one derived quantity and never caps another setting.
// A stored 0 means automatic, the convention Continuity Memory already uses.
export const PLANNING_DEPTHS = Object.freeze({ light: 0.75, balanced: 1, thorough: 1.5 });
const DEFAULT_DEPTH = 'balanced';
const MAX_PLANNER_INPUT = 30000;
const INPUT_FLOOR = 6000;
// Balanced shares keep the previous request sizes at the default 32,768-token
// window. Smaller planners shrink. Very large windows stop at these ceilings,
// so an automatic window never multiplies cost; the depth dial still scales.
const PASS_SHARES = Object.freeze({ input: [0.3, 10000], rebuild: [0.4, 13000] });
const MEMORY_SHARE = 0.1, MEMORY_RANGE = [1000, 2400];
// A fresh plan writes more than a routine review; future cards stay in proportion.
const RESPONSE_TARGETS = Object.freeze({ review: 900, setupPerReview: 1400 / 900, futureCardsPerReview: 6 });
// The writer packet spends the writing model's context, so depth never scales it.
const WRITER_TARGET = 2400;

const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const tens = value => Math.round(value / 10) * 10;
const override = value => {
    const number = Math.floor(Number(value));
    return Number.isFinite(number) && number > 0 ? number : 0;
};

export function normalizePlanningDepth(value) {
    return Object.hasOwn(PLANNING_DEPTHS, value) ? value : DEFAULT_DEPTH;
}

export function resolvePlannerBudgets(settings = {}, { providerContext } = {}) {
    const depth = normalizePlanningDepth(settings.planningDepth), scale = PLANNING_DEPTHS[depth];
    const contextTokens = plannerContextLimit(settings.plannerContextTokens, providerContext);
    const sized = ([share, ceiling]) => tens(clamp(contextTokens * share, INPUT_FLOOR, ceiling) * scale);
    const inputOverride = override(settings.plannerInputTokens);
    const response = override(settings.plannerResponseTokens) || tens(RESPONSE_TARGETS.review * scale);
    const input = inputOverride || Math.min(MAX_PLANNER_INPUT, sized(PASS_SHARES.input));
    return {
        depth, contextTokens, input,
        // A Full rebuild and a chat's first preparation read more of the story.
        rebuildInput: inputOverride || Math.min(MAX_PLANNER_INPUT, sized(PASS_SHARES.rebuild)),
        memory: override(settings.memoryContextTokens)
            || clamp(tens(input * MEMORY_SHARE), Math.min(MEMORY_RANGE[0], input), MEMORY_RANGE[1]),
        response: { review: response, setup: Math.round(response * RESPONSE_TARGETS.setupPerReview),
            futureCard: Math.max(1, Math.round(response / RESPONSE_TARGETS.futureCardsPerReview)) },
        writer: override(settings.writerContextTokens) || WRITER_TARGET,
    };
}

// Tiered reader for chats still awaiting the retired world-notebook planner. It
// draws from the same resolver, so depth and overrides apply there too.
export function plannerBudgets(settings = {}, { bootstrapScan = false, fullContextPass = false, providerContext } = {}) {
    const resolved = resolvePlannerBudgets(settings, { providerContext });
    const tier = bootstrapScan ? 'rebuild' : fullContextPass ? 'review' : 'routine';
    const input = bootstrapScan ? resolved.rebuildInput : fullContextPass ? resolved.input : tens(resolved.input * 0.6);
    return { tier, input, recent: Math.min(12000, Math.round(input / 2)),
        summary: Math.min(resolved.memory, bootstrapScan ? 8000 : fullContextPass ? 2400 : 1200) };
}
