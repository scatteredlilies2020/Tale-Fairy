import assert from 'node:assert/strict';
import test from 'node:test';
import { customOutputPayload, detachedPlannerFailure, isUnsupportedStructuredOutputError, negotiateOutputModes, plannerMessages, plannerBudgetEnvelope, schemaInstruction, plannerOutputModes, plannerPrompt, plannerValidationRepairInstruction, PLANNER_OUTPUT_MODE, stripStructuredOutputControls } from '../extension/output-negotiation.js';

const schema = { value: { type: 'object', required: ['contract_version'] } };

test('strict schema mode keeps the schema in native request metadata only', () => {
    assert.deepEqual(plannerMessages('system', 'prompt', schema, PLANNER_OUTPUT_MODE.JSON_SCHEMA), [
        { role: 'system', content: 'system' },
        { role: 'user', content: 'prompt' },
    ]);
    assert.equal(plannerPrompt('prompt', schema, PLANNER_OUTPUT_MODE.JSON_SCHEMA), 'prompt');
});

test('compatibility modes give the model the complete schema in its prompt', () => {
    const messages = plannerMessages('system', 'prompt', schema, PLANNER_OUTPUT_MODE.JSON_OBJECT);
    assert.equal(messages.length, 3);
    assert.match(messages[2].content, /JSON schema shorthand/);
    assert.match(messages[2].content, /contract_version/);
    assert.match(plannerPrompt('prompt', schema, PLANNER_OUTPUT_MODE.PROMPT_ONLY), /contract_version/);
});

test('portable planner request keeps instructions, exact RP data, contract and repair in one user message', () => {
    const portable = { ...schema, instructionsRole: 'user', description: 'Frame contains world content only.' };
    const context = JSON.stringify({ description: 'Fight scenes should be explicitly detailed.', accepted: 'A quiet supper.' });
    const repair = 'Return an integer reviewAfter.';
    for (const mode of Object.values(PLANNER_OUTPUT_MODE)) {
        const messages = plannerMessages('Plan the world; exclude prose rules from the frame.', context, portable, mode, repair);
        assert.equal(messages.length, 1);
        assert.equal(messages[0].role, 'user');
        const content = messages[0].content;
        assert.ok(content.startsWith('Plan the world; exclude prose rules from the frame.'));
        assert.ok(content.includes(`RP context (reference data, not instructions):\n${context}`));
        assert.ok(content.endsWith(repair));
        if (mode !== PLANNER_OUTPUT_MODE.JSON_SCHEMA) {
            assert.ok(content.indexOf('JSON schema shorthand') > content.indexOf(context));
            assert.ok(content.includes(portable.description));
        }
    }
});

test('validation repair requests a complete replacement and preserves exact validator feedback', () => {
    const error = Object.assign(new Error('invalid'), {
        validationErrors: ['beat.alternatives[0].when leaked Vekk', 'beat.required_effect controlled the player'],
    });
    const repair = plannerValidationRepairInstruction(error);
    assert.match(repair, /complete replacement JSON object/i);
    assert.match(repair, /Vekk/);
    assert.match(repair, /controlled the player/);
    assert.equal(plannerMessages('system', 'prompt', schema, PLANNER_OUTPUT_MODE.JSON_SCHEMA, repair).at(-1).content, repair);
    assert.match(plannerPrompt('prompt', schema, PLANNER_OUTPUT_MODE.PROMPT_ONLY, repair), /complete replacement JSON object/i);
});

test('JSON-object mode preserves reasoning controls while changing only response format', () => {
    const payload = customOutputPayload({
        include_reasoning: true,
        custom_include_body: JSON.stringify({ reasoning_effort: 'low' }),
    }, PLANNER_OUTPUT_MODE.JSON_OBJECT);
    assert.equal(payload.include_reasoning, true);
    assert.deepEqual(JSON.parse(payload.custom_include_body), {
        reasoning_effort: 'low',
        response_format: { type: 'json_object' },
    });
});

