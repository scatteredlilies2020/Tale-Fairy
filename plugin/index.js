import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createStorageMigrationManager, publicStorageMigration } from './storage-migration.js';
import { createResearchKeyStore, KEYED_ENGINES, RESEARCH_LIMITS, runResearch } from './research.js';
import { anthropicErrorText, anthropicHeaders, anthropicMessagesUrl, anthropicModelsUrl, anthropicRequestBody,
    isAnthropicStreamEvent, isMissingRoute, normalizeAnthropicModels, openAICompatibleCompletion, readAnthropicMessage } from './anthropic.js';

const PLUGIN = 'tale-fairy';
const VERSION = '0.20.24';
const SECRETS_FILE = 'secrets.json';
const storageMigration = createStorageMigrationManager();
// Canon research. The engine key stays on the server; confirmed Fandom wikis
// are remembered per process so each lookup does not repeat discovery.
const researchKeys = createResearchKeyStore();
const fandomWikis = new Map();
const jobs = new Map();
// Which wire format last answered for a user's direct endpoint. Keyed by user
// root and URL so one user's proxy never biases another's connection.
const endpointFormats = new Map();
const MAX_FINISHED_JOBS = 40;
const MAX_RESPONSE_BYTES = 32 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 4 * 60 * 1000;
// A browser may ask for a longer or shorter wait for its own jobs, within
// these bounds, through the extension's Planner retry wait setting.
const REQUEST_TIMEOUT_LIMITS_MS = [60 * 1000, 30 * 60 * 1000];
const ALLOWED_BACKENDS = new Set([
    '/api/backends/chat-completions/generate',
    '/api/backends/text-completions/generate',
    '/api/backends/kobold/generate',
    '/api/backends/koboldhorde/generate',
]);

export const info = {
    id: PLUGIN,
    name: 'Tale Fairy',
    description: 'Browser-independent Tale Fairy planner jobs.',
};

function belongsTo(req, job) {
    return Boolean(job && job.userRoot === req.user.directories.root);
}

// Mirror SillyTavern's own secrets.json selection without importing server
// internals, so the key never reaches the browser or a log line. A saved Tale
// Fairy secret id wins; otherwise the active entry of the named slot is used.
function readPlannerSecret(req, id, slot) {
    try {
        const file = path.join(req.user?.directories?.root || '', SECRETS_FILE);
        if (!fs.existsSync(file)) return '';
        const secrets = JSON.parse(fs.readFileSync(file, 'utf8'));
        const lists = Object.values(secrets || {}).filter(Array.isArray);
        if (id) {
            for (const list of lists) {
                const named = list.find(entry => entry?.id === id && typeof entry.value === 'string');
                if (named) return named.value;
            }
        }
        // Without a slot name, only SillyTavern's custom-endpoint key qualifies.
        const names = slot ? [slot] : Object.keys(secrets || {}).filter(key => /custom/iu.test(key));
        for (const name of names) {
            const entries = Array.isArray(secrets?.[name]) ? secrets[name] : [];
            const selected = entries.find(entry => entry?.active) || entries.at(-1);
            if (typeof selected?.value === 'string') return selected.value;
        }
        return '';
    } catch {
        return '';
    }
}

function endpointFormatKey(userRoot, url) {
    return `${userRoot}\n${String(url || '').trim().replace(/\/+$/, '')}`;
}

// A direct custom endpoint may speak either wire format. Resolve the key once
// so a fallback to Anthropic Messages can be sent from the same job.
function directEndpoint(req, request, backendPath) {
    if (backendPath !== '/api/backends/chat-completions/generate' || request.chat_completion_source !== 'custom' || !String(request.custom_url || '').trim()) return null;
    return { key: readPlannerSecret(req, request.secret_id, request.secret_slot) };
}

// The browser's choice is advice: anything missing, malformed or extreme
// keeps the server default instead of failing the job.
function requestedTimeoutMs(value, fallback) {
    return typeof value === 'number' && Number.isFinite(value) && value > 0
        ? Math.min(REQUEST_TIMEOUT_LIMITS_MS[1], Math.max(REQUEST_TIMEOUT_LIMITS_MS[0], Math.round(value)))
        : fallback;
}

function publicJob(job) {
    return {
        id: job.id,
        chatId: job.chatId,
        runKey: job.runKey,
        status: job.status,
        meta: job.meta,
        text: job.status === 'complete' ? job.text : '',
        rejectedText: job.status === 'error' ? job.text : '',
        error: job.error || '',
        acknowledged: Boolean(job.acknowledged),
        createdAt: job.createdAt,
        completedAt: job.completedAt || null,
        attempts: job.attempts || 0,
        maxAttempts: job.meta.campaign && Number.isFinite(job.maxNetworkAttempts) ? job.maxNetworkAttempts : job.meta.campaign ? null : 1,
        attemptStartedAt: job.attemptStartedAt || null,
        inactivityTimeoutMs: job.requestTimeoutMs,
        retryAt: job.retryAt || null,
    };
}

