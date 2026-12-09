// Server-side canon research. Tale Fairy asks its planner for targeted canon
// questions, then this module looks them up from the SillyTavern process so
// browser CORS rules and page scripts never take part. Only structured APIs
// are called: MediaWiki wikis (Wikipedia, Fandom, a user-named wiki) and, when
// the user configures one, a search engine. Returned text is third-party
// reference material; it is never executed and never treated as instructions.
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

export const RESEARCH_USER_AGENT = 'TaleFairyCanonResearch/1.0 (SillyTavern Tale Fairy extension; canon reference lookups)';
export const RESEARCH_LIMITS = Object.freeze({ queries: 8, resultsPerQuery: 3, sourceChars: 1500, totalChars: 7000,
    leadChars: 700, passages: 4, searchResults: 3, timeoutMs: 15000,
    // One lookup run never outlasts this, however many sources stall or fall
    // back to one another. Results already gathered are kept.
    totalTimeoutMs: 45000, maxBodyBytes: 3 * 1024 * 1024, concurrency: 3 });
export const KEYED_ENGINES = Object.freeze(['tavily', 'brave', 'exa', 'serper']);
// Tavily answers without an account when asked for its keyless access mode.
// The allowance is unpublished and rate-limited; a saved key is never required.
export const KEYLESS_ENGINES = Object.freeze(['tavily-keyless']);
export const ENGINE_PROVIDERS = Object.freeze(['none', ...KEYED_ENGINES, ...KEYLESS_ENGINES, 'searxng']);
export const RESEARCH_KEY_FILE = path.join('tale-fairy', 'research-key.json');

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const ENGINE_ENDPOINTS = Object.freeze({
    tavily: 'https://api.tavily.com/search',
    brave: 'https://api.search.brave.com/res/v1/web/search',
    exa: 'https://api.exa.ai/search',
    serper: 'https://google.serper.dev/search',
});
const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'what', 'when', 'where', 'which', 'who', 'how', 'did', 'does', 'was', 'were', 'are', 'his', 'her', 'their', 'its', 'into', 'about', 'after', 'before', 'during', 'first', 'many', 'much', 'have', 'has', 'had', 'not', 'can', 'all']);
const ENTITIES = Object.freeze({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', times: '\u00d7', middot: '\u00b7' });

function cleanText(value, limit) {
    const text = String(value ?? '').replace(/\s+/gu, ' ').trim();
    return text.length > limit ? `${text.slice(0, limit - 1).trimEnd()}\u2026` : text;
}

function clip(text, limit) {
    const value = String(text || '').trim();
    return value.length > limit ? `${value.slice(0, limit - 1).trimEnd()}\u2026` : value;
}

function decodeEntities(html) {
    return html
        .replace(/&#x([0-9a-f]+);/giu, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
        .replace(/&#(\d+);/gu, (_, digits) => String.fromCodePoint(Number.parseInt(digits, 10)))
        .replace(/&([a-z]+);/giu, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

// ---------------------------------------------------------------------------
// Network targets. Model output and request bodies choose wiki hosts, so only
// known wiki suffixes, or a URL the account owner saved explicitly, may be
// contacted. A public-instance SearXNG URL additionally must not resolve to a
// private address, because it is fetched with the server's network position.
// ---------------------------------------------------------------------------
function isPrivateIPv4(address) {
    const parts = address.split('.').map(Number);
    if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return true;
    const [a, b, c] = parts;
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
        || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2))))
        || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100)))
        || (a === 203 && b === 0 && c === 113) || a >= 224;
}

function isPrivateIPv6(address) {
    let value = address.toLowerCase().replace(/^\[|\]$/gu, '');
    const zone = value.indexOf('%');
    if (zone >= 0) value = value.slice(0, zone);
    const mapped = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/u);
    if (mapped) return isPrivateIPv4(mapped[1]);
    if (value === '::' || value === '::1') return true;
    const first = Number.parseInt(value.split(':')[0] || '0', 16) || 0;
    const embedded = value.match(/:(\d+\.\d+\.\d+\.\d+)$/u);
    if (embedded) return isPrivateIPv4(embedded[1]);
    return (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00
        || first === 0x2002 || first === 0x64; // unique local, link local, multicast, 6to4, well-known prefix (NAT64)
}