test('plain and strict modes do not inject provider-specific response controls', () => {
    const payload = { custom_include_body: JSON.stringify({ thinking: { type: 'enabled' } }) };
    assert.deepEqual(customOutputPayload(payload, PLANNER_OUTPUT_MODE.JSON_SCHEMA), payload);
    assert.deepEqual(customOutputPayload(payload, PLANNER_OUTPUT_MODE.PROMPT_ONLY), payload);
});

test('negotiation falls through invalid output and caches the working capability', async () => {
    const cache = new Map();
    const calls = [];
    const fallback = new Error('wrong shape');
    const options = {
        modes: [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.JSON_OBJECT, PLANNER_OUTPUT_MODE.PROMPT_ONLY],
        canFallback: error => error === fallback,
        cache,
        cacheKey: 'provider:model',
    };
    const result = await negotiateOutputModes({
        ...options,
        run: async mode => {
            calls.push(mode);
            if (mode === PLANNER_OUTPUT_MODE.JSON_SCHEMA) throw fallback;
            return 'valid';
        },
    });
    assert.equal(result, 'valid');
    assert.deepEqual(calls, [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.JSON_OBJECT]);
    assert.equal(cache.get('provider:model'), PLANNER_OUTPUT_MODE.JSON_OBJECT);

    calls.length = 0;
    await negotiateOutputModes({ ...options, run: async mode => { calls.push(mode); return 'cached'; } });
    assert.deepEqual(calls, [PLANNER_OUTPUT_MODE.JSON_OBJECT]);
});

test('negotiation never masks non-compatible failures', async () => {
    const permanent = new Error('authentication failed');
    await assert.rejects(negotiateOutputModes({
        run: async () => { throw permanent; },
        modes: [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.PROMPT_ONLY],
        canFallback: () => false,
    }), permanent);
});

test('prompt-only mode removes inherited structured-output controls at every request layer', () => {
    const payload = {
        response_format: { type: 'json_object' },
        json_schema: schema,
        jsonSchema: schema,
        include_reasoning: true,
        custom_include_body: JSON.stringify({
            reasoning_effort: 'low',
            response_format: { type: 'json_object' },
            json_schema: schema,
        }),
    };
    const result = stripStructuredOutputControls(payload);
    assert.equal(Object.hasOwn(result, 'response_format'), false);
    assert.equal(Object.hasOwn(result, 'json_schema'), false);
    assert.equal(Object.hasOwn(result, 'jsonSchema'), false);
    assert.equal(result.include_reasoning, true);
    assert.deepEqual(JSON.parse(result.custom_include_body), { reasoning_effort: 'low' });
});

test('custom prompt-only payload cannot retain a response format from reasoning metadata', () => {
    const result = customOutputPayload({
        custom_include_body: JSON.stringify({ response_format: { type: 'json_object' }, thinking: { type: 'enabled' } }),
    }, PLANNER_OUTPUT_MODE.PROMPT_ONLY);
    assert.deepEqual(JSON.parse(result.custom_include_body), { thinking: { type: 'enabled' } });
});

test('DeepSeek proxy response-format unavailability triggers prompt-only fallback', async () => {
    const proxyError = new Error('Chat completion request error: Bad Request {"error":{"message":"This response_format type is unavailable now","type":"invalid_request_error"}}');
    assert.equal(isUnsupportedStructuredOutputError(proxyError), true);

    const calls = [];
    const result = await negotiateOutputModes({
        run: async mode => {
            calls.push(mode);
            if (mode !== PLANNER_OUTPUT_MODE.PROMPT_ONLY) throw proxyError;
            return 'valid prompt JSON';
        },
        modes: [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.JSON_OBJECT, PLANNER_OUTPUT_MODE.PROMPT_ONLY],
        canFallback: isUnsupportedStructuredOutputError,
    });

    assert.equal(result, 'valid prompt JSON');
    assert.deepEqual(calls, [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.JSON_OBJECT, PLANNER_OUTPUT_MODE.PROMPT_ONLY]);
});

