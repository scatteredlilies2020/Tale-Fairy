import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as schedule from '../extension/planner-scheduler.js';
import * as budgets from '../extension/planner-budgets.js';
import * as role from '../extension/injection-role.js';
import { normalizeReasoningMode } from '../extension/reasoning-policy.js';
import { futureInterval, futureCapacity } from '../extension/future-planner.js';
import { normalizePlannerContext } from '../extension/planner-capacity.js';
import { DEFAULT_RESEARCH_SETTINGS } from '../extension/research.js';
import { normalizePlannerRetryWait, PLANNER_RETRY_WAIT_MINUTES } from '../extension/planner-progress.js';

const source = readFileSync(new URL('../extension/index.js', import.meta.url), 'utf8');
function settingsHarness(stored = {}) {
    const scope = vm.createContext({ ...schedule, ...budgets, ...role, normalizeReasoningMode, normalizePlannerContext, futureInterval, futureCapacity, DEFAULT_RESEARCH_SETTINGS,
        normalizePlannerRetryWait, PLANNER_RETRY_WAIT_MINUTES,
        extension_settings: { test: structuredClone(stored) }, EXTENSION_ID: 'test' });
    for (const name of ['INJECTION_POSITIONS', 'DEFAULT_SETTINGS', 'RETIRED_SIZE_SETTINGS']) {
        vm.runInContext(source.match(new RegExp(`const ${name} = [^\\n]+`))[0], scope);
    }
    vm.runInContext('let settings = null;', scope);
    for (const name of ['normalizePlannerTemperature', 'directSettingKeys', 'getSettings']) {
        vm.runInContext(source.match(new RegExp(`function ${name}\\([^]*?^}`, 'm'))[0], scope);
    }
    return scope;
}

test('fresh installs and the former 8k and 10k defaults resolve to automatic planner sizes', () => {
    for (const stored of [{}, { contextSettingsVersion: 13, maxPromptTokens: 8000 },
        { contextSettingsVersion: 16, maxPromptTokens: 10000, summaryContextTokens: 1000, plannerContextTokens: 32768, setupOutputTokens: 1400, reviewOutputTokens: 900 }]) {
        const settings = settingsHarness(stored).getSettings();
        assert.equal(settings.contextSettingsVersion, 17);
        assert.equal(settings.planningDepth, 'balanced');
        assert.equal(settings.plannerContextTokens, 0);
        assert.equal(settings.plannerInputTokens, 0);
        assert.equal(settings.memoryContextTokens, 0);
        assert.equal(settings.plannerResponseTokens, 0);
        for (const key of ['maxPromptTokens', 'summaryContextTokens', 'setupOutputTokens', 'reviewOutputTokens', 'recentContextTokens', 'routineInputTokens', 'reviewInputTokens', 'messageTokenLimit']) {
            assert.equal(Object.hasOwn(settings, key), false, `${key} is retired`);
        }
        // Automatic sizes keep the previous request sizes at the default window.
        const resolved = budgets.resolvePlannerBudgets(settings);
        assert.equal(resolved.contextTokens, 32768);
        assert.equal(resolved.input, 9830);
        assert.equal(resolved.rebuildInput, 13000);
        assert.equal(resolved.memory, 1000);
        assert.deepEqual(resolved.response, { review: 900, setup: 1400, futureCard: 150 });
        assert.equal(resolved.writer, 2400);
    }
});

test('planner retry wait defaults to four minutes and keeps a deliberate choice within bounds across saves', () => {
    assert.equal(settingsHarness({}).getSettings().plannerRetryWaitMinutes, 4);
    for (const [stored, expected] of [[2, 2], ['7', 7], [2.6, 3], [45, 30], [1, 1], [0, 4], ['soon', 4]]) {
        const settings = settingsHarness({ plannerRetryWaitMinutes: stored }).getSettings();
        assert.equal(settings.plannerRetryWaitMinutes, expected, String(stored));
        assert.equal(settingsHarness(settings).getSettings().plannerRetryWaitMinutes, expected, 'survives being saved and reloaded');
    }
});

test('old forced immediate review settings migrate once; later choices remain deliberate', () => {
    const scope = settingsHarness({ contextSettingsVersion: 14, fullReviewInterval: 3 });
    assert.equal(scope.getSettings().fullReviewInterval, 12);
    scope.getSettings().fullReviewInterval = 4;
    assert.equal(settingsHarness(scope.getSettings()).getSettings().fullReviewInterval, 4);
    assert.equal(settingsHarness({ contextSettingsVersion: 14, fullReviewInterval: 18 }).getSettings().fullReviewInterval, 18);
});

