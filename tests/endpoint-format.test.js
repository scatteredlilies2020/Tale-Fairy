import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { anthropicMessages, anthropicMessagesUrl, anthropicModelsUrl, anthropicRequestBody, anthropicThinkingBudget,
    isMissingRoute, openAICompatibleCompletion, readAnthropicMessage } from '../plugin/anthropic.js';
import { isUnsupportedStructuredOutputError } from '../extension/output-negotiation.js';
import { init } from '../plugin/index.js';

const PROXY = 'http://127.0.0.1:17777/cute';
// SillyTavern reports an upstream failure as HTTP 500 with only the message.
const hosted = (message, status = 500) => new Response(JSON.stringify({ error: { message } }), { status, headers: { 'content-type': 'application/json' } });
const openaiReply = text => new Response(JSON.stringify({ choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }] }),
    { status: 200, headers: { 'content-type': 'application/json' } });
const anthropicReply = (text, extra = {}) => new Response(JSON.stringify({
    id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-test', stop_reason: 'end_turn',
    content: [{ type: 'text', text }], ...extra,
}), { status: 200, headers: { 'content-type': 'application/json' } });

test('Anthropic URLs accept a base, a versioned base, or the full messages route', () => {
    for (const input of [`${PROXY}/anthropic`, `${PROXY}/anthropic/`, `${PROXY}/anthropic/v1`, `${PROXY}/anthropic/v1/messages`]) {
        assert.equal(anthropicMessagesUrl(input), `${PROXY}/anthropic/v1/messages`);
    }
    assert.equal(anthropicModelsUrl(`${PROXY}/anthropic`), `${PROXY}/anthropic/v1/models`);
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
    assert.equal(anthropicThinkingBudget('minimal', 4096), 1024);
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

test('only a missing route switches wire format; other failures stay terminal', () => {
    for (const error of [new Error('Not found'), new Error('{"error":"Not found"}'), new Error('{"type":"error","error":{"type":"not_found_error","message":"Not found"}}'),
        new Error('Planner backend returned HTTP 500: {"error":{"message":"Not found"}}'), new Error('Planner backend returned HTTP 404: nope'),
        Object.assign(new Error('anything'), { status: 405 }), new Error('Method Not Allowed')]) {
        assert.equal(isMissingRoute(error), true, error.message);
    }
    for (const error of [new Error('invalid x-api-key'), new Error('Planner backend returned HTTP 401: {"error":{"message":"Unauthorized"}}'),
        new Error('{"error":{"message":"The model `x` does not exist","code":"model_not_found"}}'), new Error('Planner returned a truncated response.'),
        new Error('fetch failed'), Object.assign(new Error('overloaded'), { status: 529 }), new Error('')]) {
        assert.equal(isMissingRoute(error), false, error.message);
    }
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
function userRoot(secrets = { custom: [{ id: 'old', value: 'sk-stale', active: false }, { id: 'key-1', value: 'sk-test-secret', active: true }] }) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tale-fairy-format-'));
    tempRoots.push(root);
    if (secrets) fs.writeFileSync(path.join(root, 'secrets.json'), JSON.stringify(secrets));
    return root;
}

function request(body, root) {
    return { body, params: {}, query: {}, headers: { cookie: 'session=test', 'x-csrf-token': 'csrf' },
        socket: { localPort: 8000 }, user: { directories: { root } } };
}

// The browser's OpenAI-format direct request, exactly as the custom backend receives it.
function directBody(route, overrides = {}) {
    return {
        backendPath: '/api/backends/chat-completions/generate',
        request: {
            chat_completion_source: 'custom', model: 'claude-test', custom_url: `${PROXY}/${route}`,
            secret_id: 'key-1', stream: false, max_tokens: 20000, temperature: 0.7, reasoning_effort: 'low',
            custom_include_body: '{"reasoning_effort":"low"}',
            messages: [{ role: 'system', content: 'System' }, { role: 'user', content: 'Plan this' }],
            ...overrides,
        },
        meta: { chatId: 'chat-1', runKey: `run-${route}`, fingerprint: 'abc', messageCount: 2 },
    };
}

const HOSTED = 'http://127.0.0.1:8000/api/backends/chat-completions/generate';

// Upstream double: `routeMissing` endpoints answer the OpenAI route like the
// user's proxy does and only serve Anthropic Messages.
function upstream(routeMissing = true) {
    const calls = [];
    const fetchImpl = async (url, init) => {
        calls.push({ url: String(url), ...init });
        if (String(url) === HOSTED) return routeMissing ? hosted('Not found') : openaiReply('{"plan":"openai"}');
        if (String(url).endsWith('/v1/messages')) return anthropicReply('{"plan":"anthropic"}');
        return new Response('unreachable', { status: 500 });
    };
    return { calls, fetchImpl };
}

test('a missing OpenAI route retries the same request as Anthropic Messages and remembers the format', async () => {
    const router = routerMock();
    const remote = upstream();
    await init(router, { fetchImpl: remote.fetchImpl });
    const first = responseMock();
    const root = userRoot();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('auto-detect'), root), first);
    assert.equal(first.statusCode, 200, String(first.value));
    assert.equal(JSON.parse(first.value).choices[0].message.content, '{"plan":"anthropic"}');
    assert.ok(first.headers['X-Tale-Fairy-Job-Id']);

    assert.deepEqual(remote.calls.map(call => call.url), [HOSTED, `${PROXY}/auto-detect/v1/messages`]);
    const sent = remote.calls[1];
    assert.equal(sent.method, 'POST');
    assert.equal(sent.headers['x-api-key'], 'sk-test-secret');
    // Official Anthropic accepts x-api-key; many proxies read Bearer only.
    assert.equal(sent.headers.Authorization, 'Bearer sk-test-secret');
    assert.equal(sent.headers['anthropic-version'], '2023-06-01');
    const body = JSON.parse(sent.body);
    assert.equal(body.model, 'claude-test');
    assert.equal(body.system, 'System');
    assert.deepEqual(body.messages, [{ role: 'user', content: 'Plan this' }]);
    assert.deepEqual(body.thinking, { type: 'enabled', budget_tokens: 8192 });
    assert.equal(body.stream, true);
    assert.equal('temperature' in body, false);
    assert.equal('chat_completion_source' in body, false);
    assert.equal(JSON.stringify(first.value).includes('sk-test-secret'), false);

    // Same endpoint again: no wasted OpenAI attempt.
    const again = upstream();
    await init(router, { fetchImpl: again.fetchImpl });
    const second = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('auto-detect'), root), second);
    assert.equal(second.statusCode, 200, String(second.value));
    assert.deepEqual(again.calls.map(call => call.url), [`${PROXY}/auto-detect/v1/messages`]);

    // A different endpoint starts from SillyTavern's own backend again.
    const other = upstream(false);
    await init(router, { fetchImpl: other.fetchImpl });
    const native = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('native-openai'), userRoot()), native);
    assert.equal(native.statusCode, 200, String(native.value));
    assert.deepEqual(other.calls.map(call => call.url), [HOSTED]);
    assert.equal(JSON.parse(native.value).choices[0].message.content, '{"plan":"openai"}');
});

