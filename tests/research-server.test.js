import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { allowedWikiApi, articlePassages, createResearchKeyStore, ENGINE_PROVIDERS, isPrivateAddress, KEYLESS_ENGINES, RESEARCH_LIMITS, normalizeResearchPlan, pageUrl,
    removeElements, resolveFandomApi, runResearch, validWikipediaLanguage } from '../plugin/research.js';
import { init } from '../plugin/index.js';

const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } });
const search = titles => json({ query: { search: titles.map((title, index) => ({ title, pageid: index + 1 })) } });
const page = (title, html) => json({ parse: { title, text: { '*': html } } });
const article = paragraphs => `<div class="mw-parser-output"><table class="infobox"><tbody><tr><td><table><tr><td>Infobox value</td></tr></table></td></tr></tbody></table>${paragraphs.map(text => `<p>${text}</p>`).join('')}</div>`;

// A fake network shaped by URL. Every request is recorded so a test can prove
// which hosts were contacted and that none other was.
function fakeNetwork(routes) {
    const calls = [];
    const fetchImpl = async (input, init = {}) => {
        const url = new URL(String(input));
        calls.push({ url, body: init.body ? JSON.parse(init.body) : null, headers: init.headers });
        for (const [pattern, reply] of routes) {
            if (typeof pattern === 'function' ? pattern(url, init) : String(input).includes(pattern)) return typeof reply === 'function' ? reply(url, init) : reply;
        }
        return json({ error: 'not found' }, 404);
    };
    return { fetchImpl, calls };
}

const PROSE = 'Galadriel was the Lady of Lothlorien who ruled the woodland Elves with her husband Celeborn during the Third Age of Middle-earth.';

test('private, loopback and documentation addresses are refused while public ones pass', () => {
    for (const address of ['10.1.2.3', '192.168.1.1', '172.16.5.6', '127.0.0.1', '169.254.9.9', '100.64.0.1', '0.0.0.0', '203.0.113.9', '224.0.0.1', '::1', '::', 'fd12::1', 'fe80::1', '::ffff:10.0.0.7', '::ffff:192.168.0.2']) {
        assert.equal(isPrivateAddress(address), true, address);
    }
    for (const address of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '192.169.0.1', '203.1.1.1', '2606:4700::1111', '2001:db8::1']) {
        assert.equal(isPrivateAddress(address), false, address);
    }
});

test('only Wikipedia, Fandom and the exact saved wiki address may be contacted', () => {
    assert.equal(allowedWikiApi('https://en.wikipedia.org/w/api.php'), 'https://en.wikipedia.org/w/api.php');
    assert.equal(allowedWikiApi('https://de.wikipedia.org/w/api.php/'), 'https://de.wikipedia.org/w/api.php');
    assert.equal(allowedWikiApi('https://lotr.fandom.com/api.php?format=json'), 'https://lotr.fandom.com/api.php');
    const custom = 'https://baldursgate3.wiki/api.php';
    assert.equal(allowedWikiApi(custom, { custom }), custom);
    for (const refused of ['http://en.wikipedia.org/w/api.php', 'https://en.wikipedia.org.evil.example/w/api.php', 'https://lotr.fandom.com.evil.example/api.php',
        'https://evil.example/api.php', 'https://127.0.0.1/w/api.php', 'https://user:pass@en.wikipedia.org/w/api.php', 'https://evil.example/w/api.php',
        'file:///etc/passwd', 'https://baldursgate3.wiki/api.php/other']) {
        assert.equal(allowedWikiApi(refused, { custom }), '', refused);
    }
    assert.equal(allowedWikiApi(custom, { custom: 'https://other.example/api.php' }), '', 'a different saved address does not whitelist this one');
    assert.equal(validWikipediaLanguage('EN'), 'en');
    assert.equal(validWikipediaLanguage('pt-br'), 'pt-br');
    for (const bad of ['en.wikipedia.org', '../..', '', 'english_language']) assert.equal(validWikipediaLanguage(bad), '');
});

test('page links point at the article on the same wiki', () => {
    assert.equal(pageUrl('https://lotr.fandom.com/api.php', 'Watcher in the Water'), 'https://lotr.fandom.com/wiki/Watcher_in_the_Water');
    assert.equal(pageUrl('https://en.wikipedia.org/w/api.php', 'Oda Nobunaga'), 'https://en.wikipedia.org/wiki/Oda_Nobunaga');
});