function internalBackend(req, requestedPath) {
    const port = Number(req.socket?.localPort);
    if (!Number.isInteger(port) || port <= 0) {
        throw Object.assign(new Error('Could not resolve the SillyTavern server port.'), { status: 500 });
    }
    const headers = { 'Content-Type': 'application/json' };
    for (const name of ['cookie', 'x-csrf-token', 'authorization']) {
        if (req.headers[name]) headers[name] = req.headers[name];
    }
    const backendPath = String(requestedPath || '/api/backends/chat-completions/generate');
    if (!ALLOWED_BACKENDS.has(backendPath)) {
        throw Object.assign(new Error('Unsupported SillyTavern planner backend.'), { status: 400 });
    }
    return { url: `http://127.0.0.1:${port}${backendPath}`, headers };
}

function isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isReasoningBlock(value) {
    const type = String(value?.type || '').toLowerCase();
    return type.includes('reasoning') || type.includes('thinking');
}

function finalBlockText(value) {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map(finalBlockText).filter(Boolean).join('');
    if (!isRecord(value) || isReasoningBlock(value)) return '';
    if (typeof value.text === 'string') return value.text;
    if (typeof value.text?.value === 'string') return value.text.value;
    if (typeof value.output_text === 'string') return value.output_text;
    if ([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].includes(value.contract_version) || value.scene) return JSON.stringify(value);
    if (value.content !== undefined) return finalBlockText(value.content);
    return '';
}

function addCandidate(candidates, value) {
    const text = finalBlockText(value);
    if (text.trim()) candidates.push(text);
}

function completionText(payload) {
    if (typeof payload === 'string') return payload;
    const roots = [];
    const seen = new Set();
    const queue = [payload];
    while (queue.length && roots.length < 8) {
        const root = queue.shift();
        if (!isRecord(root) || seen.has(root)) continue;
        seen.add(root);
        roots.push(root);
        for (const key of ['data', 'response', 'result']) {
            if (isRecord(root[key])) queue.push(root[key]);
        }
    }

    const candidates = [];
    for (const root of roots) {
        for (const choice of Array.isArray(root.choices) ? root.choices : []) {
            const message = choice?.message;
            addCandidate(candidates, message?.content);
            for (const call of Array.isArray(message?.tool_calls) ? message.tool_calls : []) {
                addCandidate(candidates, call?.function?.arguments);
            }
            addCandidate(candidates, message?.function_call?.arguments);
            addCandidate(candidates, choice?.text);
        }
        for (const candidate of Array.isArray(root.candidates) ? root.candidates : []) {
            const parts = candidate?.content?.parts;
            if (Array.isArray(parts)) addCandidate(candidates, parts.filter(part => !part?.thought));
        }
        addCandidate(candidates, root.output_text);
        for (const item of Array.isArray(root.output) ? root.output : []) {
            if (isReasoningBlock(item)) continue;
            addCandidate(candidates, item?.content);
            addCandidate(candidates, item?.text);
        }
        addCandidate(candidates, root.message?.content);
        addCandidate(candidates, root.content);
        addCandidate(candidates, root.text);
        for (const result of Array.isArray(root.results) ? root.results : []) addCandidate(candidates, result?.text);
        if ([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].includes(root.contract_version) || root.scene) addCandidate(candidates, root);
    }
    return candidates[0]?.trim() || '';
}

function streamCompletionText(payload) {
    // Anthropic events index content blocks, not choices: thinking is block 0
    // and the visible text often follows as block 1.
    if (payload?.type === 'content_block_delta' && payload?.delta?.type === 'text_delta') return typeof payload.delta.text === 'string' ? payload.delta.text : '';
    if (payload?.type === 'content_block_start' && payload?.content_block?.type === 'text') return typeof payload.content_block.text === 'string' ? payload.content_block.text : '';
    if (payload?.index != null && payload.index !== 0) return '';
    if (payload?.type === 'text-delta') return typeof payload.text === 'string' ? payload.text : '';
    if (isReasoningBlock(payload)) return '';
    const choice = payload?.choices?.[0];
    const choiceText = finalBlockText(choice?.delta?.content)
        || finalBlockText(choice?.message?.content)
        || finalBlockText(choice?.text);
    if (choiceText) return choiceText;
    if (payload?.type === 'response.output_text.delta' && typeof payload.delta === 'string') return payload.delta;
    const parts = payload?.candidates?.[0]?.content?.parts;
    if (Array.isArray(parts)) return parts.filter(part => !part?.thought).map(part => part?.text || '').join('');
    return '';
}