test('a remembered format that stops answering falls back, and two missing routes report the final failure', async () => {
    const router = routerMock();
    const root = userRoot();
    let remote = upstream();
    await init(router, { fetchImpl: remote.fetchImpl });
    const primed = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('recover-format'), root), primed);
    assert.equal(primed.statusCode, 200, String(primed.value));

    // The proxy now serves OpenAI again and dropped its Anthropic route.
    remote = upstream(false);
    const anthropicMissing = async (url, init) => String(url).endsWith('/v1/messages')
        ? new Response(JSON.stringify({ type: 'error', error: { type: 'not_found_error', message: 'Not found' } }), { status: 404 })
        : remote.fetchImpl(url, init);
    await init(router, { fetchImpl: anthropicMissing });
    const recovered = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('recover-format'), root), recovered);
    assert.equal(recovered.statusCode, 200, String(recovered.value));
    assert.equal(JSON.parse(recovered.value).choices[0].message.content, '{"plan":"openai"}');

    const none = await (async () => {
        const calls = [];
        const fetchImpl = async (url, init) => {
            calls.push(String(url));
            return String(url) === HOSTED ? hosted('Not found')
                : new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
        };
        return { calls, fetchImpl };
    })();
    await init(router, { fetchImpl: none.fetchImpl });
    const failed = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('nothing-there'), userRoot()), failed);
    assert.equal(failed.statusCode, 404, String(failed.value));
    assert.match(JSON.parse(failed.value).error, /HTTP 404: .*Not found/);
    assert.deepEqual(none.calls, [HOSTED, `${PROXY}/nothing-there/v1/messages`]);
});

