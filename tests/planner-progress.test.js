import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { campaignAttemptSummary, serverPlannerProgress, PLANNER_RESPONSE_TIMEOUT_MS, PLANNER_RETRY_WAIT_MINUTES, normalizePlannerRetryWait, plannerBrowserWaitMs, plannerRetryWaitMs } from '../extension/planner-progress.js';
import { futureInterval, futureCapacity } from '../extension/future-planner.js';
import { resolvePlannerBudgets } from '../extension/planner-budgets.js';

const source = readFileSync(new URL('../extension/index.js', import.meta.url), 'utf8');
test('server progress displays attempt limits, retry countdown and the failure reason', () => {
    const now = Date.now();
    assert.match(serverPlannerProgress({ status: 'processing', attempts: 2, maxAttempts: 3,
        attemptDeadlineAt: new Date(now + 65000).toISOString() }, now), /attempt 2\/3 · time limit in 1m 05s/);
    assert.match(serverPlannerProgress({ status: 'retry_wait', attempts: 1, maxAttempts: 3,
        retryAt: new Date(now + 15000).toISOString(), error: 'Request timed out' }, now), /retrying in 15s · attempt 1\/3 · Request timed out/);
    assert.doesNotMatch(serverPlannerProgress({ status: 'processing' }, now), /NaN|undefined/);
});
test('director tracker reports one story-planning request and uses a practical timeout', () => {
    assert.equal(PLANNER_RESPONSE_TIMEOUT_MS, 300000);
    const summary = campaignAttemptSummary({ status: 'complete', requestCount: 1, stages: ['director'], durationMs: 14000 });
    assert.match(summary, /14s · 1 request · story planning/);
    assert.doesNotMatch(summary, /scene selection|correction/);
});

test('retry wait is whole minutes within safe bounds; blank or malformed choices mean the four-minute default', () => {
    const { default: fallback, min, max } = PLANNER_RETRY_WAIT_MINUTES;
    assert.deepEqual([fallback, min, max], [4, 1, 30]);
    assert.equal(normalizePlannerRetryWait(undefined), fallback);
    for (const [stored, expected] of [[2, 2], ['6', 6], [2.6, 3], [1, min], [30, max], [45, max], [0, fallback], [-3, fallback], ['', fallback], [null, fallback], ['soon', fallback]]) {
        assert.equal(normalizePlannerRetryWait(stored), expected, String(stored));
    }
    assert.equal(plannerRetryWaitMs({ plannerRetryWaitMinutes: 6 }), 360000);
    assert.equal(plannerRetryWaitMs({}), fallback * 60 * 1000);
    assert.equal(plannerRetryWaitMs(undefined), fallback * 60 * 1000);
});

test('the tab keeps waiting while one silent server attempt can still finish whenever a longer retry wait is chosen', () => {
    assert.equal(plannerBrowserWaitMs(plannerRetryWaitMs({ plannerRetryWaitMinutes: 2 })), PLANNER_RESPONSE_TIMEOUT_MS);
    assert.equal(plannerBrowserWaitMs(plannerRetryWaitMs({ plannerRetryWaitMinutes: 4 })), PLANNER_RESPONSE_TIMEOUT_MS, 'the default keeps the five-minute wait');
    assert.equal(plannerBrowserWaitMs(plannerRetryWaitMs({ plannerRetryWaitMinutes: 10 })), 11 * 60 * 1000);
    assert.equal(plannerBrowserWaitMs(plannerRetryWaitMs({ plannerRetryWaitMinutes: 30 })), 31 * 60 * 1000);
    assert.equal(plannerBrowserWaitMs(NaN), PLANNER_RESPONSE_TIMEOUT_MS);
});
test('tracker distinguishes local preparation failure from provider requests and old successes', () => {
    assert.equal(campaignAttemptSummary({ status: 'started', requestCount: 0 }, true), 'Building planner context');
    assert.equal(campaignAttemptSummary({ status: 'failed', requestCount: 0, error: 'Input exceeds limit' }),
        'Last attempt: no provider request sent · Input exceeds limit');
    assert.doesNotMatch(campaignAttemptSummary({ status: 'started', requestCount: 0 }), /still be running/);
});

test('tracker distinguishes two normal stages from a correction and a partial failure', () => {
    const complete = campaignAttemptSummary({ status: 'complete', requestCount: 2, stages: ['horizon', 'scene'] });
    assert.match(complete, /2 requests · wider preparation \+ scene selection/);
    assert.doesNotMatch(complete, /correction/);
    const failure = campaignAttemptSummary({ status: 'failed', requestCount: 1, stages: ['horizon'], error: 'offline' });
    assert.match(failure, /1 request · wider preparation/);
    assert.doesNotMatch(failure, /scene selection/);
    assert.match(campaignAttemptSummary({ status: 'complete', requestCount: 3, stages: ['horizon', 'scene', 'scene'], recoveryReason: 'JSON' }), /automatic correction succeeded/);
});

test('tracker counts corrections and memory rebuild requests without a fixed ceiling', () => {
    const summary = campaignAttemptSummary({ status: 'complete', requestCount: 5,
        stages: ['horizon', 'scene', 'horizon', 'scene', 'scene'], evidenceRestarts: 1, recoveryReason: 'JSON' });
    assert.match(summary, /5 requests · wider preparation \+ scene selection/);
    assert.match(summary, /memory refresh incorporated · automatic correction succeeded/);
    assert.match(campaignAttemptSummary({ status: 'failed', requestCount: 4, recoveryReason: 'JSON' }),
        /4 requests · automatic correction attempted/);
});
function install(scope, names) {
    for (const name of names) vm.runInContext(source.match(new RegExp(`function ${name}\\([^]*?^}`, 'm'))[0], scope);
}

