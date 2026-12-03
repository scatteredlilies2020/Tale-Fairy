// Pure Anthropic Messages API conversion for the detached planner transport.
// A direct endpoint may speak OpenAI chat-completions or Anthropic Messages;
// the plugin detects which one answers and reuses that knowledge. Nothing
// here performs I/O; the plugin owns requests, secrets, and job state.

export const ANTHROPIC_VERSION = '2023-06-01';
const MIN_THINKING_BUDGET = 1024;
const BUDGETS = Object.freeze({ min: MIN_THINKING_BUDGET, minimum: MIN_THINKING_BUDGET, minimal: MIN_THINKING_BUDGET, low: 8192, medium: 16384, high: 32768, max: 65536 });
export const ANTHROPIC_STREAM_EVENTS = Object.freeze(['message_start', 'message_delta', 'message_stop', 'content_block_start',
    'content_block_delta', 'content_block_stop', 'ping', 'error']);

export function isAnthropicStreamEvent(payload) {
    return ANTHROPIC_STREAM_EVENTS.includes(String(payload?.type || ''));
}

// True when a request reached a server that has no such route, which is the
// cue to try the other wire format. SillyTavern reports upstream failures as
// HTTP 500 with only the provider's message, and the hosted path wraps that
// body again, so provider JSON is unwrapped before the text is inspected.
export function isMissingRoute(error) {
    const raw = String(error?.message || '');
    if ([404, 405].includes(Number(error?.status)) || /\bHTTP 40[45]\b/iu.test(raw)) return true;
    let text = raw.trim();
    for (let depth = 0; depth < 3; depth++) {
        const start = text.indexOf('{');
        let parsed;
        try { parsed = JSON.parse(start >= 0 ? text.slice(start) : text); }
        catch { break; }
        text = String(parsed?.error?.message || parsed?.error || parsed?.message || '').trim();
    }
    return /^(?:not found|no route|route not found|unknown route|method not allowed|unsupported method)$/iu.test(text);
}

export function anthropicMessagesUrl(baseUrl) {
    const raw = String(baseUrl || '').trim();
    let url;
    try { url = new URL(raw); } catch { throw Object.assign(new Error('Enter a valid Anthropic API URL.'), { status: 400 }); }
    if (!['http:', 'https:'].includes(url.protocol)) throw Object.assign(new Error('Anthropic planner URL must use http or https.'), { status: 400 });
    const path = url.pathname.replace(/\/+$/, '');
    url.pathname = /\/v1\/messages$/i.test(path) ? path : `${/\/v1$/i.test(path) ? path : `${path}/v1`}/messages`;
    url.search = '';
    url.hash = '';
    return url.toString();
}

export function anthropicModelsUrl(baseUrl) {
    const messages = new URL(anthropicMessagesUrl(baseUrl));
    messages.pathname = `${messages.pathname.replace(/\/messages$/i, '')}/models`;
    return messages.toString();
}

function textOf(content) {
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) return content.map(part => typeof part === 'string' ? part
        : [part?.text, part?.content].find(value => typeof value === 'string') || '').join('');
    return '';
}

// Anthropic requires alternating user/assistant turns and rejects empty text.
export function anthropicMessages(messages) {
    const system = [];
    const merged = [];
    for (const message of Array.isArray(messages) ? messages : []) {
        const role = message?.role === 'assistant' ? 'assistant' : 'user';
        const text = textOf(message?.content).trim();
        if (message?.role === 'system' || message?.role === 'developer') {
            if (text) system.push(text);
            continue;
        }
        const previous = merged.at(-1);
        if (previous && previous.role === role) previous.content = `${previous.content}\n\n${text || ' '}`.trim();
        else merged.push({ role, content: text || ' ' });
    }
    return { system: system.join('\n\n'), messages: merged };
}

// Extended thinking consumes max_tokens. Keep a visible minimum beside it.
export function anthropicThinkingBudget(mode, maxTokens) {
    const budget = BUDGETS[String(mode || '').toLowerCase()];
    if (!budget) return null;
    const room = Math.floor(Number(maxTokens) || 0) - MIN_THINKING_BUDGET;
    return room >= MIN_THINKING_BUDGET ? Math.min(budget, room) : null;
}

export function anthropicRequestBody(request) {
    const maxTokens = Math.max(1, Math.floor(Number(request?.max_tokens) || 8192));
    const { system, messages } = anthropicMessages(request?.messages);
    if (!messages.length) throw Object.assign(new Error('Anthropic planner request has no messages.'), { status: 400 });
    const body = { model: String(request?.model || '').trim(), max_tokens: maxTokens, messages, stream: request?.stream === true };
    if (system) body.system = system;
    // Sampling is fixed while thinking runs; Anthropic rejects other values.
    const budget = anthropicThinkingBudget(request?.reasoning_effort, maxTokens);
    if (budget) body.thinking = { type: 'enabled', budget_tokens: budget };
    else if (Number.isFinite(Number(request?.temperature))) body.temperature = Number(request.temperature);
    if (!body.model) throw Object.assign(new Error('Anthropic planner model is not configured.'), { status: 400 });
    return body;
}

export function anthropicHeaders(key) {
    return {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'anthropic-version': ANTHROPIC_VERSION,
        // Official Anthropic accepts x-api-key; many proxies read Bearer only.
        ...(key ? { 'x-api-key': key, Authorization: `Bearer ${key}` } : {}),
    };
}

export function anthropicErrorText(raw) {
    try {
        const payload = JSON.parse(raw);
        return String(payload?.error?.message || payload?.message || payload?.error || raw).slice(0, 500);
    } catch { return String(raw || '').slice(0, 500); }
}

export function readAnthropicMessage(payload) {
    if (!payload || typeof payload !== 'object') throw new Error('Planner backend returned an invalid Anthropic response.');
    if (payload.type === 'error' || payload.error) {
        throw Object.assign(new Error(String(payload.error?.message || payload.error?.type || payload.message || 'Anthropic planner request failed.').slice(0, 500)),
            { status: payload.error?.type === 'overloaded_error' ? 529 : undefined });
    }
    const content = Array.isArray(payload.content) ? payload.content : [];
    const text = content.filter(block => block?.type === 'text').map(block => String(block?.text || '')).join('');
    const stopReason = String(payload.stop_reason || '').toLowerCase();
    return { text: text.trim(), finishReason: ['max_tokens', 'max_output_tokens'].includes(stopReason) ? 'length' : 'stop' };
}

export function openAICompatibleCompletion({ text, finishReason = 'stop' }) {
    return { id: 'tale-fairy-anthropic', object: 'chat.completion', choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: finishReason }] };
}

// The browser shows whatever detail the model list failed with. Never include keys.
export function normalizeAnthropicModels(payload) {
    const source = Array.isArray(payload?.data) ? payload.data : [];
    const models = new Map();
    for (const value of source) {
        const id = String(typeof value === 'string' ? value : value?.id || value?.name || '').trim();
        if (id && !models.has(id)) models.set(id, { id, name: String(value?.display_name || value?.name || id) });
    }
    return [...models.values()].sort((a, b) => a.id.localeCompare(b.id));
}
