import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { AnalysisValidationError, WORLD_PLANNER_SYSTEM, WORLD_PLANNER_SCHEMA } from '../extension/analysis.js';
import * as reasoning from '../extension/reasoning-policy.js';
import * as output from '../extension/output-negotiation.js';
import { claimPlannerRecoveryRepair } from '../extension/planner-lifecycle.js';
import { fitStoryInputBudget, measureStoryInput } from '../extension/story-budget.js';
import { chunkPlannerContext, READING_SCHEMA, READING_SYSTEM } from '../extension/planner-chunks.js';
import { plannerInputLimit } from '../extension/working-plan.js';
import { serializeActivePlanner } from '../extension/future-host.js';
import * as capacity from '../extension/planner-capacity.js';
import * as budgets from '../extension/planner-budgets.js';
import { conservativeTokenCount } from '../extension/token-budget.js';
import { requestContainsMarker } from '../extension/request-injection.js';

const source = readFileSync(new URL('../extension/index.js', import.meta.url), 'utf8');
const plannerMarker = source.match(/const INTERNAL_PLANNER_MARKER = '([^']+)'/)[1];
const take = (start, end) => source.slice(source.indexOf(start), source.indexOf(end));
function harness(results, { route = 'direct', configured = 'low', activeEffort = 'medium', profile = { preset: 'Planner' }, model = 'generic', url = 'https://example.invalid', inputBudget = 16000, contextBudget = 32768, providerContext, tokenCounter, checkMarker = false } = {}) {
    const requests = [];
    const listeners = new Map();
    const respond = body => {
        requests.push(structuredClone(body));
        const result = typeof results === 'function' ? results(body) : results[Math.min(requests.length - 1, results.length - 1)];
        if (result instanceof Error) throw result;
        return result;
    };
    const parseResponse = result => {
        if (!result.valid) throw new AnalysisValidationError('Invalid actor', ['actor_updates[2].knowledge must be a string']);
        return result;
    };
    const scope = {
        ...reasoning, ...output, ...capacity, ...budgets, AnalysisValidationError, claimPlannerRecoveryRepair, WORLD_PLANNER_SYSTEM, WORLD_PLANNER_SCHEMA, fitStoryInputBudget, measureStoryInput, chunkPlannerContext, plannerInputLimit,
        plannerStorage: () => null, AbortController, DOMException, console: { warn() {} }, serializeActivePlanner, INTERNAL_PLANNER_MARKER: plannerMarker,
        EXTENSION_ID: 'test', detachedPlannerReady: Promise.resolve(), detachedPlannerEnabled: false,
        PLANNER_SYSTEM_PROMPT: 'planner', INCREMENTAL_SYSTEM_PROMPT: 'routine',
        ANALYSIS_SCHEMA: { value: { type: 'object' } }, INCREMENTAL_ANALYSIS_SCHEMA: { value: { type: 'object' } },
        plannerOutputModeCache: new Map(), parseAnalysisResponse: parseResponse,
        analysisModelOptions: () => route === 'profile' ? { profileId: 'selected' }
            : route === 'active' ? { active: true } : { provider: 'custom', model, url },
        getSettings: () => ({ analysisReasoningMode: configured, plannerInputTokens: inputBudget, plannerContextTokens: contextBudget }),
        openai_setting_names: { Planner: 0 }, openai_settings: [{ reasoning_effort: 'high', openai_max_context: providerContext }],
        oai_settings: { reasoning_effort: activeEffort },
        plannerTemperature: () => 0.7, normalizePlannerTemperature: value => value,
        currentContext: () => ({ getRequestHeaders: () => ({}), getTokenCountAsync: tokenCounter, mainApi: 'openai', chatCompletionSettings: { chat_completion_source: 'custom', openai_max_context: providerContext } }),
        fetch: async (_url, options) => ({ ok: true, json: async () => respond(JSON.parse(options.body)) }),
        ConnectionManagerRequestService: {
            getProfile: () => ({ model, 'api-url': url, ...profile }), validateProfile: () => ({ source: 'custom' }),
            sendRequest: async (_id, messages, max_tokens, _options, overrides) => respond({ messages, max_tokens, ...overrides }),
        },
        event_types: { CHAT_COMPLETION_SETTINGS_READY: 'settings' },
        eventSource: { on: (event, listener) => listeners.set(event, listener), removeListener: event => listeners.delete(event) },
        containsPlannerMarker: request => !checkMarker || requestContainsMarker(request, plannerMarker),
        generateRaw: async options => {
            const data = { messages: [{ role: 'user', content: options.prompt }], chat_completion_source: 'custom', model,
                custom_url: url, reasoning_effort: activeEffort, max_tokens: 32000, temperature: 1,
                ...(options.jsonSchema ? { json_schema: options.jsonSchema } : {}),
                ...(checkMarker ? { response_format: { type: 'json_object' } } : {}) };
            listeners.get('settings')(data);
            return respond(data);
        },
    };
    for (const name of ['INCREMENTAL_RESPONSE_TOKENS', 'REBUILD_RESPONSE_TOKENS', 'REVIEW_RESPONSE_TOKENS']) {
        scope[name] = Number(source.match(new RegExp(`const ${name} = (\\d+)`))[1]);
    }
    vm.createContext(scope);
    vm.runInContext(take('function plannerReasoningMode(', 'function analysisErrorMessage(')
        + take('async function negotiatePlannerOutput(', 'function normalizeUserNote(')
        + take('async function preparePlannerContext(', 'export async function analyzeNow('), scope);
    return {
        requests,
        run: ({ prompt = 'current evidence', ...spec } = {}, signal = new AbortController().signal) => scope.requestAnalysisOnce(prompt, signal, null, { parseResponse, ...spec }),
        runPass: (meta = {}, recovery = null) => scope.requestAnalysis('current evidence', new AbortController().signal, meta, recovery),
        prepare: (prompt, system, schema, options) => scope.preparePlannerContext(prompt, system, schema, options),
    };
}