test('nested elements are removed whole and article text keeps headings with their paragraphs', () => {
    const html = '<div>keep<table class="infobox"><tr><td><table><tr><td>inner</td></tr></table>after inner</td></tr></table>also keep</div>';
    assert.equal(removeElements(html, name => name === 'table'), '<div>keepalso keep</div>');
    assert.equal(removeElements('<p>a<sup class="reference">[3]</sup>b</p><aside class="portable-infobox"><p>Infobox value</p></aside>', name => ['sup', 'aside'].includes(name)), '<p>ab</p>');
    const text = articlePassages(article([
        ' "Very tall they were, my dear hobbit." —The Fellowship of the Ring, "The Mirror of Galadriel"',
        'For other uses, see Galadriel (disambiguation). This article is about the character.',
        PROSE,
        'She was the bearer of Nenya, the Ring of Adamant, one of the Three Rings of the Elves made in the Second Age.',
        'The weather in New Zealand during filming was rainy and cold for the cast to endure.',
    ]).replace('<div class="mw-parser-output">', '<div class="mw-parser-output"><p class="mw-empty-elt hatnote">"Nobunaga" redirects here.</p>'), 'Galadriel Nenya Third Age');
    assert.ok(text.startsWith(PROSE), text);
    assert.ok(text.includes('Nenya'), 'the paragraph answering the question is kept');
    assert.ok(!text.includes('Infobox value') && !text.includes('redirects here') && !text.includes('For other uses') && !text.includes('Very tall'), text);
    assert.ok(!text.includes('New Zealand'), 'an unrelated paragraph is left out');
    const headed = articlePassages('<div><h2>History</h2><p>History opening paragraph about Nenya and the Second Age.</p><h2>Later</h2><p>Later paragraph about the Third Age and Nenya.</p></div>', 'Nenya');
    assert.equal(headed, 'History: History opening paragraph about Nenya and the Second Age.\nLater: Later paragraph about the Third Age and Nenya.');
    assert.equal(articlePassages('<div><table><tr><td>nothing</td></tr></table></div>'), '');
    // A stub whose only text is one or two words has nothing to quote.
    assert.equal(articlePassages(article(['Stub.']), 'x'), '');
    assert.equal(articlePassages(article(['This article is only a stub.']), 'x'), 'This article is only a stub.');
});

test('research plans are bounded and cleaned before any request is made', () => {
    const plan = normalizeResearchPlan({ search: true, franchise: ' The Lord of the Rings ', basis: 'canon', scope: 'Third Age', wiki_hint: 'lotr',
        queries: [{ q: 'Galadriel', target: 'web' }, { q: '  ab  ', target: 'wiki' }, { q: 'a'.repeat(300), target: 'other', wants: 'w' }, null,
            ...Array.from({ length: 10 }, (_, index) => ({ q: `Query ${index}` }))] });
    assert.equal(plan.queries.length, 8);
    assert.deepEqual(plan.queries[0], { q: 'Galadriel', target: 'web', wants: '' });
    assert.equal(plan.queries[1].q, 'ab');
    assert.equal(plan.queries[1].target, 'wiki');
    assert.equal(plan.queries[2].q.length, 200);
    assert.equal(plan.franchise, 'The Lord of the Rings');
    assert.deepEqual(normalizeResearchPlan(null).queries, []);
});

