import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { anthropicMessages, anthropicMessagesUrl, anthropicModelsUrl, anthropicRequestBody, anthropicThinkingBudget,
    openAICompatibleCompletion, readAnthropicMessage } from '../plugin/anthropic.js';
import { init } from '../plugin/index.js';

const URL_BASE = 'http://127.0.0.1:17777/cute/anthropic';

test('Anthropic URLs accept a base, a versioned base, or the full messages route', () => {
    for (const input of [URL_BASE, `${URL_BASE}/`, `${URL_BASE}/v1`, `${URL_BASE}/v1/`, `${URL_BASE}/v1/messages`]) {
        assert.equal(anthropicMessagesUrl(input), `${URL_BASE}/v1/messages`);
    }
    assert.equal(anthropicModelsUrl(URL_BASE), `${URL_BASE}/v1/models`);
    assert.throws(() => anthropicMessagesUrl('ftp://example.invalid'), /http or https/);
    assert.throws(() => anthropicMessagesUrl('not a url'), /valid Anthropic API URL/);
});

test('system prompts are separated and same-role turns are merged for Anthropic', () => {
    assert.deepEqual(anthropicMessages([
        { role: 'system', content: 'Rules A' },
        { role: 'system', content: 'Rules B' },
        { role: 'user', content: 'First' },
        { role: 'user', content: [{ type: 'text', text: 'Second' }] },
        { role: 'assistant', content: '   ' },
        { role: 'user', content: '' },
    ]), {
        system: 'Rules A\n\nRules B',
        messages: [
            { role: 'user', content: 'First\n\nSecond' },
            { role: 'assistant', content: ' ' },
            { role: 'user', content: ' ' },
        ],
    });
});

test('thinking reserves part of max_tokens and disables sampling; off keeps temperature', () => {
    assert.equal(anthropicThinkingBudget('off', 4096), null);
    assert.equal(anthropicThinkingBudget('auto', 4096), null);
    assert.equal(anthropicThinkingBudget('minimum', 4096), 1024);
    assert.equal(anthropicThinkingBudget('low', 20000), 8192);
    assert.equal(anthropicThinkingBudget('max', 20000), 18976);
    assert.equal(anthropicThinkingBudget('low', 1500), null);
    const thinking = anthropicRequestBody({ model: 'claude-x', max_tokens: 20000, temperature: 0.4, reasoning_effort: 'low',
        messages: [{ role: 'user', content: 'Hi' }] });
    assert.deepEqual(thinking.thinking, { type: 'enabled', budget_tokens: 8192 });
    assert.equal('temperature' in thinking, false);
    assert.equal(thinking.stream, false);
    const plain = anthropicRequestBody({ model: 'claude-x', max_tokens: 10.9, temperature: '0.4', reasoning_effort: 'none',
        messages: [{ role: 'user', content: 'Hi' }] });
    assert.equal('thinking' in plain, false);
    assert.equal(plain.temperature, 0.4);
    assert.equal(plain.max_tokens, 10);
    assert.throws(() => anthropicRequestBody({ model: 'claude-x', max_tokens: 10, messages: [] }), /no messages/);
    assert.throws(() => anthropicRequestBody({ model: '', max_tokens: 10, messages: [{ role: 'user', content: 'Hi' }] }), /model is not configured/);
});

test('Anthropic replies normalize to the completion shape recovery reads', () => {
    const message = readAnthropicMessage({ type: 'message', stop_reason: 'end_turn',
        content: [{ type: 'thinking', thinking: 'hidden' }, { type: 'text', text: ' {"plan":1} ' }] });
    assert.deepEqual(message, { text: '{"plan":1}', finishReason: 'stop' });
    assert.equal(readAnthropicMessage({ stop_reason: 'max_tokens', content: [{ type: 'text', text: 'partial' }] }).finishReason, 'length');
    assert.equal(openAICompatibleCompletion(message).choices[0].message.content, '{"plan":1}');
    assert.throws(() => readAnthropicMessage({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }), /invalid x-api-key/);
    assert.throws(() => readAnthropicMessage(null), /invalid Anthropic response/);
});