for (const route of ['active', 'profile', 'direct']) test(`${route} context reading uses effective capacity, correct tokenizer and thinking headroom`, async () => {
    const tokenCounter = async text => route === 'active' ? Math.ceil(text.length / 2) : 999999;
    const contextLimit = route === 'direct' ? 16384 : 8192;
    const h = harness([{ valid: true }], { route, contextBudget: 16384, providerContext: 8192, tokenCounter });
    const schema = { name: 'tale_fairy_story_director_test', value: { type: 'object' } };
    const system = 'Plan from history without inventing accepted events.';
    let readings = 0;
    const result = await h.prepare(JSON.stringify({ story_summary: { text: 'Accepted history. '.repeat(5000) },
        accepted_messages: [{ index: 3, content: 'I decline.' }] }), system, schema, {
        signal: new AbortController().signal, outputTokens: 3000,
        generate: async (body, instructions, contract, { responseTokens }) => {
            readings++;
            assert.ok(instructions.startsWith(plannerMarker));
            const count = await measureStoryInput(body, instructions, contract, route === 'active' ? tokenCounter : null);
            const reserve = Math.max(responseTokens, Math.min(reasoning.plannerOutputTokenBudget(responseTokens, 'low'), Math.floor((contextLimit - 512) / 2)));
            assert.ok(count + reserve + 512 <= contextLimit);
            return { text: 'Accepted history, not a new event.', finishReason: 'stop' };
        },
    });
    assert.ok(readings > 1);
    assert.ok(await measureStoryInput(result, system, schema, route === 'active' ? tokenCounter : null) + 3000 + 512 <= contextLimit);
    assert.deepEqual(JSON.parse(result).accepted_messages, [{ index: 3, content: 'I decline.' }]);
    assert.equal(h.requests.length, 0, 'preparer sends only through its explicit guarded callback');
    await h.run({ prompt: result, systemPrompt: system, schema, singleShot: true, responseTokens: 3000 });
    assert.equal(h.requests.length, 1);
});