test('the fan wiki comes from the planner hint, then a short franchise name, and is remembered', async () => {
    const hosts = [];
    const fetchImpl = async input => { hosts.push(new URL(String(input)).hostname); return /known|onepiece/.test(String(input)) ? json({ query: { general: { sitename: 'One Piece Wiki' } } }) : json({}, 404); };
    const cache = new Map();
    const found = await resolveFandomApi('onepiece', 'One Piece', { fetchImpl, cache });
    assert.equal(found.api, 'https://onepiece.fandom.com/api.php');
    assert.equal(found.site, 'One Piece Wiki');
    assert.equal((await resolveFandomApi('onepiece', 'One Piece', { fetchImpl, cache })).site, 'One Piece Wiki');
    assert.equal(hosts.length, 1, 'a confirmed wiki is not looked up again');
    hosts.length = 0;
    assert.equal((await resolveFandomApi('wrongguess', 'One Piece', { fetchImpl })).host, 'onepiece.fandom.com');
    assert.equal((await resolveFandomApi('', 'One Piece', { fetchImpl, cache: new Map() })).host, 'onepiece.fandom.com');
    hosts.length = 0;
    // A long title must not steer lookups onto an unrelated single-word wiki.
    assert.equal(await resolveFandomApi('', 'The Lord of the Rings', { fetchImpl }), null);
    assert.deepEqual(hosts, []);
    assert.equal(await resolveFandomApi('', 'The Witcher', { fetchImpl }), null);
});