export function isPrivateAddress(address) {
    return net.isIPv4(address) ? isPrivateIPv4(address) : isPrivateIPv6(address);
}

export async function isPublicHost(hostname) {
    const host = String(hostname || '').toLowerCase().replace(/\.$/u, '');
    if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return false;
    if (net.isIP(host)) return !isPrivateAddress(host);
    let addresses;
    try { addresses = await dns.lookup(host, { all: true, verbatim: true }); } catch { return false; }
    return addresses.length > 0 && addresses.every(item => !isPrivateAddress(item.address));
}

export function parseHttpsUrl(value) {
    let url;
    try { url = new URL(String(value ?? '').trim()); } catch { return null; }
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) return null;
    return url;
}

export function normalizeApiUrl(value) {
    const url = parseHttpsUrl(value);
    return url ? `${url.origin}${url.pathname.replace(/\/+$/u, '')}` : '';
}

export function validWikipediaLanguage(value) {
    const language = String(value ?? '').trim().toLowerCase();
    return /^[a-z]{2,3}(?:-[a-z]{2,8})?$/u.test(language) ? language : '';
}

// A wiki API is allowed when it is a Wikipedia or Fandom endpoint, or exactly
// the endpoint the user saved in settings. Anything else a model proposes is
// refused before any request is made.
export function allowedWikiApi(value, { custom = '' } = {}) {
    const url = parseHttpsUrl(value);
    if (!url) return '';
    const api = normalizeApiUrl(url);
    const host = url.hostname.toLowerCase();
    const route = url.pathname.replace(/\/+$/u, '');
    if (/^[a-z]{2,3}(?:-[a-z]{2,8})?\.wikipedia\.org$/u.test(host) && route === '/w/api.php') return api;
    if (/^[a-z0-9-]+\.fandom\.com$/u.test(host) && route === '/api.php') return api;
    const allowed = normalizeApiUrl(custom);
    return allowed && api === allowed ? api : '';
}

export function fandomApiHost(value) {
    const subdomain = String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/gu, '').slice(0, 60);
    return subdomain && subdomain.length >= 2 ? `${subdomain}.fandom.com` : '';
}

function httpUrl(value) {
    try {
        const url = new URL(String(value ?? ''));
        return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
}

// ---------------------------------------------------------------------------
// Key storage. The engine key is written beneath the signed-in user's data
// directory with owner-only permissions and is never returned to the browser.
// ---------------------------------------------------------------------------
export function createResearchKeyStore({ fsImpl = fs } = {}) {
    const fileFor = directories => {
        const root = directories?.root;
        if (typeof root !== 'string' || !root.trim()) throw Object.assign(new Error('Authenticated user storage is unavailable.'), { status: 400 });
        return path.join(path.resolve(root), RESEARCH_KEY_FILE);
    };
    const read = directories => {
        try {
            const saved = JSON.parse(fsImpl.readFileSync(fileFor(directories), 'utf8'));
            return KEYED_ENGINES.includes(saved?.provider) && typeof saved.key === 'string' && saved.key.trim()
                ? { provider: saved.provider, key: saved.key.trim(), savedAt: Number(saved.savedAt) || 0 } : null;
        } catch { return null; }
    };
    const save = (directories, { provider, key }) => {
        const file = fileFor(directories);
        if (!KEYED_ENGINES.includes(provider)) throw Object.assign(new Error('Unsupported research engine.'), { status: 400 });
        const secret = String(key ?? '').trim();
        if (!secret || secret.length > 512) throw Object.assign(new Error('Enter a valid engine key.'), { status: 400 });
        fsImpl.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
        const temporary = `${file}.${process.pid}.tmp`;
        fsImpl.writeFileSync(temporary, JSON.stringify({ provider, key: secret, savedAt: Date.now() }), { mode: 0o600 });
        fsImpl.renameSync(temporary, file);
        try { fsImpl.chmodSync(file, 0o600); } catch { /* best effort on filesystems without modes */ }
        return { provider, savedAt: Date.now() };
    };
    const clear = directories => {
        try { fsImpl.unlinkSync(fileFor(directories)); } catch { /* absent or already removed */ }
    };
    return { read, save, clear };
}

// ---------------------------------------------------------------------------
// Fetch helpers.
// ---------------------------------------------------------------------------
async function readBody(response, maxBytes) {
    if (!response.body?.getReader) {
        const text = await response.text();
        if (Buffer.byteLength(text) > maxBytes) throw Object.assign(new Error('Response was too large.'), { status: 502 });
        return text;
    }
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > maxBytes) {
            void reader.cancel().catch(() => {});
            throw Object.assign(new Error('Response was too large.'), { status: 502 });
        }
        chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks).toString('utf8');
}