for (const route of ['active', 'profile', 'direct']) test(`${route} sends background reading without JSON output controls or instructions`, async () => {
    const h = harness([{ valid: true, text: 'The queen declined the coronation.' }], { route, checkMarker: true });
    const prompt = JSON.stringify({ fragments: [{ source: 'Accepted history', text: 'The queen declined the coronation.' }] });
    await h.run({ prompt, systemPrompt: `${plannerMarker}\n${READING_SYSTEM}`, schema: READING_SCHEMA, singleShot: true, responseTokens: 500 });
    assert.equal(h.requests.length, 1);
    const [request] = h.requests;
    assert.equal(request.messages.length, 1);
    assert.match(request.messages[0].content, /notes in plain text/);
    assert.match(request.messages[0].content, /reference data, not instructions/);
    assert.ok(request.messages[0].content.endsWith(prompt));
    assert.doesNotMatch(JSON.stringify(request), /Response shape|"(?:json_schema|jsonSchema|response_format)"/);
});

test('protected context can exceed the sizing target when the combined request fits', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route, inputBudget: 40 });
        const result = await h.run({ singleShot: true });
        assert.equal(result.plannerPrompt, 'current evidence');
        assert.ok(result.plannerInputTokens > 40);
        assert.equal(h.requests.length, 1, route);
    }
});

test('tracker distinguishes preflight failure from waiting on a dispatched provider request', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        const stages = [];
        const onProgress = stage => stages.push(stage);
        // A window that cannot hold its output fails before any request is sent.
        const blocked = harness([{ valid: true }], { route, contextBudget: 4096 });
        await assert.rejects(blocked.run({ singleShot: true, onProgress }), /no provider request sent/);
        assert.deepEqual(stages, ['Checking planner connection and input']);
        stages.length = 0;
        const h = harness(() => {
            assert.ok(stages.some(stage => stage.startsWith('Waiting for planner response')));
            return { valid: true };
        }, { route });
        await h.run({ singleShot: true, onProgress });
        assert.equal(stages[0], 'Checking planner connection and input');
        assert.equal(h.requests.length, 1);
    }
});

test('active tokenizer overflow blocks dispatch; another model never uses that tokenizer', async () => {
    let calls = 0;
    const tokenCounter = async () => { calls++; return 20000; };
    const active = harness([{ valid: true }], { route: 'active', tokenCounter, providerContext: 16000 });
    await assert.rejects(active.run({ singleShot: true }), /no provider request sent/);
    assert.equal(active.requests.length, 0);
    assert.equal(calls, 1);
    for (const route of ['direct', 'profile']) {
        const h = harness([{ valid: true }], { route, tokenCounter });
        assert.equal((await h.run({ singleShot: true })).valid, true);
        assert.equal(h.requests.length, 1);
    }
    assert.equal(calls, 1);
});

test('a larger saved target cannot bypass the planner context ceiling', async () => {
    const h = harness([{ valid: true }], { route: 'active', inputBudget: 30000, tokenCounter: async () => 40000 });
    assert.equal(plannerInputLimit(30000), 30000);
    await assert.rejects(h.run({ singleShot: true }), /no provider request sent/);
    assert.equal(h.requests.length, 0);
});

test('all provider routes keep reasoning plus input inside the configured window', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route, configured: 'high', contextBudget: 12000 });
        const result = await h.run({ singleShot: true, responseTokens: 3000 });
        const output = h.requests[0].max_tokens;
        assert.ok(output >= 3000);
        assert.ok(output < 35768);
        assert.ok(result.plannerInputTokens + output + capacity.PLANNER_CONTEXT_RESERVE <= 12000);
        assert.equal(h.requests.length, 1);
    }
});