function jsonCompletionResponse(text) {
    return Buffer.from(JSON.stringify({
        choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
    }));
}

function completionIsTruncated(payload) {
    const queue = [payload], seen = new Set();
    for (let count = 0; queue.length && count < 16; count++) {
        const value = queue.shift();
        if (!isRecord(value) || seen.has(value)) continue;
        seen.add(value);
        const reason = String(value.finish_reason || value.finishReason || value.stop_reason || value.delta?.stop_reason || '').toLowerCase();
        if (['length', 'max_tokens', 'max_output_tokens'].includes(reason)
            || value.status === 'incomplete' || value.incomplete_details) return true;
        for (const key of ['data', 'response', 'result', 'choices', 'candidates']) {
            if (Array.isArray(value[key])) queue.push(...value[key]);
            else if (value[key]) queue.push(value[key]);
        }
    }
    return false;
}

async function readEventStream(upstream, job, touchTimeout) {
    const decoder = new TextDecoder();
    let pending = '';
    let output = '';
    let fallbackRaw = '';
    let sawEventData = false;
    let sawReasoning = false;
    let sawSdkEvent = false;
    let sdkFinished = false;
    let exhaustedOutputBudget = false;
    let totalBytes = 0;
    const eventStream = /text\/event-stream/i.test(upstream.headers.get('content-type') || '');

    const consume = (event) => {
        const dataLines = event.split(/\r?\n/).filter(line => line.startsWith('data:'));
        if (!dataLines.length) return;
        sawEventData = true;
        const data = dataLines
            .map(line => line.slice(5).trimStart())
            .join('\n')
            .trim();
        if (!data || data === '[DONE]') return;
        let payload;
        try { payload = JSON.parse(data); }
        catch { return; }
        if (payload?.error) throw new Error(payload.error?.message || String(payload.error));
        const anthropicEvent = isAnthropicStreamEvent(payload);
        if (anthropicEvent) sawSdkEvent = true;
        if (payload?.index != null && !anthropicEvent && payload.index !== 0) return;
        if (['text-start', 'text-delta', 'text-end', 'reasoning-start', 'reasoning-delta', 'reasoning-end', 'finish'].includes(payload?.type)) sawSdkEvent = true;
        if (payload?.type === 'finish' || payload?.type === 'message_stop') sdkFinished = true;
        if (payload?.type === 'abort') throw new Error('Planner stream was aborted.');
        const choice = payload?.choices?.[0];
        const finishReason = String(choice?.finish_reason || payload?.finish_reason || '').toLowerCase();
        const incompleteReason = String(payload?.incomplete_details?.reason || payload?.response?.incomplete_details?.reason || '').toLowerCase();
        const reasoning = Boolean(choice?.delta?.reasoning_content || choice?.delta?.reasoning)
            || (payload?.type === 'reasoning-delta' && Boolean(payload.text))
            || isReasoningBlock(payload)
            || isReasoningBlock(payload?.delta)
            || (Array.isArray(payload?.response?.output) && payload.response.output.some(isReasoningBlock));
        sawReasoning ||= reasoning;
        exhaustedOutputBudget ||= completionIsTruncated(payload) || ['length', 'max_tokens', 'max_output_tokens'].includes(finishReason)
            || /(?:max.*(?:token|output)|token.*limit)/u.test(incompleteReason);
        const fragment = streamCompletionText(payload);
        // Provider output and reasoning are progress. Heartbeat/comment bytes
        // alone must not keep a stalled request alive indefinitely.
        if (fragment || reasoning) touchTimeout();
        if (fragment) output += fragment;
        else if (!output && /(?:completed|done)$/iu.test(String(payload?.type || ''))) output = completionText(payload);
    };

    for await (const chunk of upstream.body) {
        job.controller.signal.throwIfAborted();
        const bytes = Buffer.from(chunk);
        totalBytes += bytes.byteLength;
        if (totalBytes > MAX_RESPONSE_BYTES) throw new Error('Tale Fairy planner response exceeded the 32 MB safety limit.');
        job.receivedBytes = totalBytes;
        job.lastActivityAt = new Date().toISOString();
        if (!eventStream) touchTimeout();
        const decoded = decoder.decode(bytes, { stream: true });
        if (!sawEventData) fallbackRaw += decoded;
        pending += decoded;
        const events = pending.split(/\r?\n\r?\n/);
        pending = events.pop() || '';
        for (const event of events) consume(event);
        if (sawEventData) fallbackRaw = '';
    }
    const finalDecoded = decoder.decode();
    if (!sawEventData) fallbackRaw += finalDecoded;
    pending += finalDecoded;
    if (pending.trim()) consume(pending);
    if (sawSdkEvent && !sdkFinished) throw new Error('Planner SDK stream closed before generation finished.');
    return { text: output.trim(), fallbackRaw: sawEventData ? '' : fallbackRaw, sawReasoning, exhaustedOutputBudget };
}