test('wiki lookups read the franchise wiki first and fall back to Wikipedia when it has nothing', async () => {
    const network = fakeNetwork([
        ['lotr.fandom.com/api.php', url => url.searchParams.get('action') === 'query' && url.searchParams.get('meta')
            ? json({ query: { general: { sitename: 'The One Wiki to Rule Them All' } } })
            : url.searchParams.get('list') === 'search' ? (url.searchParams.get('srsearch') === 'Watcher in the Water' ? search(['Watcher in the Water']) : search([])) : page('Watcher in the Water', article([PROSE]))],
        ['en.wikipedia.org/w/api.php', url => url.searchParams.get('list') === 'search' ? search(['Galadriel', 'Galadriel (disambiguation)']) : page('Galadriel', article(['Galadriel is a character created by J. R. R. Tolkien in his Middle-earth writings.']))],
    ]);
    const result = await runResearch({ plan: { franchise: 'The Lord of the Rings', wiki_hint: 'lotr', queries: [{ q: 'Galadriel', target: 'wiki' }, { q: 'Watcher in the Water', target: 'wiki', wants: 'Moria' }] },
        engine: { provider: 'none' } }, { fetchImpl: network.fetchImpl, cache: new Map() });
    assert.equal(result.sources.length, 2);
    assert.equal(result.sources[0].publisher, 'Wikipedia');
    assert.match(result.sources[0].url, /^https:\/\/en\.wikipedia\.org\/wiki\/Galadriel$/);
    assert.equal(result.sources[1].publisher, 'The One Wiki to Rule Them All');
    assert.match(result.sources[1].text, /^Galadriel was the Lady/);
    assert.equal(result.engine.configured, false);
    const agents = network.calls.map(call => call.headers['User-Agent']);
    assert.ok(agents.every(agent => /^TaleFairyCanonResearch\//.test(agent)), 'a descriptive user agent is sent to every wiki');
    const ask = network.calls.find(call => call.url.searchParams.get('list') === 'search' && call.url.searchParams.get('srsearch') === 'Watcher in the Water');
    assert.equal(ask.url.searchParams.get('srprop'), '', 'snippets are not requested');
});

test('a web lookup without an engine is reported, never guessed, and planning material is unchanged', async () => {
    const network = fakeNetwork([['en.wikipedia.org', () => search([])]]);
    const result = await runResearch({ plan: { franchise: 'Original story', queries: [{ q: 'Galadriel history', target: 'web' }] }, engine: { provider: 'none' } }, { fetchImpl: network.fetchImpl });
    assert.deepEqual(result.sources, []);
    assert.match(result.notices[0], /No web engine is configured/);
    const missingKey = await runResearch({ plan: { queries: [{ q: 'Galadriel history', target: 'web' }] }, engine: { provider: 'tavily' } }, { fetchImpl: network.fetchImpl });
    assert.match(missingKey.notices[0], /missing a valid key/);
    assert.equal(network.calls.length, 0, 'no search endpoint is called without a key');
});

test('keyed engines send the key only to their own endpoint and never visit result pages', async () => {
    const cases = [
        ['tavily', 'https://api.tavily.com/search', { results: [{ title: 'Galadriel', url: 'https://example.org/a', content: 'Lady of Lothlorien' }] }, call => call.headers.Authorization === 'Bearer secret-key' && call.body.query === 'Galadriel'],
        ['brave', 'https://api.search.brave.com/res/v1/web/search', { web: [{ title: 'Galadriel', url: 'https://example.org/a', description: 'Lady of Lothlorien' }] }, call => call.headers['X-Subscription-Token'] === 'secret-key' && call.url.searchParams.get('q') === 'Galadriel'],
        ['exa', 'https://api.exa.ai/search', { results: [{ title: 'Galadriel', url: 'https://example.org/a', text: 'Lady of Lothlorien' }] }, call => call.headers['x-api-key'] === 'secret-key' && call.body.numResults === 3],
        ['serper', 'https://google.serper.dev/search', { organic: [{ title: 'Galadriel', link: 'https://example.org/a', snippet: 'Lady of Lothlorien' }] }, call => call.headers['X-API-KEY'] === 'secret-key'],
    ];
    for (const [provider, endpoint, reply, sent] of cases) {
        const network = fakeNetwork([[endpoint, json(reply)]]);
        const result = await runResearch({ plan: { franchise: 'The Lord of the Rings', queries: [{ q: 'Galadriel', target: 'web' }] }, engine: { provider }, key: 'secret-key' }, { fetchImpl: network.fetchImpl });
        assert.equal(result.engine.configured, true, provider);
        assert.equal(result.sources.length, 1, provider);
        assert.equal(result.sources[0].text, 'Lady of Lothlorien');
        assert.equal(result.sources[0].kind, 'web');
        assert.equal(result.sources[0].publisher, provider);
        assert.equal(network.calls.length, 1, provider);
        assert.equal(network.calls[0].url.origin + network.calls[0].url.pathname, endpoint);
        assert.ok(sent(network.calls[0]), `${provider} request shape`);
        assert.ok(!JSON.stringify(result).includes('secret-key'), 'the key is not part of the result');
    }
});

test('Tavily without a key selects keyless access by header and sends no credential', async () => {
    const network = fakeNetwork([['api.tavily.com/search', json({ results: [{ title: 'Astarion guide', url: 'https://example.org/astarion', content: 'Raise approval before the first long rest.' }] })]]);
    const result = await runResearch({ plan: { queries: [{ q: 'Astarion romance approval', target: 'web' }] }, engine: { provider: 'tavily-keyless' }, key: 'a-key-that-must-not-be-sent' }, { fetchImpl: network.fetchImpl });
    assert.equal(result.engine.configured, true, 'no key is required');
    assert.equal(result.sources.length, 1);
    assert.equal(result.sources[0].text, 'Raise approval before the first long rest.');
    assert.equal(network.calls.length, 1);
    const headers = network.calls[0].headers;
    assert.equal(headers['X-Tavily-Access-Mode'], 'keyless');
    assert.equal(Object.keys(headers).some(name => /authorization|api-key|x-api-key/iu.test(name)), false, 'no credential header is sent');
    assert.equal(network.calls[0].body.api_key, undefined);
    assert.ok(!JSON.stringify(network.calls[0]).includes('a-key-that-must-not-be-sent'));
    assert.equal(KEYLESS_ENGINES.join(','), 'tavily-keyless');
    const limited = fakeNetwork([['api.tavily.com/search', json({ detail: { error: 'Keyless rate limit reached. Sign up for a free API key to continue.' } }, 429)]]);
    const refused = await runResearch({ plan: { queries: [{ q: 'Astarion', target: 'web' }] }, engine: { provider: 'tavily-keyless' } }, { fetchImpl: limited.fetchImpl });
    assert.equal(refused.sources.length, 0);
    assert.match(refused.notices[0], /Web search failed for "Astarion": Request failed \(HTTP 429\): Keyless rate limit reached\. Sign up for a free API key to continue\./);
});

test('a rejected key and a non-JSON SearXNG answer become notices', async () => {
    const rejected = fakeNetwork([['api.tavily.com', json({ detail: 'Unauthorized' }, 401)]]);
    const result = await runResearch({ plan: { queries: [{ q: 'Galadriel', target: 'web' }] }, engine: { provider: 'tavily' }, key: 'bad' }, { fetchImpl: rejected.fetchImpl });
    assert.deepEqual(result.sources, []);
    assert.match(result.notices[0], /Web search failed for "Galadriel": Request failed \(HTTP 401\): Unauthorized/, 'the service\'s own reason is kept');
    const searxng = fakeNetwork([['searx.example.org', () => new Response('<html>blocked</html>', { status: 200 })]]);
    const blocked = await runResearch({ plan: { queries: [{ q: 'Galadriel', target: 'web' }] }, engine: { provider: 'searxng', searxngUrl: 'https://searx.example.org' } }, { fetchImpl: searxng.fetchImpl });
    assert.equal(blocked.sources.length, 0);
    assert.ok(blocked.notices[0].includes('SearXNG'));
    for (const searxngUrl of ['http://searx.example.org', 'https://127.0.0.1', 'https://10.0.0.1/search', 'https://localhost']) {
        const refused = fakeNetwork([]);
        const outcome = await runResearch({ plan: { queries: [{ q: 'Galadriel', target: 'web' }] }, engine: { provider: 'searxng', searxngUrl } }, { fetchImpl: refused.fetchImpl });
        assert.equal(refused.calls.length, 0, searxngUrl);
        assert.equal(outcome.sources.length, 0);
        assert.ok(outcome.notices[0].includes('SearXNG'), searxngUrl);
    }
});

test('results are deduplicated, bounded, and a broken source does not hide the others', async () => {
    const long = 'word '.repeat(1200).trim();
    const network = fakeNetwork([
        ['lotr.fandom.com', () => json({ query: { general: { sitename: 'One Wiki' } } })],
        ['en.wikipedia.org', url => {
            if (url.searchParams.get('list') === 'search') return search(['Same title']);
            if (url.searchParams.get('page') === 'Same title' && network.calls.filter(call => call.url.searchParams.get('page') === 'Same title').length > 1) return json({}, 500);
            return page('Same title', article([long, long]));
        }],
    ]);
    const plan = { franchise: 'Lotr', wiki_hint: 'lotr', queries: [
        { q: 'Same title', target: 'wiki' }, { q: 'Same title again', target: 'wiki' }, { q: 'Third', target: 'wiki' },
        { q: 'Fourth', target: 'wiki' }, { q: 'Fifth', target: 'wiki' }, { q: 'Sixth', target: 'wiki' }, { q: 'Seventh', target: 'wiki' }, { q: 'Eighth', target: 'wiki' }, { q: 'Ninth', target: 'wiki' }] };
    const result = await runResearch({ plan, engine: { provider: 'none' } }, { fetchImpl: network.fetchImpl, limits: { queries: 2, resultsPerQuery: 3, sourceChars: 1500, totalChars: 2400, leadChars: 700, passages: 4, searchResults: 3, timeoutMs: 1000, maxBodyBytes: 100000, concurrency: 3 } });
    assert.equal(result.sources.length, 1, 'the same page is reported once');
    assert.ok(result.sources[0].text.length <= 1500);
    assert.ok(result.notices.some(notice => /Wikipedia lookup failed/.test(notice)), result.notices.join('\n'));
    assert.ok(result.sources.reduce((sum, item) => sum + item.text.length, 0) <= 2400);
});

test('one lookup run ends at its overall deadline and keeps what was already found', async () => {
    const slow = async (input, init) => { await new Promise(resolve => setTimeout(resolve, 60)); return search(['Late']); };
    const network = fakeNetwork([
        ['lotr.fandom.com', url => url.searchParams.get('meta') ? json({ query: { general: { sitename: 'One Wiki' } } }) : json({}, 404)],
        ['en.wikipedia.org', url => url.searchParams.get('srsearch') === 'Galadriel' ? search(['Galadriel']) : slow()],
        ['en.wikipedia.org/w/api.php', () => {}],
    ]);
    // The fast wiki answers for the first lookup; every later request waits past the budget.
    let calls = 0;
    const fetchImpl = async (input, init) => {
        const url = new URL(String(input));
        if (url.searchParams.get('action') === 'parse') { calls++; return calls > 1 ? new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason), { once: true })) : page('Galadriel', article([PROSE])); }
        return url.searchParams.get('list') === 'search' && url.searchParams.get('page') !== 'x' ? search(['Galadriel']) : search(['Other']);
    };
    const limits = { ...RESEARCH_LIMITS, totalTimeoutMs: 40, concurrency: 1 };
    const result = await runResearch({ plan: { franchise: 'Lotr', wiki_hint: 'lotr', queries: [{ q: 'Galadriel', target: 'wiki' }, { q: 'Other', target: 'wiki' }, { q: 'Third', target: 'wiki' }] }, engine: { provider: 'none' } }, { fetchImpl, limits, cache: new Map() });
    assert.equal(result.sources.length, 1, 'the lookup that finished in time is kept');
    assert.equal(result.sources[0].title, 'Galadriel');
    assert.ok(calls <= 2, `later lookups are not started once the budget is used (${calls})`);
    assert.equal(RESEARCH_LIMITS.totalTimeoutMs, 45000);
    void network; void slow;
});