// A refused request often states why (a spent allowance, a rate limit). Keep
// the service's own short explanation so the user is told what to do next.
function upstreamDetail(raw) {
    try {
        const payload = JSON.parse(raw);
        const detail = payload?.detail?.error ?? payload?.detail ?? payload?.error;
        const text = typeof detail === 'string' ? detail : typeof detail?.message === 'string' ? detail.message : '';
        return text && !/[{}<>]/u.test(text) ? `: ${text.slice(0, 200)}` : '';
    } catch { return ''; }
}

async function getBody(fetchImpl, url, options, { headers = {}, method = 'GET', body = null, limits }) {
    const remaining = limits.deadline === undefined ? limits.timeoutMs : limits.deadline - Date.now();
    if (remaining <= 0) throw Object.assign(new Error('Research time budget used'), { status: 504 });
    const response = await fetchImpl(url, {
        method,
        body,
        headers: { 'User-Agent': RESEARCH_USER_AGENT, ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
        redirect: 'error',
        signal: AbortSignal.timeout(Math.max(1, Math.min(limits.timeoutMs, remaining))),
    });
    const raw = await readBody(response, limits.maxBodyBytes);
    if (!response.ok) throw Object.assign(new Error(`Request failed (HTTP ${response.status})${upstreamDetail(raw)}`), { status: 502 });
    return raw;
}

async function getJson(fetchImpl, url, options, settings) {
    try { return JSON.parse(await getBody(fetchImpl, url, options, settings)); }
    catch (error) {
        if (error instanceof SyntaxError) throw Object.assign(new Error('The endpoint returned invalid JSON.'), { status: 502 });
        throw error;
    }
}

// ---------------------------------------------------------------------------
// MediaWiki: search a wiki, then read the lead and the paragraphs that match
// the question. Navigation, infoboxes, citations and reference lists are left
// out so the planner receives prose rather than a page dump.
// ---------------------------------------------------------------------------
function wikiUrl(api, params) {
    const url = new URL(api);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    url.searchParams.set('format', 'json');
    return url;
}

function apiPath(api) {
    return api.endsWith('/w/api.php') ? '/wiki/' : '/wiki/';
}

export function pageUrl(api, title) {
    return `${new URL(api).origin}${apiPath(api)}${encodeURIComponent(String(title).replace(/ /gu, '_'))}`;
}

const VOID_TAGS = new Set(['br', 'hr', 'img', 'meta', 'link', 'input', 'wbr', 'source', 'track', 'area', 'base', 'col', 'embed', 'param']);
const REMOVED_TAGS = new Set(['script', 'style', 'table', 'aside', 'figure', 'figcaption', 'nav', 'sup', 'form', 'iframe', 'blockquote', 'dl', 'ol', 'ul']);
const REMOVED_CLASSES = /(?:^|\s)(?:mw-editsection|[\w-]*hatnote|[\w-]*navbox|metadata|mw-references[\w-]*|reference[\w-]*|toc|thumb[\w-]*|[\w-]*infobox|[\w-]*sidebar|[\w-]*mbox|shortdescription|mw-empty-elt|printfooter|catlinks|mw-file[\w-]*|caption|plainlist|columns)(?:\s|$)/u;

// Removes whole elements, including nested ones, so an infobox inside a table
// or a reference list inside a division cannot leave fragments behind.
export function removeElements(html, predicate) {
    const source = String(html || '');
    let output = '', copied = 0, removeDepth = 0;
    const stack = [];
    for (const match of source.matchAll(/<(\/?)([a-z][a-z0-9]*)\b([^>]*)>/giu)) {
        const [token, closing, rawName, attrs = ''] = match;
        const name = rawName.toLowerCase();
        if (!closing) {
            if (VOID_TAGS.has(name) || /\/>\s*$/u.test(attrs)) continue;
            stack.push(name);
            if (!removeDepth && predicate(name, attrs)) {
                output += source.slice(copied, match.index);
                copied = match.index + token.length;
                removeDepth = stack.length;
            }
        } else {
            let depth = -1;
            for (let index = stack.length - 1; index >= 0; index--) {
                if (stack[index] === name) { depth = index; break; }
            }
            if (depth < 0) continue;
            stack.length = depth;
            if (removeDepth && stack.length < removeDepth) {
                copied = match.index + token.length;
                removeDepth = 0;
            }
        }
    }
    if (removeDepth) return output;
    return output + source.slice(copied);
}

export function stripHtml(html) {
    return removeElements(String(html || '').split(/<div[^>]+class="[^"]*printfooter/u)[0],
        (name, attrs) => REMOVED_TAGS.has(name) || REMOVED_CLASSES.test((attrs.match(/\bclass\s*=\s*"([^"]*)"/iu) || [])[1] || ''));
}

export function decodeHtml(text) {
    return decodeEntities(String(text || '').replace(/<[^>]+>/gu, ''));
}

export function queryTerms(query) {
    const terms = new Set();
    for (const raw of String(query || '').toLowerCase().split(/[^a-z0-9\u00c0-\uffff']+/gu)) {
        const term = raw.replace(/^'+|'+$/gu, '');
        if (term.length >= 3 && !STOPWORDS.has(term) && !/^\d+$/u.test(term)) terms.add(term);
    }
    return [...terms];
}

// Navigation notes ("This article is about..."), disambiguation lines and
// quoted epigraphs are layout, not the article's own description.
function isNotProse(block) {
    return /redirects here|This (?:article|page|section) is about|may refer to\b|For other uses|In this [\w-]+ name|\bsee\b[^.]{0,80}\.$/iu.test(block)
        || /^["\u201c'\u2018][\s\S]{20,}[\u2014\u2013]\s*[A-Z][\s\S]{0,140}$/u.test(block);
}

// Returns the article lead plus the paragraphs that share the most terms with
// the question, inside a character budget. Each paragraph keeps its section
// heading for context. Returns '' when nothing readable remains.
export function articlePassages(html, query = '', budget = RESEARCH_LIMITS.sourceChars) {
    const limit = Math.max(200, Math.floor(Number(budget) || RESEARCH_LIMITS.sourceChars));
    const leadLimit = Math.min(RESEARCH_LIMITS.leadChars, Math.floor(limit / 2));
    const marked = stripHtml(html)
        .replace(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/giu, '\n\n## $1\n')
        .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/giu, '\n\n$1\n\n')
        .replace(/<br\s*\/?>/giu, '\n');
    const blocks = [];
    let heading = '';
    for (const chunk of decodeHtml(marked).replace(/\[\s*(?:\d+|edit)?\s*\]/gu, '').split(/\n\s*\n/u)) {
        const text = chunk.replace(/\s+/gu, ' ').trim();
        if (text.startsWith('## ')) heading = text.slice(3).trim().slice(0, 60);
        else if (text.split(/\s+/u).length >= 4 && !isNotProse(text)) blocks.push({ text, heading });
    }
    if (!blocks.length) return '';
    const terms = queryTerms(query);
    const passages = [];
    let used = 0;
    for (const [index, block] of blocks.entries()) {
        if (index && passages.length >= RESEARCH_LIMITS.passages) break;
        const haystack = `${block.heading} ${block.text}`.toLowerCase();
        const hits = terms.filter(term => haystack.includes(term)).length;
        // The lead always travels; later paragraphs must answer the question.
        if (index && hits < Math.min(2, terms.length)) continue;
        const label = block.heading ? `${block.heading}: ` : '';
        const passage = index ? clip(block.text, Math.max(200, limit - used - label.length)) : clip(block.text, leadLimit);
        if (index && used + passage.length + label.length + 2 > limit) continue;
        passages.push(label + passage);
        used += passage.length + label.length + 2;
        if (used >= limit) break;
    }
    return passages.join('\n');
}

async function wikiSiteName(api, fetchImpl, limits) {
    const payload = await getJson(fetchImpl, wikiUrl(api, { action: 'query', meta: 'siteinfo', siprop: 'general' }), null, { limits });
    return String(payload?.query?.general?.sitename || '').trim();
}

async function wikiSearch(api, query, fetchImpl, limits) {
    const payload = await getJson(fetchImpl, wikiUrl(api, { action: 'query', list: 'search', srsearch: query, srlimit: String(limits.searchResults), srprop: '' }), null, { limits });
    if (payload?.error) throw Object.assign(new Error(String(payload.error.info || payload.error.code || 'Wiki search failed')), { status: 502 });
    return (Array.isArray(payload?.query?.search) ? payload.query.search : []).map(item => String(item?.title || '')).filter(Boolean);
}

async function wikiArticle(api, title, query, fetchImpl, limits) {
    const payload = await getJson(fetchImpl, wikiUrl(api, { action: 'parse', page: title, prop: 'text', redirects: '1', disabletoc: '1', mobileformat: '1' }), null, { limits });
    if (payload?.error) throw Object.assign(new Error(String(payload.error.info || 'Wiki page failed')), { status: 502 });
    const text = articlePassages(payload?.parse?.text?.['*'] || '', query, limits.sourceChars);
    return text ? { title: String(payload?.parse?.title || title), text } : null;
}

// Fandom hosts one wiki per subdomain. The planner's guess is tried first.
// A fallback is derived from the franchise name only when that name is short
// enough to be a subdomain by itself ("One Piece" -> onepiece), so a long title
// cannot steer the lookup onto an unrelated wiki. A confirmed subdomain is
// remembered for the life of the server process.
function fandomCandidates(hint, franchise) {
    const words = [...new Set(String(franchise || '').toLowerCase().split(/[^a-z0-9]+/u)
        .filter(word => word.length >= 2 && !STOPWORDS.has(word)))];
    const derived = words.length === 1 && words[0].length >= 4 ? [words[0]]
        : words.length === 2 ? [words.join('')] : [];
    return [...new Set([hint, ...derived].map(fandomApiHost).filter(Boolean))].slice(0, 3);
}

export async function resolveFandomApi(hint, franchise, { fetchImpl, limits = RESEARCH_LIMITS, cache = null } = {}) {
    for (const host of fandomCandidates(hint, franchise)) {
        const api = `https://${host}/api.php`;
        const cached = cache?.get(api);
        if (cached !== undefined) {
            if (cached) return cached;
            continue;
        }
        try {
            const site = await wikiSiteName(api, fetchImpl, limits);
            if (!site) continue;
            cache?.set(api, { api, site, host });
            return { api, site, host };
        } catch {
            cache?.set(api, null);
        }
    }
    return null;
}

// ---------------------------------------------------------------------------
// Search engines. Each returns { title, url, text }; pages are not visited.
// ---------------------------------------------------------------------------
async function engineSearch(provider, query, { fetchImpl, key = '', searxngUrl = '', limits }) {
    const count = String(limits.searchResults);
    const trim = item => ({ title: cleanText(item.title, 160), url: httpUrl(item.url), text: cleanText(item.text, limits.sourceChars) });
    if (provider === 'tavily' || provider === 'tavily-keyless') {
        const payload = await getJson(fetchImpl, ENGINE_ENDPOINTS.tavily, null, { limits, method: 'POST',
            // Keyless access is selected by this header; no credential is sent.
            headers: provider === 'tavily' ? { Authorization: `Bearer ${key}` } : { 'X-Tavily-Access-Mode': 'keyless' },
            body: JSON.stringify({ query, search_depth: 'basic', max_results: limits.searchResults, include_answer: false, include_raw_content: false }) });
        return (payload?.results || []).map(item => trim({ title: item.title, url: item.url, text: item.content }));
    }
    if (provider === 'brave') {
        const url = new URL(ENGINE_ENDPOINTS.brave);
        url.searchParams.set('q', query);
        url.searchParams.set('count', count);
        const payload = await getJson(fetchImpl, url, null, { limits, headers: { 'X-Subscription-Token': key, Accept: 'application/json' } });
        return (payload?.web || []).map(item => trim({ title: item.title, url: item.url, text: item.description }));
    }
    if (provider === 'exa') {
        const payload = await getJson(fetchImpl, ENGINE_ENDPOINTS.exa, null, { limits, method: 'POST', headers: { 'x-api-key': key },
            body: JSON.stringify({ query, numResults: limits.searchResults, type: 'auto', contents: { text: { maxCharacters: limits.sourceChars } } }) });
        return (payload?.results || []).map(item => trim({ title: item.title, url: item.url, text: item.text }));
    }
    if (provider === 'serper') {
        const payload = await getJson(fetchImpl, ENGINE_ENDPOINTS.serper, null, { limits, method: 'POST', headers: { 'X-API-KEY': key },
            body: JSON.stringify({ q: query, num: limits.searchResults }) });
        return (payload?.organic || []).map(item => trim({ title: item.title, url: item.link, text: item.snippet }));
    }
    if (provider === 'searxng') {
        const base = normalizeApiUrl(searxngUrl);
        if (!base) throw Object.assign(new Error('Enter a valid https SearXNG instance URL.'), { status: 400 });
        if (!await isPublicHost(new URL(base).hostname)) throw Object.assign(new Error('The SearXNG instance must be a public https address.'), { status: 400 });
        const url = new URL(`${base}/search`);
        url.searchParams.set('q', query);
        url.searchParams.set('format', 'json');
        const payload = await getJson(fetchImpl, url, null, { limits });
        if (!Array.isArray(payload?.results)) throw Object.assign(new Error('The SearXNG instance did not return JSON results; enable the JSON format or choose another instance.'), { status: 502 });
        return payload.results.map(item => trim({ title: item.title, url: item.url, text: item.content }));
    }
    throw Object.assign(new Error(`Unsupported research engine: ${provider}`), { status: 400 });
}

export function normalizeResearchPlan(value) {
    const plan = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const queries = (Array.isArray(plan.queries) ? plan.queries : [])
        .map(item => ({ q: cleanText(item?.q ?? item?.query, 200), target: item?.target === 'web' ? 'web' : 'wiki', wants: cleanText(item?.wants, 160) }))
        .filter(item => item.q.length >= 2)
        .slice(0, RESEARCH_LIMITS.queries);
    return { search: plan.search === true, franchise: cleanText(plan.franchise, 120), basis: cleanText(plan.basis, 40), scope: cleanText(plan.scope ?? plan.era_scope, 200),
        wikiHint: cleanText(plan.wikiHint ?? plan.wiki_hint, 60), queries };
}

// Runs the planner's research plan. Every lookup is best effort: a failing
// source adds a notice and never prevents the remaining sources or planning.
export async function runResearch(input, { fetchImpl = fetch, limits = RESEARCH_LIMITS, cache = null, now = Date.now } = {}) {
    const request = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    // A per-run copy carries the deadline; the shared defaults stay untouched.
    limits = { ...limits, deadline: now() + (Number(limits.totalTimeoutMs) || RESEARCH_LIMITS.totalTimeoutMs) };
    const plan = normalizeResearchPlan(request.plan);
    const notices = [];
    const sources = [];
    if (!plan.queries.length) return { sources, notices, plan, engine: { provider: 'none', configured: false }, wikis: [] };

    const engine = request.engine && typeof request.engine === 'object' ? request.engine : {};
    const provider = ENGINE_PROVIDERS.includes(engine.provider) ? engine.provider : 'none';
    const key = KEYED_ENGINES.includes(provider) ? String(request.key || '').trim() : '';
    const engineConfigured = KEYED_ENGINES.includes(provider) ? Boolean(key) : provider === 'searxng' || KEYLESS_ENGINES.includes(provider);
    if (engineConfigured && provider === 'searxng') {
        const base = normalizeApiUrl(engine.searxngUrl);
        const host = base ? new URL(base).hostname : '';
        if (!base || !await isPublicHost(host)) {
            notices.push('The SearXNG instance URL is not a public https address; web queries were skipped.');
        }
    }
    const searxngReady = engineConfigured && provider === 'searxng' && !notices.length;
    const webReady = (KEYED_ENGINES.includes(provider) && Boolean(key)) || KEYLESS_ENGINES.includes(provider) || searxngReady;

    const wikis = [];
    const custom = allowedWikiApi(request.customWikiUrl, { custom: request.customWikiUrl });
    if (custom) {
        wikis.push({ api: custom, label: 'Custom wiki', site: 'Custom wiki' });
    } else if (request.customWikiUrl) {
        notices.push('The custom wiki address was ignored: use an https MediaWiki api.php address.');
    }
    const language = validWikipediaLanguage(request.wikipediaLanguage) || 'en';
    if (request.wikipediaEnabled !== false) {
        wikis.push({ api: `https://${language}.wikipedia.org/w/api.php`, label: 'Wikipedia', site: 'Wikipedia' });
    }
    const wikiWanted = plan.queries.some(item => item.target === 'wiki');
    const webWanted = plan.queries.some(item => item.target === 'web');
    const fandomWanted = wikiWanted && request.fandomEnabled !== false && (plan.wikiHint || plan.franchise);
    let fandom = null;
    if (fandomWanted) {
        try {
            fandom = await resolveFandomApi(plan.wikiHint, plan.franchise, { fetchImpl, limits, cache });
            if (fandom) wikis.splice(custom ? 1 : 0, 0, { api: fandom.api, label: fandom.site, site: fandom.site, host: fandom.host });
        } catch { notices.push('The Fandom wiki could not be reached; other sources were used.'); }
    }
    if (wikiWanted && !wikis.length) notices.push('No wiki source is available for this lookup.');
    if (webWanted && !webReady) {
        notices.push(provider === 'none'
            ? 'No web engine is configured; add an engine key or a SearXNG address in settings to answer web queries.'
            : `The ${provider} engine is missing a valid key; web queries were skipped.`);
    }

    const seen = new Set();
    const add = source => {
        const url = httpUrl(source.url);
        if (!url || seen.has(url) || !source.text) return false;
        if (sources.length >= limits.queries * limits.resultsPerQuery) return false;
        const remaining = limits.totalChars - sources.reduce((sum, item) => sum + item.text.length, 0);
        const text = source.text.slice(0, remaining).trimEnd();
        if (text.length < 15) return false;
        seen.add(url);
        sources.push({ ...source, url, text });
        return true;
    };

    const lookup = async item => {
        const found = [];
        if (item.target === 'web' && webReady) {
            try {
                for (const result of await engineSearch(provider, item.q, { fetchImpl, key, searxngUrl: engine.searxngUrl, limits })) {
                    found.push({ ...result, kind: 'web', publisher: provider, query: item.q });
                    if (found.length >= limits.resultsPerQuery) break;
                }
            } catch (error) { notices.push(`Web search failed for "${item.q}": ${error.message}`); }
            return found;
        }
        if (item.target !== 'web') {
            // The most specific wiki answers first: a saved wiki, then the
            // franchise wiki, then the general encyclopedia.
            for (const wiki of wikis) {
                try {
                    const titles = await wikiSearch(wiki.api, item.q, fetchImpl, limits);
                    if (!titles.length) continue;
                    const exact = titles.find(title => title.toLowerCase() === item.q.toLowerCase());
                    const article = await wikiArticle(wiki.api, exact || titles[0], `${item.q} ${item.wants}`, fetchImpl, limits);
                    if (!article) continue;
                    found.push({ kind: 'wiki', publisher: wiki.site, host: wiki.host || new URL(wiki.api).hostname, query: item.q,
                        title: article.title, url: pageUrl(wiki.api, article.title), text: article.text });
                    break;
                } catch (error) {
                    notices.push(`${wiki.label} lookup failed for "${item.q}": ${error.message}`);
                    // A wiki that answers with an error for this question may
                    // still be healthy; continue to the next source.
                }
            }
        }
        return found;
    };

    // Planner order is priority order. Look up in small parallel batches.
    for (let index = 0; index < plan.queries.length; index += limits.concurrency) {
        const batch = await Promise.allSettled(plan.queries.slice(index, index + limits.concurrency).map(lookup));
        for (const result of batch) {
            if (result.status === 'rejected') notices.push(`A lookup did not complete: ${result.reason?.message || result.reason}`);
            else for (const source of result.value) add(source);
        }
    }
    return { sources, notices: [...new Set(notices)], plan, wikis: wikis.map(wiki => wiki.host || new URL(wiki.api).hostname),
        engine: { provider, configured: engineConfigured } };
}