test('deliberate input and memory sizes move to their overrides and survive reload', () => {
    const scope = settingsHarness({ contextSettingsVersion: 13, maxPromptTokens: 6000, summaryContextTokens: 500 });
    assert.equal(scope.getSettings().plannerInputTokens, 6000);
    assert.equal(scope.getSettings().memoryContextTokens, 500);
    assert.equal(Object.hasOwn(scope.getSettings(), 'maxPromptTokens'), false);
    const restored = settingsHarness(scope.getSettings()).getSettings();
    assert.equal(restored.plannerInputTokens, 6000);
    assert.equal(restored.memoryContextTokens, 500);
    // A later deliberate choice is kept as given.
    restored.plannerInputTokens = 8000;
    assert.equal(settingsHarness(restored).getSettings().plannerInputTokens, 8000);
    const resolved = budgets.resolvePlannerBudgets(restored);
    assert.equal(resolved.input, 8000);
    assert.equal(resolved.rebuildInput, 8000, 'an explicit input replaces the size of every pass');
    assert.equal(resolved.memory, 500);
    // A larger former default is preserved rather than silently reduced.
    assert.equal(settingsHarness({ contextSettingsVersion: 16, maxPromptTokens: 16000 }).getSettings().plannerInputTokens, 16000);
    // 3,500 was written by the old migration chain for every install, so it is
    // a former default; a genuinely larger memory allowance is kept.
    assert.equal(settingsHarness({ contextSettingsVersion: 16, summaryContextTokens: 3500 }).getSettings().memoryContextTokens, 0);
    assert.equal(settingsHarness({ contextSettingsVersion: 16, summaryContextTokens: 5000 }).getSettings().memoryContextTokens, 5000);
});

test('new future defaults and deliberately chosen canon/capacity settings survive reload', () => {
    const fresh = settingsHarness().getSettings();
    assert.equal(fresh.futureCanon, true); assert.equal(fresh.futureCapacity, 6);
    for (const capacity of [6, 10, 15]) {
        const saved = settingsHarness({ futureCanon: false, futureCapacity: String(capacity) }).getSettings();
        assert.equal(saved.futureCanon, false); assert.equal(saved.futureCapacity, capacity);
        assert.equal(settingsHarness(saved).getSettings().futureCapacity, capacity);
    }
    assert.equal(settingsHarness({ futureCapacity: 999 }).getSettings().futureCapacity, 999);
});

test('safer planning defaults migrate once and later deliberate choices survive', () => {
    const fresh = settingsHarness().getSettings();
    assert.equal(fresh.plannerContextTokens, 0, 'Auto');
    assert.equal(fresh.analysisReasoningMode, 'low');
    const migrated = settingsHarness({ contextSettingsVersion: 15, futureCapacity: 10, analysisReasoningMode: 'auto' }).getSettings();
    assert.equal(migrated.futureCapacity, 6);
    assert.equal(migrated.analysisReasoningMode, 'low');
    migrated.futureCapacity = 10;
    migrated.analysisReasoningMode = 'auto';
    migrated.plannerContextTokens = 65536;
    const restored = settingsHarness(migrated).getSettings();
    assert.equal(restored.futureCapacity, 10);
    assert.equal(restored.analysisReasoningMode, 'auto');
    assert.equal(restored.plannerContextTokens, 65536);
    const custom = settingsHarness({ contextSettingsVersion: 15, futureCapacity: 15, analysisReasoningMode: 'high' }).getSettings();
    assert.equal(custom.futureCapacity, 15);
    assert.equal(custom.analysisReasoningMode, 'high');
});

test('the former default window becomes Auto, which resolves to the same limit', () => {
    assert.equal(settingsHarness({ contextSettingsVersion: 16, plannerContextTokens: 32768 }).getSettings().plannerContextTokens, 0);
    assert.equal(settingsHarness({ contextSettingsVersion: 16, plannerContextTokens: 65536 }).getSettings().plannerContextTokens, 65536);
    assert.equal(settingsHarness({ plannerContextTokens: 8192 }).getSettings().plannerContextTokens, 8192);
    for (const invalid of [undefined, null, '', 'auto', -1, 0, Infinity, NaN]) assert.equal(normalizePlannerContext(invalid), 0);
    assert.equal(normalizePlannerContext('16384'), 16384);
    assert.equal(normalizePlannerContext(2048), 4096, 'a window below the minimum is raised');
    // Auto follows a smaller provider limit and never exceeds the default window.
    assert.equal(budgets.resolvePlannerBudgets({}, { providerContext: 8192 }).contextTokens, 8192);
    assert.equal(budgets.resolvePlannerBudgets({}, { providerContext: 200000 }).contextTokens, 32768);
});