test('campaign timer ticks, keeps total elapsed across stages and stops on completion or invalidation', () => {
    let now = 1000, tick;
    const status = {};
    const buttons = new Map();
    const root = { querySelector: selector => selector.includes('analysis-status') ? status
        : { toggleAttribute: (_name, disabled) => buttons.set(selector, disabled) } };
    const scope = vm.createContext({ Date: { now: () => now }, EXTENSION_ID: 'test', futureHost: null,
        document: { querySelector: () => root }, analysisPhaseTimer: null, analysisRunId: 1, analysisStopSequence: 0,
        campaignHostWork: { chatId: 'chat', stopSequence: 0, runId: 1, startedAt: now },
        currentContext: () => ({ getCurrentChatId: () => 'chat' }),
        setInterval: callback => { tick = callback; return 1; }, clearInterval: () => { tick = null; } });
    install(scope, ['elapsedLabel', 'clearAnalysisPhase', 'renderAnalysisActivity', 'showAnalysisPhase', 'showCampaignPhase']);
    scope.showCampaignPhase('Building planner context');
    now += 65000;
    tick();
    assert.match(status.textContent, /1m 05s$/);
    scope.showCampaignPhase('Waiting for planner response');
    assert.match(status.textContent, /Waiting for planner response · 1m 05s$/);
    assert.equal(buttons.get('[data-action="stop"]'), false);
    scope.renderAnalysisActivity('Saved', false);
    assert.equal(tick, null);
    assert.equal(buttons.get('[data-action="stop"]'), true);
    scope.showCampaignPhase('Checking planning cadence');
    scope.renderAnalysisActivity('Server planner running · attempt 1', true);
    assert.equal(tick, null, 'server progress cancels the stale preflight timer');
    assert.equal(scope.analysisPhaseTimer, null);
    assert.equal(buttons.get('[data-action="guide"]'), true, 'real server work remains busy');
    scope.showCampaignPhase('Waiting');
    scope.analysisRunId++;
    tick();
    assert.equal(tick, null);
    scope.analysisStopSequence++;
    scope.showCampaignPhase('Old work');
    assert.doesNotMatch(status.textContent, /Old work/);
});

test('tracker distinguishes unknown legacy completion from confirmed success and failure', () => {
    assert.match(campaignAttemptSummary({ status: 'started' }), /no completion record/);
    assert.doesNotMatch(campaignAttemptSummary({ status: 'started' }), /in progress/);
    assert.match(campaignAttemptSummary({ status: 'started' }, true), /in progress/);
    assert.match(campaignAttemptSummary({ status: 'complete', durationMs: 65000 }), /preparation saved · 1m 05s/);
    assert.match(campaignAttemptSummary({ status: 'failed', error: 'connection closed' }), /failed · connection closed/);
    assert.doesNotMatch(campaignAttemptSummary({ status: 'failed' }), /0s|undefined/);
});

test('the panel states derived planner sizes and the effective review interval without rewriting settings', () => {
    const original = { fullReviewInterval: 12, planningDepth: 'thorough', plannerContextTokens: 0, plannerInputTokens: 0,
        memoryContextTokens: 700, plannerResponseTokens: 0, writerContextTokens: 2400, plannerRetryWaitMinutes: 6 };
    const settings = { ...original };
    const elements = new Map();
    const root = { querySelector: selector => {
        if (!elements.has(selector)) {
            const label = {};
            elements.set(selector, { closest: () => label, textContent: '' });
        }
        return elements.get(selector);
    } };
    const scope = vm.createContext({ getSettings: () => settings, campaignMode: () => true, futureInterval, futureCapacity, resolvePlannerBudgets,
        currentContext: () => ({}), loadState: () => ({ pacing: { mode: 'auto' } }),
        analysisConnectionChoice: () => 'direct', secret_state: {}, renderDirectModelOptions() {}, refreshResearchControls() {} });
    install(scope, ['plannerBudgetSummary', 'refreshControls']);
    scope.refreshControls(root);
    assert.equal(root.querySelector('[data-setting="planning-depth"]').value, 'thorough');
    assert.equal(root.querySelector('[data-setting="planner-context"]').value, 0);
    assert.equal(root.querySelector('[data-setting="planner-input"]').value, 0);
    assert.equal(root.querySelector('[data-setting="memory-context"]').value, 700);
    assert.equal(root.querySelector('[data-setting="planner-response"]').value, 0);
    assert.equal(root.querySelector('[data-setting="writer-target"]').value, 2400);
    assert.equal(root.querySelector('[data-setting="planner-retry-wait"]').value, 6);
    assert.match(root.querySelector('[data-role="planner-budgets"]').textContent,
        /Planner sizes at thorough depth: about 14,750 input tokens per pass \(19,500 for a Full rebuild\), of which up to 700 are memory\. Responses aim for 1,350 tokens \(2,100 for a fresh plan\)\./);
    assert.equal(root.querySelector('[data-setting="full-review-interval"]').value, 12);
    assert.equal(root.querySelector('[data-setting="full-review-interval"]').max, '');
    assert.deepEqual(settings, original, 'displaying sizes never writes settings');
    scope.campaignMode = () => false;
    scope.refreshControls(root);
    assert.equal(root.querySelector('[data-setting="full-review-interval"]').value, 12);
    assert.equal(root.querySelector('[data-setting="full-review-interval"]').max, '20');
    assert.equal(root.querySelector('[data-setting="planning-depth"]').value, 'thorough');
});