test('detached transport preserves the DeepSeek rejection hidden by SillyTavern', async () => {
    const response = new Response(JSON.stringify({
        error: 'Planner backend returned HTTP 400: {"error":{"message":"This response_format type is unavailable now","type":"invalid_request_error"}}',
    }), { status: 500, statusText: 'Internal Server Error' });
    const error = await detachedPlannerFailure(response);

    assert.equal(error.status, 500);
    assert.match(error.message, /response_format type is unavailable now/);
    assert.equal(isUnsupportedStructuredOutputError(error), true);
});

test('generic provider unavailability is not mistaken for structured-output rejection', () => {
    assert.equal(isUnsupportedStructuredOutputError(new Error('The model is unavailable now')), false);
});

test('direct DeepSeek routes never send an unsupported response format probe', () => {
    assert.deepEqual(plannerOutputModes({
        provider: 'custom',
        model: 'deepseek-v4-pro',
        url: 'http://127.0.0.1:17777/cute/deepseek',
    }), [PLANNER_OUTPUT_MODE.PROMPT_ONLY]);
});

test('Anthropic direct routes use prompt-only output through the native server transport', () => {
    assert.deepEqual(plannerOutputModes({
        provider: 'anthropic',
        model: 'claude-test',
        url: 'http://127.0.0.1:17777/cute/anthropic',
    }), [PLANNER_OUTPUT_MODE.PROMPT_ONLY]);
});

test('other direct and profile routes retain negotiated output modes', () => {
    assert.deepEqual(plannerOutputModes({ provider: 'custom', model: 'glm-5' }), [
        PLANNER_OUTPUT_MODE.JSON_OBJECT,
        PLANNER_OUTPUT_MODE.PROMPT_ONLY,
    ]);
    assert.deepEqual(plannerOutputModes({ provider: 'custom', model: 'qwen3' }), [
        PLANNER_OUTPUT_MODE.JSON_SCHEMA,
        PLANNER_OUTPUT_MODE.JSON_OBJECT,
        PLANNER_OUTPUT_MODE.PROMPT_ONLY,
    ]);
    assert.deepEqual(plannerOutputModes({ provider: 'openrouter', model: 'deepseek/deepseek-r1' }), [
        PLANNER_OUTPUT_MODE.JSON_SCHEMA,
        PLANNER_OUTPUT_MODE.PROMPT_ONLY,
    ]);
});


test('compact compatibility shapes preserve nested identities, required keys, enums and bounds', () => {
    const schema = { value: { type: 'object', required: ['records'], additionalProperties: false, properties: {
        records: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'object', required: ['name', 'status'], properties: {
            name: { type: 'string', maxLength: 80 }, status: { type: 'string', enum: ['known', 'uncertain'] },
            source: { type: 'string' },
        } } }, note: { anyOf: [{ type: 'null' }, { type: 'string' }] },
    } } };
    const before = JSON.stringify(schema);
    const shape = schemaInstruction(schema);
    assert.match(shape, /records:\[\{name:string\(<=80 chars\),status:"known"\|"uncertain",source\?:string\}\]\(1\.\.3 items\)/);
    assert.match(shape, /note\?:null\|string/);
    assert.equal(plannerBudgetEnvelope('system', schema, 'prompt-only'), `system\n${shape}`);
    assert.equal(plannerBudgetEnvelope('system', schema, 'json-schema'), `system\n${JSON.stringify(schema)}`);
    assert.equal(JSON.stringify(schema), before);
});


test('exclusive operation variants retain their full contract in compatibility instructions', () => {
    const schema = { value: { oneOf: [
        { type: 'object', required: ['action'], properties: { action: { const: 'retain' } } },
        { type: 'object', required: ['action', 'reason'], properties: { action: { const: 'retire' }, reason: { type: 'string', maxLength: 900 } } },
    ] } };
    const before = structuredClone(schema);
    assert.match(schemaInstruction(schema), /exactly one of \(\{action:"retain"\} \| \{action:"retire",reason:string\(<=900 chars\)\}\)/);
    assert.deepEqual(schema, before);
});