async function readResponseBytes(upstream, job, touchTimeout, trackOutput = true) {
    const chunks = [];
    let size = 0;
    for await (const chunk of upstream.body) {
        job.controller.signal.throwIfAborted();
        const bytes = Buffer.from(chunk);
        size += bytes.length;
        if (size > MAX_RESPONSE_BYTES) throw new Error('Tale Fairy planner response exceeded the 32 MB safety limit.');
        if (trackOutput) job.receivedBytes = size;
        touchTimeout();
        chunks.push(bytes);
    }
    return Buffer.concat(chunks, size);
}

function sendCompletion(res, job, status, contentType, bytes) {
    if (!res.destroyed && !res.headersSent) {
        res.status(status);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Tale-Fairy-Job-Id', job.id);
        res.setHeader('Access-Control-Expose-Headers', 'X-Tale-Fairy-Job-Id');
    }
    if (!res.destroyed && !res.writableEnded) res.end(bytes);
}

// Anthropic Messages transport. The reply is normalized to the OpenAI-style
// completion the browser and job recovery already read.
async function collectAnthropic(job, res, touchTimeout, url) {
    // Prompt-only and json_object modes carry their schema in the prompt; a
    // native json_schema request has no instruction text to convert.
    if (job.request.json_schema) {
        throw Object.assign(new Error('json_schema structured output is unsupported by Anthropic-format endpoints; retry without it.'), { code: 'TF_UNSUPPORTED_OUTPUT' });
    }
    const body = anthropicRequestBody(job.request);
    const upstream = await job.fetchImpl(url, {
        method: 'POST',
        headers: anthropicHeaders(job.endpoint.key),
        body: JSON.stringify(body),
        signal: job.controller.signal,
    });
    job.controller.signal.throwIfAborted();
    const contentType = upstream.headers.get('content-type') || 'application/json';
    if (!upstream.ok) {
        const bytes = await readResponseBytes(upstream, job, touchTimeout, false);
        throw Object.assign(new Error(`Planner backend returned HTTP ${upstream.status}: ${anthropicErrorText(bytes.toString('utf8'))}`), { status: upstream.status });
    }

    let bytes;
    if (/text\/event-stream/i.test(contentType)) {
        const streamed = await readEventStream(upstream, job, touchTimeout);
        job.controller.signal.throwIfAborted();
        job.text = streamed.text;
        if (!job.text && streamed.fallbackRaw.trim()) {
            const message = readAnthropicMessage(JSON.parse(streamed.fallbackRaw));
            if (message.finishReason === 'length') throw new Error('Planner returned a truncated response.');
            job.text = message.text;
        }
        if (!job.text && streamed.exhaustedOutputBudget) throw new Error('Planner exhausted its output budget before producing final content.');
        if (streamed.exhaustedOutputBudget) throw new Error('Planner returned a truncated response.');
        if (!job.text && streamed.sawReasoning) throw new Error('Planner stream produced reasoning but completed without final content.');
        if (!job.text) throw new Error('Planner stream completed without final content.');
        job.status = 'complete';
        bytes = jsonCompletionResponse(job.text);
    } else {
        const raw = (await readResponseBytes(upstream, job, touchTimeout)).toString('utf8');
        job.controller.signal.throwIfAborted();
        let payload;
        try { payload = raw ? JSON.parse(raw) : {}; }
        catch { throw new Error('Planner backend returned a non-JSON response.'); }
        const message = readAnthropicMessage(payload);
        if (message.finishReason === 'length') throw new Error('Planner returned a truncated response.');
        if (!message.text) throw new Error('Planner completed without final content.');
        job.text = message.text;
        job.status = 'complete';
        bytes = Buffer.from(JSON.stringify(openAICompatibleCompletion(message)));
    }
    sendCompletion(res, job, upstream.status, 'application/json; charset=utf-8', bytes);
}

function trimJobs() {
    const finished = [...jobs.values()]
        .filter(job => ['complete', 'error', 'cancelled'].includes(job.status))
        .sort((a, b) => String(b.completedAt || '').localeCompare(String(a.completedAt || '')));
    for (const job of finished.slice(MAX_FINISHED_JOBS)) jobs.delete(job.id);
}