test('planner sizes and review intervals are independently adjustable and survive reload', () => {
    const values = { contextSettingsVersion: 17, automaticPlanning: false, earlyReviews: true,
        planningDepth: 'thorough', plannerContextTokens: 65536, plannerInputTokens: 25000, memoryContextTokens: 5000,
        plannerResponseTokens: 1200, writerContextTokens: 8000, futureCapacity: 20, fullReviewInterval: 80, futureInterval: 500 };
    const settings = settingsHarness(values).getSettings();
    const restored = settingsHarness(settings).getSettings();
    for (const [key, value] of Object.entries(values)) assert.equal(restored[key], value, key);
    assert.equal(settingsHarness().getSettings().earlyReviews, false);
    assert.equal(settingsHarness({ planningDepth: 'unknown' }).getSettings().planningDepth, 'balanced');
});

test('depth scales every planner size, never the writer packet, and overrides replace one quantity', () => {
    const balanced = budgets.resolvePlannerBudgets({});
    const light = budgets.resolvePlannerBudgets({ planningDepth: 'light' });
    const thorough = budgets.resolvePlannerBudgets({ planningDepth: 'thorough' });
    assert.ok(light.input < balanced.input && balanced.input < thorough.input);
    assert.ok(light.rebuildInput < balanced.rebuildInput && balanced.rebuildInput < thorough.rebuildInput);
    assert.ok(light.memory <= balanced.memory && balanced.memory <= thorough.memory);
    assert.ok(light.response.review < balanced.response.review && balanced.response.review < thorough.response.review);
    assert.ok(light.rebuildInput > light.input && thorough.rebuildInput > thorough.input, 'a rebuild reads more on every depth');
    assert.deepEqual([light.writer, balanced.writer, thorough.writer], [2400, 2400, 2400]);
    // The input override replaces the size of every pass; memory follows it.
    const input = budgets.resolvePlannerBudgets({ planningDepth: 'thorough', plannerInputTokens: 8000 });
    assert.deepEqual([input.input, input.rebuildInput, input.memory], [8000, 8000, 1000]);
    assert.deepEqual(input.response, thorough.response, 'an input override leaves response targets alone');
    // The memory override changes only the memory share.
    const memory = budgets.resolvePlannerBudgets({ memoryContextTokens: 700 });
    assert.deepEqual([memory.input, memory.rebuildInput, memory.memory], [balanced.input, balanced.rebuildInput, 700]);
    assert.deepEqual(memory.response, balanced.response);
    // The response override sets a routine response and keeps the other proportions.
    const response = budgets.resolvePlannerBudgets({ plannerResponseTokens: 1200 });
    assert.deepEqual(response.response, { review: 1200, setup: 1867, futureCard: 200 });
    assert.deepEqual([response.input, response.rebuildInput, response.memory], [balanced.input, balanced.rebuildInput, balanced.memory]);
    // The writer packet is the only size that spends the writing model's context.
    assert.equal(budgets.resolvePlannerBudgets({ writerContextTokens: 8000, planningDepth: 'light' }).writer, 8000);
});

test('a smaller planner window shrinks every automatic size and an explicit size stays within it', () => {
    const small = budgets.resolvePlannerBudgets({ plannerContextTokens: 8192 });
    assert.deepEqual([small.input, small.rebuildInput, small.memory], [6000, 6000, 1000]);
    // Very large windows stop at the ceiling, the former default request size.
    const large = budgets.resolvePlannerBudgets({ plannerContextTokens: 200000 });
    assert.deepEqual([large.input, large.rebuildInput], [10000, 13000]);
    const legacy = budgets.plannerBudgets();
    assert.deepEqual(legacy, { tier: 'routine', input: 5900, recent: 2950, summary: 1000 });
    assert.deepEqual(budgets.plannerBudgets({}, { fullContextPass: true }), { tier: 'review', input: 9830, recent: 4915, summary: 1000 });
    assert.deepEqual(budgets.plannerBudgets({}, { bootstrapScan: true }), { tier: 'rebuild', input: 13000, recent: 6500, summary: 1000 });
    assert.deepEqual(budgets.plannerBudgets({ plannerInputTokens: 13000 }), { tier: 'routine', input: 7800, recent: 3900, summary: 1200 });
});