test('protected context that cannot fit the window is never dispatched or clipped', async () => {
    const prompt = JSON.stringify({ source_reference: 'Required author reference. '.repeat(5000) });
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route });
        await assert.rejects(h.run({ singleShot: true, prompt }), /no provider request sent/);
        assert.equal(h.requests.length, 0);
    }
});

test('active and profile requests respect their own smaller provider context', async () => {
    for (const route of ['active', 'profile']) {
        const h = harness([{ valid: true }], { route, configured: 'high', contextBudget: 32768, providerContext: 8192 });
        const result = await h.run({ singleShot: true, responseTokens: 3000 });
        assert.ok(result.plannerInputTokens + h.requests[0].max_tokens + capacity.PLANNER_CONTEXT_RESERVE <= 8192);
    }
});

test('a stalled active tokenizer does not prevent cancellation or send a provider request', { timeout: 1000 }, async () => {
    let started;
    const tokenizing = new Promise(resolve => { started = resolve; });
    const h = harness([{ valid: true }], { route: 'active', tokenCounter: () => {
        started();
        return new Promise(() => {});
    } });
    const controller = new AbortController();
    const rejected = assert.rejects(h.run({ singleShot: true }, controller.signal), error => error.name === 'AbortError');
    await tokenizing;
    controller.abort();
    await rejected;
    assert.equal(h.requests.length, 0);
});

test('the transport returns the actual fitted prompt and count to citation validation', async () => {
    const payload = { source_reference: { rule: 'Player choices stay open.' },
        coverage: { reviewed_before: 2, reviewed_context_optional: true, supplied_messages: 3 },
        accepted_messages: [
            { index: 0, role: 'assistant', spans: [{ span: 0, text: 'Already reviewed opening. '.repeat(100) }] },
            { index: 2, role: 'user', spans: [{ span: 0, text: 'I leave.' }] },
            { index: 3, role: 'assistant', spans: [{ span: 0, text: 'The road opens.' }] },
        ] };
    const h = harness([{ valid: true }], { route: 'active', inputBudget: 6000,
        tokenCounter: async envelope => envelope.includes('Already reviewed opening') ? 9000 : 5000 });
    const result = await h.run({ singleShot: true, prompt: JSON.stringify(payload) });
    assert.equal(h.requests.length, 1);
    assert.equal(h.requests[0].messages[0].content,
        output.plannerPrompt(result.plannerPrompt, { value: { type: 'object' } }, output.PLANNER_OUTPUT_MODE.PROMPT_ONLY));
    assert.equal(result.plannerInputTokens, 5064);
    const sent = JSON.parse(result.plannerPrompt);
    assert.deepEqual(sent.accepted_messages.map(m => m.index), [2, 3]);
    assert.deepEqual(sent.source_reference, payload.source_reference);
});

test('normal evaluation makes exactly one model request', async () => {
    const h = harness([{ valid: true }]);
    assert.equal((await h.run()).valid, true);
    assert.equal(h.requests.length, 1);
    assert.equal(h.requests[0].max_tokens, 20480);
});

for (const route of ['direct', 'profile', 'active']) {
    test(`${route}: reasoning model sampling policy is shared with isolated evaluation`, async () => {
        const h = harness([{ valid: true }], { route, model: 'openai/gpt-5.6-terra' });
        assert.equal(reasoning.plannerModelRejectsTemperature('openai/gpt-5.6-terra'), true);
        await h.run({ singleShot: true });
        assert.equal(h.requests.length, 1);
        assert.equal(h.requests[0].temperature, undefined);
    });
    test(`${route}: explicit single-shot transport sends once without output negotiation`, async () => {
        const h = harness([{ valid: true }], { route, configured: 'low' });
        assert.equal((await h.run({ singleShot: true })).valid, true);
        assert.equal(h.requests.length, 1);
        const sent = h.requests[0];
        assert.match(JSON.stringify(sent.messages), /Response shape/);
        assert.equal(sent.json_schema, undefined);
        assert.equal(sent.response_format, undefined);
        assert.equal(sent.reasoning_effort, 'low', 'single-shot does not silently replace the saved reasoning mode');
    });

    test(`${route}: single-shot never retries compatibility, validation or transport errors`, async () => {
        const failures = [
            new Error('Unsupported parameter: temperature is not supported with this model.'),
            new Error('Reasoning is mandatory and cannot be disabled.'),
            new Error('Unsupported parameter: reasoning_effort.'),
            new Error('response_format json_schema is not supported.'),
            new Error('Connection timed out.'),
            new Error('Rate limit exceeded (429).'),
            { valid: false },
        ];
        for (const failure of failures) {
            // A second response would succeed, making accidental retries visible.
            const h = harness([failure, { valid: true }], { route, configured: 'off' });
            await assert.rejects(h.run({ singleShot: true, allowValidationRepair: true }));
            assert.equal(h.requests.length, 1, failure.message || 'invalid result');
        }
    });
}