test('the engine key is stored for the signed-in user only and never leaves the server', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tale-fairy-research-'));
    try {
        const store = createResearchKeyStore();
        assert.equal(store.read({ root }), null);
        store.save({ root }, { provider: 'tavily', key: '  secret-key  ' });
        assert.deepEqual(store.read({ root }), { provider: 'tavily', key: 'secret-key', savedAt: store.read({ root }).savedAt });
        const file = path.join(root, 'tale-fairy', 'research-key.json');
        if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600);
        assert.throws(() => store.save({ root }, { provider: 'none', key: 'x' }), /Unsupported research engine/);
        assert.throws(() => store.save({ root }, { provider: 'exa', key: '   ' }), /valid engine key/);
        assert.throws(() => store.save({}, { provider: 'exa', key: 'k' }), /storage is unavailable/);
        store.clear({ root });
        assert.equal(store.read({ root }), null);
        assert.equal(fs.existsSync(file), false);
    } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('plugin routes answer research, keep the key server-side and advertise the capability', async () => {
    const routes = new Map();
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tale-fairy-research-routes-'));
    const originalLog = console.log;
    console.log = () => {};
    try {
        await init({ get: (p, fn) => routes.set(`GET ${p}`, fn), post: (p, fn) => routes.set(`POST ${p}`, fn), delete: (p, fn) => routes.set(`DELETE ${p}`, fn) },
            { fetchImpl: fakeNetwork([['en.wikipedia.org', url => url.searchParams.get('list') === 'search' ? search(['Galadriel']) : page('Galadriel', article([PROSE]))]]).fetchImpl });
    } finally { console.log = originalLog; }
    const user = { user: { directories: { root } } };
    const call = async (route, body = {}, req = user) => {
        const out = { code: 0, payload: null, status(code) { this.code = code; return this; }, json(value) { this.payload = value; return this; } };
        await routes.get(route)({ ...req, body }, out);
        return out;
    };
    const health = await call('GET /health');
    assert.equal(health.payload.research, 1);
    assert.match(health.payload.version, /^\d+\.\d+\.\d+$/);

    assert.equal((await call('GET /research-key')).payload.engine.configured, false);
    const saved = await call('POST /research-key', { provider: 'brave', key: 'secret-key' });
    assert.deepEqual(saved.payload, { ok: true, engine: { provider: 'brave', configured: true } });
    assert.equal((await call('GET /research-key')).payload.engine.provider, 'brave');
    assert.equal((await call('POST /research-key', { provider: 'searxng', key: 'x' })).code, 400);
    const body = { plan: { franchise: 'The Lord of the Rings', wiki_hint: 'lotr', queries: [{ q: 'Galadriel', target: 'wiki' }] }, engine: { provider: 'brave' } };
    const researched = await call('POST /research', body);
    assert.equal(researched.code, 0);
    assert.equal(researched.payload.ok, true);
    assert.equal(researched.payload.sources.length, 1);
    assert.ok(!JSON.stringify(researched.payload).includes('secret-key'));
    // Another signed-in account has no key and cannot use the first account's.
    const other = fs.mkdtempSync(path.join(os.tmpdir(), 'tale-fairy-research-other-'));
    try {
        assert.equal((await call('GET /research-key', {}, { user: { directories: { root: other } } })).payload.engine.configured, false);
    } finally { fs.rmSync(other, { recursive: true, force: true }); }
    const removed = await call('DELETE /research-key');
    assert.equal(removed.payload.engine.configured, false);
    assert.equal(ENGINE_PROVIDERS.join(','), 'none,tavily,brave,exa,serper,tavily-keyless,searxng');
});