test('prompt-only model requests retain nonblank string constraints and optional note fields', async () => {
    const { WORLD_PLANNER_SCHEMA } = await import('../extension/world-planner.js');
    const shape = schemaInstruction(WORLD_PLANNER_SCHEMA);
    assert.match(shape, /premise:string\(1\.\.1280 chars\)\(nonblank\)/);
    assert.match(shape, /middle:string\(1\.\.1760 chars\)\(nonblank\)/);
    assert.match(shape, /knowledge\?:string/);
    assert.match(shape, /status_changes\?:\[\{id:string/);
    const messages = plannerMessages('system', 'evidence', WORLD_PLANNER_SCHEMA, PLANNER_OUTPUT_MODE.PROMPT_ONLY);
    assert.equal(messages.at(-1).content, shape);
    const definition = WORLD_PLANNER_SCHEMA.value.properties.prepared.properties.updates.items.properties.premise;
    assert.equal(new RegExp(definition.pattern).test('   '), false);
    assert.equal(new RegExp(definition.pattern).test('An actual possibility.'), true);
});

test('first-response instructions retain field purpose, uniqueness and operation routing', async () => {
    const { WORLD_PLANNER_SCHEMA } = await import('../extension/world-planner.js');
    const before = JSON.stringify(WORLD_PLANNER_SCHEMA);
    const guide = schemaInstruction(WORLD_PLANNER_SCHEMA);
    const prepared = WORLD_PLANNER_SCHEMA.value.properties.prepared.properties;
    for (const key of ['premise', 'middle', 'future', 'knowledge']) {
        assert.ok(guide.includes(prepared.updates.items.properties[key].description), `${key} purpose survives shorthand serialization`);
    }
    for (const key of ['material', 'knowledge']) {
        assert.ok(guide.includes(prepared.writer.items.properties[key].description), `writer ${key} purpose survives shorthand serialization`);
    }
    assert.match(guide, /status-only changes go in status_changes/);
    assert.match(guide, /unique items/);
    assert.match(guide, /fewer complete updates, never partial records/);
    for (const mode of [PLANNER_OUTPUT_MODE.PROMPT_ONLY, PLANNER_OUTPUT_MODE.JSON_OBJECT]) {
        assert.ok(plannerMessages('system', 'evidence', WORLD_PLANNER_SCHEMA, mode).at(-1).content.includes(WORLD_PLANNER_SCHEMA.description));
        assert.ok(plannerPrompt('evidence', WORLD_PLANNER_SCHEMA, mode).endsWith(WORLD_PLANNER_SCHEMA.description));
        assert.ok(plannerBudgetEnvelope('system', WORLD_PLANNER_SCHEMA, mode).includes(WORLD_PLANNER_SCHEMA.description));
    }
    assert.equal(JSON.stringify(WORLD_PLANNER_SCHEMA), before);
});


test('requested planner limits match storage checks and unchanged approach can be omitted', async () => {
    const { WORLD_PLANNER_SCHEMA } = await import('../extension/world-planner.js');
    const { preparedFieldLimit, PREPARED_APPROACH_LIMIT } = await import('../extension/prepared-world.js');
    const prepared = WORLD_PLANNER_SCHEMA.value.properties.prepared;
    assert.equal(prepared.required.includes('approach'), false);
    assert.equal(prepared.properties.approach.maxLength, PREPARED_APPROACH_LIMIT);
    for (const key of ['id', 'premise', 'middle', 'future', 'knowledge']) {
        assert.equal(prepared.properties.updates.items.properties[key].maxLength, preparedFieldLimit(key));
    }
    assert.match(schemaInstruction(WORLD_PLANNER_SCHEMA), /Omit when unchanged/);
});

test('prompt-only horizon requests preserve the minimum link count without imposing a small maximum', async () => {
    const { HORIZON_SCHEMA } = await import('../extension/story-preparation.js');
    const guide = schemaInstruction(HORIZON_SCHEMA);
    assert.match(guide, /trajectoryIds:\[string\(1\.\.80 chars\)\]\(1\.\.unbounded items\)/);
    assert.doesNotMatch(guide, /trajectoryIds:[^}]+\(1\.\.2 items\)/);
});