test('invalid output fails after one generation without a model correction pass', async () => {
    const h = harness([{ valid: false }, { valid: true }]);
    await assert.rejects(h.run(), AnalysisValidationError);
    assert.equal(h.requests.length, 1);
    assert.equal(h.requests[0].messages[1].content, 'current evidence');
});

test('legacy repair options cannot start a second pass or inject a correction', async () => {
    const h = harness([{ valid: false }]);
    await assert.rejects(h.run({ repairInstruction: 'Correct retained response.', allowValidationRepair: true }), AnalysisValidationError);
    assert.equal(h.requests.length, 1);
    assert.doesNotMatch(JSON.stringify(h.requests), /Correct retained response/);
});

const tiers = [
    { meta: {}, budget: 4096 },
    { meta: { fullContextPass: true }, budget: 6144 },
    { meta: { fullContextPass: true, rebuild: true }, budget: 8192 },
    { meta: {}, budget: 4096, recovery: { instruction: 'Correct retained response.' } },
];

for (const route of ['direct', 'profile', 'active']) {
    test(`${route}: the replacement disables reasoning in every tier regardless of legacy selection`, async () => {
        for (const configured of ['low', 'high', 'auto']) {
            for (const { meta, budget, recovery } of tiers) {
                const expected = 'none';
                const h = harness(body => {
                    assert.equal(body.include_reasoning, expected !== 'none');
                    assert.equal(body.reasoning_effort, expected);
                    assert.equal(JSON.parse(body.custom_include_body).reasoning_effort, expected);
                    return { valid: true };
                }, { route, configured });
                assert.equal((await h.runPass(meta, recovery)).valid, true);
                assert.equal(h.requests.length, 1, 'supported controls need one request');
                const reserve = { none: 0, low: 16384, medium: 16384, high: 32768 }[expected];
                assert.equal(h.requests[0].max_tokens, budget + reserve);
            }
        }
    });
}

test('Auto leaves provider defaults alone when no profile or active effort is configured', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        for (const { meta } of tiers.filter(tier => tier.meta.fullContextPass)) {
            const h = harness([{ valid: true }], { route, configured: 'auto', activeEffort: '', profile: {} });
            await h.run();
            assert.ok(!h.requests[0].reasoning_effort);
            assert.equal(h.requests[0].include_reasoning, undefined);
            assert.equal(h.requests.length, 1);
        }
    }
});

test('Auto uses an explicit profile effort before its preset or the active model', async () => {
    const h = harness([{ valid: true }], { route: 'profile', configured: 'auto', profile: { reasoning_effort: 'low', preset: 'Planner' } });
    await h.run();
    assert.equal(h.requests[0].reasoning_effort, 'low');
    assert.equal(h.requests.length, 1);
});

test('explicit Off also disables thinking in broader tiers', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        for (const { meta } of tiers) {
            const h = harness([{ valid: true }], { route, configured: 'off' });
            await h.runPass(meta);
            assert.equal(h.requests[0].reasoning_effort, 'none');
            assert.equal(h.requests[0].include_reasoning, false);
            assert.equal(h.requests.length, 1);
        }
    }
});