async function runAttempt(job, res) {
    job.status = 'processing';
    job.attempts++;
    job.retryAt = null;
    job.attemptStartedAt = new Date().toISOString();
    // Isolate each attempt: adapters can ignore abort or resolve after a retry
    // has started. Late reads must never alter the live job or its controller.
    const attempt = { ...job, receivedBytes: 0, text: '' };
    const { controller } = attempt;
    const { signal } = controller;
    let timer, onAbort;
    const timeout = message => controller.abort(Object.assign(new Error(message), { name: 'TimeoutError' }));
    const touchTimeout = () => {
        clearTimeout(timer);
        if (!signal.aborted) timer = setTimeout(() => timeout('Tale Fairy planner request timed out waiting for data.'), job.requestTimeoutMs);
    };
    const aborted = new Promise((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener('abort', onAbort, { once: true });
    });
    touchTimeout();
    try {
        signal.throwIfAborted();
        // Race the work itself, rather than relying on fetch/body cancellation
        // to settle. Even a non-cooperative upstream releases the retry loop.
        await Promise.race([collectAttempt(attempt, res, touchTimeout), aborted]);
        signal.throwIfAborted();
        job.status = attempt.status;
        job.text = attempt.text;
    } finally {
        job.receivedBytes = attempt.receivedBytes;
        if (!signal.aborted) job.text = attempt.text;
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
    }
}

async function collectAttempt(job, res, touchTimeout) {
    return job.endpoint ? collectDirect(job, res, touchTimeout) : collectHosted(job, res, touchTimeout);
}

// One direct request, in the wire format this endpoint last accepted. A
// missing-route reply switches formats inside the same job, so the planner's
// reserved attempt never fails merely for speaking the other dialect.
async function collectDirect(job, res, touchTimeout) {
    const cacheKey = endpointFormatKey(job.userRoot, job.request.custom_url);
    const formats = endpointFormats.get(cacheKey) === 'anthropic' ? ['anthropic', 'hosted'] : ['hosted', 'anthropic'];
    for (const [index, format] of formats.entries()) {
        job.receivedBytes = 0;
        job.text = '';
        try {
            if (format === 'anthropic') await collectAnthropic(job, res, touchTimeout, anthropicMessagesUrl(job.request.custom_url));
            else await collectHosted(job, res, touchTimeout);
        } catch (error) {
            if (job.controller.signal.aborted || index === formats.length - 1 || !isMissingRoute(error)) throw error;
            continue;
        }
        endpointFormats.set(cacheKey, format);
        return;
    }
}

// SillyTavern's own backend performs the request with the browser's settings.
async function collectHosted(job, res, touchTimeout) {
    job.receivedBytes = 0;
    job.text = '';
    const upstream = await job.fetchImpl(job.backendUrl, {
        method: 'POST',
        headers: job.backendHeaders,
        body: JSON.stringify(job.request),
        signal: job.controller.signal,
    });
    job.controller.signal.throwIfAborted();
    const contentType = upstream.headers.get('content-type') || 'application/json';
    if (!upstream.ok) {
        const bytes = await readResponseBytes(upstream, job, touchTimeout, false);
        const raw = bytes.toString('utf8');
        throw Object.assign(new Error(`Planner backend returned HTTP ${upstream.status}: ${raw.slice(0, 500)}`), { status: upstream.status });
    }

    if (job.request.stream || /text\/event-stream/i.test(contentType)) {
        const streamed = await readEventStream(upstream, job, touchTimeout);
        job.controller.signal.throwIfAborted();
        job.text = streamed.text;
        let responseBytes;
        if (!job.text && streamed.fallbackRaw.trim()) {
            let payload;
            try { payload = JSON.parse(streamed.fallbackRaw); }
            catch { throw new Error('Planner backend returned neither an event stream nor JSON.'); }
            if (payload?.error) throw new Error(payload.error?.message || payload.error);
            job.text = completionText(payload);
            if (completionIsTruncated(payload)) throw new Error('Planner returned a truncated response.');
            responseBytes = Buffer.from(streamed.fallbackRaw);
        }
        if (!job.text && streamed.exhaustedOutputBudget) throw new Error('Planner exhausted its output budget before producing final content.');
        if (streamed.exhaustedOutputBudget) throw new Error('Planner returned a truncated response.');
        if (!job.text && streamed.sawReasoning) throw new Error('Planner stream produced reasoning but completed without final content.');
        if (!job.text) throw new Error('Planner stream completed without final content.');
        job.status = 'complete';
        const bytes = responseBytes || jsonCompletionResponse(job.text);
        if (!res.destroyed && !res.headersSent) {
            res.status(upstream.status);
            res.setHeader('Content-Type', responseBytes ? contentType : 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.setHeader('X-Tale-Fairy-Job-Id', job.id);
            res.setHeader('Access-Control-Expose-Headers', 'X-Tale-Fairy-Job-Id');
        }
        if (!res.destroyed && !res.writableEnded) res.end(bytes);
        return;
    }

    const bytes = await readResponseBytes(upstream, job, touchTimeout);
    job.controller.signal.throwIfAborted();
    const raw = bytes.toString('utf8');
    let payload;
    try { payload = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error('Planner backend returned a non-JSON response.'); }
    if (payload?.error) throw new Error(payload.error?.message || payload.error);
    job.text = completionText(payload);
    if (completionIsTruncated(payload)) throw new Error('Planner returned a truncated response.');
    if (!job.text) throw new Error('Planner completed without final content.');
    job.status = 'complete';
    if (!res.destroyed && !res.headersSent) {
        res.status(upstream.status);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Tale-Fairy-Job-Id', job.id);
        res.setHeader('Access-Control-Expose-Headers', 'X-Tale-Fairy-Job-Id');
    }
    if (!res.destroyed && !res.writableEnded) res.end(bytes);
}

function transientFailure(error, job) {
    // Only unfinished transport attempts retry. A complete invalid response
    // stays terminal; retrying a connection never buys a semantic repair.
    if (job.controller.signal.reason?.name === 'TimeoutError') return true;
    if (/\b(?:400|401|403|404|422)\b|unauthori[sz]ed|invalid (?:api )?key|invalid model/iu.test(error.message)) return false;
    // Some host backends report upstream transport failure as HTTP 200.
    if (error.message === 'true') return true;
    return [408, 429, 500, 502, 503, 504, 529].includes(Number(error.status))
        || error.name === 'TypeError' && /fetch failed|network|terminated/i.test(error.message)
        || /connection (?:closed|reset)|socket hang up|failed to fetch|network error|bad gateway|temporarily unavailable/iu.test(error.message)
        || ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.cause?.code || error.code);
}