function routerMock() {
    const routes = new Map();
    return {
        routes,
        get(p, h) { routes.set(`GET ${p}`, h); },
        post(p, h) { routes.set(`POST ${p}`, h); },
        delete(p, h) { routes.set(`DELETE ${p}`, h); },
    };
}

function responseMock() {
    return {
        destroyed: false, writableEnded: false, headersSent: false, statusCode: 200, headers: {}, value: undefined,
        status(value) { this.statusCode = value; return this; },
        setHeader(name, value) { this.headers[name] = value; },
        end(value) { this.value = value; this.writableEnded = true; return this; },
        json(value) { this.payload = value; this.headersSent = true; return this.end(JSON.stringify(value)); },
    };
}

const tempRoots = [];
test.after(() => { for (const root of tempRoots) fs.rmSync(root, { recursive: true, force: true }); });
const tempRoot = prefix => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tempRoots.push(root);
    return root;
};

function userRoot() {
    const root = tempRoot('tale-fairy-anthropic-');
    fs.writeFileSync(path.join(root, 'secrets.json'), JSON.stringify({
        custom: [{ id: 'old', value: 'sk-stale', active: false }, { id: 'key-1', value: 'sk-test-secret', active: true }],
    }));
    return root;
}

function request(body, root) {
    return { body, params: {}, query: {}, headers: { cookie: 'session=test', 'x-csrf-token': 'csrf' },
        socket: { localPort: 8000 }, user: { directories: { root } } };
}

function anthropicBody(overrides = {}) {
    return {
        backendPath: '/api/backends/chat-completions/generate',
        request: {
            chat_completion_source: 'tale-fairy-anthropic', model: 'claude-test', custom_url: URL_BASE,
            secret_id: 'key-1', secret_slot: 'custom', stream: false, max_tokens: 20000, temperature: 0.7, reasoning_effort: 'low',
            messages: [{ role: 'system', content: 'System' }, { role: 'user', content: 'Plan this' }],
            ...overrides,
        },
        meta: { chatId: 'chat-1', runKey: 'anthropic-run', fingerprint: 'abc', messageCount: 2 },
    };
}

const anthropicReply = (text, extra = {}) => new Response(JSON.stringify({
    id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-test', stop_reason: 'end_turn',
    content: [{ type: 'text', text }], ...extra,
}), { status: 200, headers: { 'content-type': 'application/json' } });

test('the server plugin speaks Anthropic Messages with the saved key and returns an OpenAI-style completion', async () => {
    const router = routerMock();
    const seen = [];
    const fetchImpl = async (url, init) => { seen.push({ url: String(url), ...init }); return anthropicReply('{"plan":"done"}'); };
    await init(router, { fetchImpl });
    const health = responseMock();
    router.routes.get('GET /health')(request({}, userRoot()), health);
    assert.equal(health.payload.anthropicDirect, 1);

    const res = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody(), userRoot()), res);
    assert.equal(res.statusCode, 200);
    assert.equal(JSON.parse(res.value).choices[0].message.content, '{"plan":"done"}');
    assert.equal(JSON.parse(res.value).choices[0].finish_reason, 'stop');
    assert.ok(res.headers['X-Tale-Fairy-Job-Id']);
    assert.equal(JSON.stringify(res.value).includes('sk-test-secret'), false);

    assert.equal(seen.length, 1);
    assert.equal(seen[0].url, `${URL_BASE}/v1/messages`);
    assert.equal(seen[0].method, 'POST');
    assert.equal(seen[0].headers['x-api-key'], 'sk-test-secret');
    // The plugin passes a plain header object; fetch treats keys case-insensitively.
    assert.equal(seen[0].headers.Authorization, 'Bearer sk-test-secret');
    assert.equal(seen[0].headers['anthropic-version'], '2023-06-01');
    const body = JSON.parse(seen[0].body);
    assert.equal(body.model, 'claude-test');
    assert.equal(body.system, 'System');
    assert.deepEqual(body.messages, [{ role: 'user', content: 'Plan this' }]);
    assert.deepEqual(body.thinking, { type: 'enabled', budget_tokens: 8192 });
    assert.equal(body.stream, true);
    assert.equal('temperature' in body, false);
    assert.equal('chat_completion_source' in body, false);
    assert.equal(JSON.stringify(res.value).includes('sk-test-secret'), false);
});