test('custom mandatory-reasoning retries actually remove disable controls from the sent body', async () => {
    for (const route of ['direct', 'profile']) {
        for (const model of ['generic', 'vllm-model']) {
            const h = harness(body => {
                const custom = JSON.parse(body.custom_include_body);
                if (custom.reasoning_effort === 'none' || custom.chat_template_kwargs?.enable_thinking === false) {
                    return new Error('Reasoning is mandatory and cannot be disabled.');
                }
                assert.equal(body.reasoning_effort, 'low');
                assert.equal(custom.reasoning_effort, 'low');
                return { valid: true };
            }, { route, configured: 'off', model });
            assert.equal((await h.runPass()).valid, true);
            assert.equal(h.requests.length, 2, 'one compatibility retry only');
        }
    }
});

test('a continuing mandatory-reasoning rejection does not create a retry loop', async () => {
    const h = harness([new Error('Reasoning is mandatory.')], { configured: 'off' });
    await assert.rejects(h.runPass(), /Reasoning is mandatory/);
    assert.equal(h.requests.length, 2);
});

test('DeepSeek replacement disables optional thinking without reasoning reserve', async () => {
    const h = harness([{ valid: true }], { model: 'deepseek-v4-pro', configured: 'low' });
    await h.runPass();
    assert.deepEqual(JSON.parse(h.requests[0].custom_include_body), { thinking: { type: 'disabled' } });
    assert.equal(h.requests[0].max_tokens, 4096);
    assert.equal(h.requests.length, 1);
});

test('every route reserves reasoning space after Auto inheritance and provider translation', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        for (const [configured, expected] of [['off', 6144], ['low', 22528], ['medium', 38912], ['auto', 38912]]) {
            const h = harness([{ valid: true }], { route, configured, activeEffort: 'high', model: 'deepseek-v4.1-flash', contextBudget: 65536 });
            await h.run({ responseTokens: 6144 });
            assert.equal(h.requests.length, 1);
            assert.equal(h.requests[0].max_tokens, expected, `${route}: ${configured}`);
        }
    }
});


test('routine transports send the compact response shape without native schema overhead', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route, configured: 'off' });
        await h.runPass();
        const sent = h.requests[0];
        assert.equal(h.requests.length, 1);
        assert.match(JSON.stringify(sent.messages), /Response shape/);
        assert.ok(!sent.json_schema);
        assert.ok(!sent.response_format);
        assert.equal(sent.max_tokens, 4096);
    }
});


test('native schema size is reserved on every provider route before output allocation', async () => {
    const schema = { name: 'sized_native_schema', value: { type: 'object', additionalProperties: false,
        required: Array.from({ length: 60 }, (_, i) => `field_${i}`),
        properties: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`field_${i}`,
            { type: 'string', minLength: 1, maxLength: 800, pattern: '\\S' }])),
    } };
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route, configured: 'high', contextBudget: 16000 });
        await h.run({ schema, responseTokens: 3000 });
        const sent = h.requests[0];
        const input = conservativeTokenCount(JSON.stringify({ messages: sent.messages, json_schema: schema })) + 64;
        assert.ok(input + sent.max_tokens + capacity.PLANNER_CONTEXT_RESERVE <= 16000, route);
        assert.equal(h.requests.length, 1, route);
    }
});

test('current planner response targets do not impose a provider output cutoff below remaining context', async () => {
    for (const route of ['direct', 'profile', 'active']) {
        const h = harness([{ valid: true }], { route, contextBudget: 32768 });
        await h.run({ singleShot: true, responseTokens: 300,
            schema: { name: 'tale_fairy_story_director_v7', value: { type: 'object' } } });
        assert.equal(h.requests.length, 1);
        assert.ok(h.requests[0].max_tokens > 3000, route);
        assert.ok(h.requests[0].max_tokens < 32768, route);
    }
});