test('failures other than a missing route never trigger the other format or retry with the key', async () => {
    const router = routerMock();
    const calls = [];
    const fetchImpl = async url => {
        calls.push(String(url));
        return String(url) === HOSTED ? hosted('Invalid API key', 401)
            : new Response(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }), { status: 401 });
    };
    await init(router, { fetchImpl, retryDelays: [1, 1] });
    const rejected = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('bad-key'), userRoot()), rejected);
    assert.equal(rejected.statusCode, 401);
    assert.match(JSON.parse(rejected.value).error, /Invalid API key/);
    assert.deepEqual(calls, [HOSTED]);

    // Once the format is known, its own errors are final too.
    const root = userRoot();
    calls.length = 0;
    const primed = upstream();
    await init(router, { fetchImpl: primed.fetchImpl });
    const ok = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('known-format'), root), ok);
    assert.equal(ok.statusCode, 200, String(ok.value));
    const onlyAnthropic = async url => {
        calls.push(String(url));
        return new Response(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }), { status: 401 });
    };
    await init(router, { fetchImpl: onlyAnthropic });
    const final = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('known-format'), root), final);
    assert.equal(final.statusCode, 401);
    assert.match(JSON.parse(final.value).error, /invalid x-api-key/);
    assert.deepEqual(calls, [`${PROXY}/known-format/v1/messages`]);
    assert.equal(JSON.stringify(final.value).includes('sk-test-secret'), false);
});

test('native json_schema output is reported as unsupported instead of sent without its instructions', async () => {
    const router = routerMock();
    const remote = upstream();
    await init(router, { fetchImpl: remote.fetchImpl });
    const res = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('strict-schema', { json_schema: { name: 'plan', value: { type: 'object' } } }), userRoot()), res);
    // The browser's negotiation recognises this and moves to a prompt-carried schema.
    const error = JSON.parse(res.value).error;
    assert.equal(isUnsupportedStructuredOutputError(new Error(error)), true, error);
    assert.deepEqual(remote.calls.map(call => call.url), [HOSTED]);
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
    const stream = (blocks, stop) => async url => String(url) === HOSTED ? hosted('Not found')
        : new Response(events(blocks, stop), { status: 200, headers: { 'content-type': 'text/event-stream' } });

    await init(router, { fetchImpl: stream(['{"a":', '1}']) });
    const res = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('stream-ok'), userRoot()), res);
    assert.equal(res.statusCode, 200, String(res.value));
    assert.equal(JSON.parse(res.value).choices[0].message.content, '{"a":1}');

    await init(router, { fetchImpl: stream(['cut'], 'max_tokens') });
    const truncated = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('stream-cut'), userRoot()), truncated);
    assert.equal(truncated.statusCode, 500, String(truncated.value));
    assert.match(JSON.parse(truncated.value).error, /truncated/);
});

test('a missing saved key is sent keyless, using the custom slot only when no id was saved', async () => {
    const router = routerMock();
    const emptyRoot = userRoot({});
    let sent;
    const fetchImpl = async (url, init) => {
        if (String(url) === HOSTED) return hosted('Not found');
        sent = init;
        return anthropicReply('ok');
    };
    await init(router, { fetchImpl });
    const byId = responseMock();
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('no-key', { secret_id: 'missing' }), emptyRoot), byId);
    assert.equal(byId.statusCode, 200, String(byId.value));
    assert.equal('x-api-key' in sent.headers, false);

    // Forks name the slot differently; the plugin still finds the active custom key.
    const forkRoot = userRoot({ api_key_custom: [{ id: 'fork', value: 'sk-fork', active: true }] });
    await router.routes.get('POST /planner-jobs/generate')(request(directBody('fork-slot', { secret_id: '' }), forkRoot), responseMock());
    assert.equal(sent.headers['x-api-key'], 'sk-fork');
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
    await router.routes.get('POST /planner-models')(request({ provider: 'anthropic', url: `${PROXY}/anthropic`, secret_id: 'key-1' }, userRoot()), res);
    assert.deepEqual(res.payload, { ok: true, models: [{ id: 'claude-a', name: 'Claude A' }, { id: 'claude-b', name: 'Claude B' }] });
    assert.equal(seen[0].pathname, '/cute/anthropic/v1/models');
    assert.equal(seen[0].searchParams.get('limit'), '1000');
    assert.equal(seen[1].searchParams.get('after_id'), 'claude-b');

    const unsupported = responseMock();
    await router.routes.get('POST /planner-models')(request({ provider: 'openai', url: `${PROXY}/anthropic` }, userRoot()), unsupported);
    assert.equal(unsupported.statusCode, 400);
});