test('a streamed reply keeps text that follows the thinking block and reports truncation', async () => {
    const router = routerMock();
    const events = (blocks, stop = 'end_turn') => [
        { type: 'message_start', message: { id: 'msg_1', content: [], stop_reason: null } },
        { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } },
        { type: 'content_block_delta', index: 0, delta: { type: 'thinking_delta', thinking: 'hmm' } },
        { type: 'content_block_stop', index: 0 },
        { type: 'content_block_start', index: 1, content_block: { type: 'text', text: '' } },
        ...blocks.map(text => ({ type: 'content_block_delta', index: 1, delta: { type: 'text_delta', text } })),
        { type: 'content_block_stop', index: 1 },
        { type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 12 } },
        { type: 'message_stop' },
    ].map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('');
    // Mock upstreams yield a complete Anthropic event stream in one body.
    const stream = (blocks, stop) => async () => new Response(events(blocks, stop), { status: 200, headers: { 'content-type': 'text/event-stream' } });

    await init(router, { fetchImpl: stream(['{"a":', '1}']) });
    const res = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody({ runKey: 'stream-ok' }), userRoot()), res);
    assert.equal(res.statusCode, 200, String(res.value));
    assert.equal(JSON.parse(res.value).choices[0].message.content, '{"a":1}');

    await init(router, { fetchImpl: stream(['cut'], 'max_tokens') });
    const truncated = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody(), userRoot()), truncated);
    assert.equal(truncated.statusCode, 500, String(truncated.value));
    assert.match(JSON.parse(truncated.value).error, /truncated/);
});

test('upstream failures stay terminal and are never retried with the key', async () => {
    const router = routerMock();
    let calls = 0;
    const fetchImpl = async () => { calls++; return new Response(JSON.stringify({ type: 'error', error: { type: 'not_found_error', message: 'Not found' } }), { status: 404 }); };
    await init(router, { fetchImpl, retryDelays: [1, 1] });
    const res = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody(), userRoot()), res);
    assert.equal(calls, 1);
    assert.equal(res.statusCode, 404);
    assert.match(JSON.parse(res.value).error, /HTTP 404: Not found/);
    assert.equal(JSON.stringify(res.value).includes('sk-test-secret'), false);

    const missingKey = responseMock();
    const emptyRoot = tempRoot('tale-fairy-empty-');
    let sent;
    await init(router, { fetchImpl: async (url, init) => { sent = init; return anthropicReply('ok'); } });
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody({ secret_id: 'missing' }), emptyRoot), missingKey);
    assert.equal(missingKey.statusCode, 400);
    assert.match(JSON.parse(missingKey.value).error, /planner key could not be found/);

    const keyless = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(anthropicBody({ secret_id: '' }), emptyRoot), keyless);
    assert.equal(keyless.statusCode, 200);
    assert.equal('x-api-key' in sent.headers, false);
});

test('the model catalog route lists Anthropic models without exposing the key', async () => {
    const router = routerMock();
    const seen = [];
    const fetchImpl = async url => {
        seen.push(url);
        return new Response(JSON.stringify(seen.length === 1
            ? { data: [{ id: 'claude-b', display_name: 'Claude B' }], has_more: true, last_id: 'claude-b' }
            : { data: [{ id: 'claude-a', display_name: 'Claude A' }], has_more: false }), { status: 200 });
    };
    await init(router, { fetchImpl });
    const res = responseMock();
    await router.routes.get('POST /planner-models')(request({ provider: 'anthropic', url: URL_BASE, secret_id: 'key-1', secret_slot: 'custom' }, userRoot()), res);
    assert.deepEqual(res.payload, { ok: true, models: [{ id: 'claude-a', name: 'Claude A' }, { id: 'claude-b', name: 'Claude B' }] });
    assert.equal(seen[0].pathname, '/cute/anthropic/v1/models');
    assert.equal(seen[0].searchParams.get('limit'), '1000');
    assert.equal(seen[0].searchParams.get('after_id'), null);
    assert.equal(seen[1].searchParams.get('after_id'), 'claude-b');

    const unsupported = responseMock();
    await router.routes.get('POST /planner-models')(request({ provider: 'openai', url: URL_BASE }, userRoot()), unsupported);
    assert.equal(unsupported.statusCode, 400);
});