async function run(job, res) {
    try {
        for (;;) {
            try {
                job.controller.signal.throwIfAborted();
                await runAttempt(job, res);
                job.error = '';
                break;
            } catch (error) {
                if (job.cancelled || !job.meta.campaign || job.attempts >= job.maxNetworkAttempts || !transientFailure(error, job)) throw error;
                const delay = job.retryDelays[Math.min(job.attempts - 1, job.retryDelays.length - 1)] ?? 60000;
                job.controller = new AbortController();
                job.status = 'retry_wait';
                job.error = error.message;
                job.retryAt = new Date(Date.now() + delay).toISOString();
                await sleep(delay, undefined, { signal: job.controller.signal });
            }
        }
    } catch (error) {
        job.status = job.cancelled || error?.name === 'AbortError' ? 'cancelled' : 'error';
        job.error = job.status === 'cancelled' ? 'Planner job cancelled.' : error.message || String(error);
        if (!res.destroyed && !res.headersSent) res.status(Number(error.status) || 500).json({ error: job.error });
        else if (!res.destroyed && !res.writableEnded) res.end();
    } finally {
        job.retryAt = null;
        job.completedAt = new Date().toISOString();
        job.request = null;
        job.backendHeaders = null;
        job.endpoint = null;
        trimJobs();
    }
}

function sendError(res, error) {
    const status = Number(error.status) || 500;
    if (status >= 500) console.error(`[${PLUGIN}]`, error);
    res.status(status).json({ ok: false, error: error.message || String(error) });
}

export async function init(router, { fetchImpl = fetch, retryDelays = [15000, 60000], requestTimeoutMs = REQUEST_TIMEOUT_MS, maxNetworkAttempts = Infinity, researchLimits = RESEARCH_LIMITS } = {}) {
    router.get('/health', (_req, res) => {
        res.json({ ok: true, plugin: PLUGIN, version: VERSION, detachedPlanner: true, campaignJobs: 1, futureJobs: 1, storageMigration: 1, storageMaintenance: 1, research: 1 });
    });

    router.post('/planner-models', async (req, res) => {
        try {
            // Anthropic lists models at /v1/models, which SillyTavern's OpenAI
            // status route cannot reach. The saved key stays on the server.
            const body = req.body || {};
            if (body.provider !== 'anthropic') throw Object.assign(new Error('Unsupported planner model catalog.'), { status: 400 });
            const base = anthropicMessagesUrl(body.url);
            const headers = { ...anthropicHeaders(readPlannerSecret(req, body.secret_id, body.secret_slot)), Accept: 'application/json' };
            const catalog = new Map();
            let afterId = '';
            for (let page = 0; page < 10; page++) {
                const pageUrl = new URL(anthropicModelsUrl(base));
                pageUrl.searchParams.set('limit', '1000');
                if (afterId) pageUrl.searchParams.set('after_id', afterId);
                const upstream = await fetchImpl(pageUrl, { method: 'GET', headers, signal: AbortSignal.timeout(15000) });
                const raw = await upstream.text();
                if (!upstream.ok) throw Object.assign(new Error(`Model list request failed (HTTP ${upstream.status}): ${anthropicErrorText(raw)}`), { status: 502 });
                let payload;
                try { payload = JSON.parse(raw); } catch { throw Object.assign(new Error('The model endpoint returned an invalid JSON response.'), { status: 502 }); }
                if (payload?.error) throw Object.assign(new Error(String(payload.error?.message || payload.error)), { status: 502 });
                for (const model of normalizeAnthropicModels(payload)) catalog.set(model.id, model);
                afterId = payload?.has_more && payload?.last_id ? String(payload.last_id) : '';
                if (!afterId) break;
            }
            const models = [...catalog.values()].sort((a, b) => a.id.localeCompare(b.id));
            if (!models.length) throw Object.assign(new Error('The endpoint returned no models.'), { status: 502 });
            res.json({ ok: true, models });
        } catch (error) { sendError(res, error); }
    });

    router.post('/research', async (req, res) => {
        try {
            const body = req.body || {};
            const engine = body.engine && typeof body.engine === 'object' && !Array.isArray(body.engine) ? body.engine : {};
            const saved = researchKeys.read(req.user?.directories);
            const result = await runResearch({
                plan: body.plan,
                engine: { provider: engine.provider, searxngUrl: engine.searxngUrl },
                key: saved?.key || '',
                wikipediaLanguage: body.wikipediaLanguage,
                customWikiUrl: typeof body.customWikiUrl === 'string' ? body.customWikiUrl : '',
            }, { fetchImpl, limits: researchLimits, cache: fandomWikis });
            res.json({ ok: true, sources: result.sources, notices: result.notices, wikis: result.wikis, engine: result.engine });
        } catch (error) { sendError(res, error); }
    });

    // The key is written beneath the signed-in user's data directory and is
    // never echoed back; the response only names the configured engine.
    router.post('/research-key', (req, res) => {
        try {
            const provider = String(req.body?.provider || '');
            if (!KEYED_ENGINES.includes(provider)) throw Object.assign(new Error('Unsupported research engine.'), { status: 400 });
            const saved = researchKeys.save(req.user?.directories, { provider, key: req.body?.key });
            res.json({ ok: true, engine: { provider: saved.provider, configured: true } });
        } catch (error) { sendError(res, error); }
    });

    router.get('/research-key', (req, res) => {
        try {
            const saved = researchKeys.read(req.user?.directories);
            res.json({ ok: true, engine: saved ? { provider: saved.provider, configured: true } : { provider: 'none', configured: false } });
        } catch (error) { sendError(res, error); }
    });

    router.delete('/research-key', (req, res) => {
        try {
            researchKeys.clear(req.user?.directories);
            res.json({ ok: true, engine: { provider: 'none', configured: false } });
        } catch (error) { sendError(res, error); }
    });

    router.post('/storage-migration', (req, res) => {
        try {
            // Paths always come from authenticated ST user directories, never
            // request data. Concurrent tabs join one finite, server-owned run.
            const job = storageMigration.start(req.user?.directories, { retry: req.body?.retry === true, maintenance: req.body?.maintenance === true });
            res.json({ ok: true, migration: publicStorageMigration(job.state) });
        } catch (error) { sendError(res, error); }
    });

    router.get('/storage-migration', (req, res) => {
        try { res.json({ ok: true, migration: publicStorageMigration(storageMigration.status(req.user?.directories)) }); }
        catch (error) { sendError(res, error); }
    });

    router.post('/planner-jobs/generate', async (req, res) => {
        try {
            const request = req.body?.request;
            const suppliedMeta = req.body?.meta;
            if (!request || typeof request !== 'object' || Array.isArray(request)
                || !suppliedMeta || typeof suppliedMeta !== 'object'
                || !String(suppliedMeta.chatId || '') || !String(suppliedMeta.runKey || '')) {
                throw Object.assign(new Error('Detached planning requires a request, chat id, and run key.'), { status: 400 });
            }
            delete request._taleFairyPlanner;
            const backendPath = String(req.body?.backendPath || '/api/backends/chat-completions/generate');
            request.stream = backendPath === '/api/backends/chat-completions/generate';
            const backend = internalBackend(req, backendPath);
            let campaign;
            if (suppliedMeta.campaign) {
                const saved = suppliedMeta.campaign;
                if (saved.version !== 1 || !isRecord(saved.input) || !isRecord(saved.source)
                    || saved.kind !== undefined && !['current', 'future'].includes(saved.kind)
                    || saved.source.chatId !== suppliedMeta.chatId || typeof saved.stateFingerprint !== 'string'
                    || typeof saved.requestSignature !== 'string' || JSON.stringify(saved).length > 2 * 1024 * 1024) {
                    throw Object.assign(new Error('Invalid campaign recovery envelope.'), { status: 400 });
                }
                campaign = { version: 1, input: saved.input, source: saved.source,
                    ...(saved.kind ? { kind: saved.kind } : {}),
                    stateFingerprint: saved.stateFingerprint, requestSignature: saved.requestSignature };
                // Reconnecting or an uncertain POST must never buy the same
                // pass twice. Ownership scopes run keys to one ST user.
                const existing = [...jobs.values()].find(job => belongsTo(req, job)
                    && job.chatId === suppliedMeta.chatId && job.runKey === suppliedMeta.runKey && job.meta.campaign);
                if (existing) return res.status(202).json({ ok: true, job: publicJob(existing) });
            }
            const meta = {
                ...(campaign ? { campaign } : {}),
                chatId: String(suppliedMeta.chatId),
                runKey: String(suppliedMeta.runKey),
                fingerprint: String(suppliedMeta.fingerprint || ''),
                messageCount: Math.max(0, Number(suppliedMeta.messageCount) || 0),
                startedAt: Math.max(0, Number(suppliedMeta.startedAt) || 0),
                allowOneUserAppend: Boolean(suppliedMeta.allowOneUserAppend),
                allowOneAssistantAppend: Boolean(suppliedMeta.allowOneAssistantAppend),
                rebuild: Boolean(suppliedMeta.rebuild),
                // Recovery must distinguish a broad review from a small pass
                // so reopening the browser does not reset the wrong clock.
                fullContextPass: suppliedMeta.fullContextPass === true,
                bootstrapScan: suppliedMeta.bootstrapScan === true,
                mode: String(suppliedMeta.mode || 'balanced'),
                plannerSeed: Math.max(0, Number(suppliedMeta.plannerSeed) || 0),
                analysisSelection: suppliedMeta.analysisSelection && typeof suppliedMeta.analysisSelection === 'object' ? suppliedMeta.analysisSelection : {},
                userNote: suppliedMeta.userNote && typeof suppliedMeta.userNote === 'object' ? suppliedMeta.userNote : null,
                summaryEvidence: suppliedMeta.summaryEvidence && typeof suppliedMeta.summaryEvidence === 'object' ? suppliedMeta.summaryEvidence : {},
                transcriptHead: suppliedMeta.transcriptHead && typeof suppliedMeta.transcriptHead === 'object' && !Array.isArray(suppliedMeta.transcriptHead) ? suppliedMeta.transcriptHead : null,
            };
            const job = {
                id: crypto.randomUUID(),
                userRoot: req.user.directories.root,
                chatId: meta.chatId,
                runKey: meta.runKey,
                meta,
                request,
                backendUrl: backend.url,
                backendHeaders: backend.headers,
                endpoint: directEndpoint(req, request, backendPath),
                fetchImpl,
                retryDelays,
                maxNetworkAttempts,
                requestTimeoutMs: requestedTimeoutMs(req.body?.requestTimeoutMs, requestTimeoutMs),
                attempts: 0,
                controller: new AbortController(),
                status: 'queued',
                text: '',
                error: '',
                acknowledged: false,
                cancelled: false,
                createdAt: new Date().toISOString(),
                completedAt: null,
                receivedBytes: 0,
                lastActivityAt: null,
            };
            jobs.set(job.id, job);
            if (campaign) {
                // The browser only submits/collects. Neither its AbortSignal
                // nor a closed socket owns the provider request or retry timer.
                void run(job, { destroyed: true });
                return res.status(202).json({ ok: true, job: publicJob(job) });
            }
            await run(job, res);
        } catch (error) {
            sendError(res, error);
        }
    });

    router.get('/planner-jobs', (req, res) => {
        const chatId = String(req.query.chatId || '');
        const result = [...jobs.values()]
            .filter(job => belongsTo(req, job) && !job.acknowledged && (!chatId || job.chatId === chatId))
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
            .map(publicJob);
        res.json({ ok: true, jobs: result });
    });

    router.get('/planner-jobs/:id', (req, res) => {
        const job = jobs.get(String(req.params.id || ''));
        if (!belongsTo(req, job)) return res.status(404).json({ ok: false, error: 'Detached planner job not found.' });
        res.json({ ok: true, job: publicJob(job) });
    });

    router.post('/planner-jobs/:id/ack', (req, res) => {
        const job = jobs.get(String(req.params.id || ''));
        if (!belongsTo(req, job)) return res.status(404).json({ ok: false, error: 'Detached planner job not found.' });
        job.acknowledged = true;
        res.json({ ok: true, job: publicJob(job) });
    });

    router.delete('/planner-jobs/:id', (req, res) => {
        const job = jobs.get(String(req.params.id || ''));
        if (!belongsTo(req, job)) return res.status(404).json({ ok: false, error: 'Detached planner job not found.' });
        job.cancelled = true;
        job.controller.abort();
        job.status = 'cancelled';
        job.error = 'Planner job cancelled.';
        res.json({ ok: true, job: publicJob(job) });
    });

    console.log(`[${PLUGIN}] v${VERSION} initialized`);
}

export async function exit() {
    for (const job of jobs.values()) { job.cancelled = true; job.controller.abort(); }
    console.log(`[${PLUGIN}] stopped`);
}
