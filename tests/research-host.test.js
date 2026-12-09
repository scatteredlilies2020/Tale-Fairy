import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

import { generationHarness } from './helpers/generation-harness.js';
import { extractJson } from '../extension/analysis.js';
import { completionText } from '../extension/completion-response.js';
import { readEvidenceProviders, evidenceRevisionKey } from '../extension/evidence-providers.js';
import { DEFAULT_RESEARCH_SETTINGS, formatResearch, normalizeResearch, parseResearchPlan, readResearch, RESEARCH_KEY, RESEARCH_PLANNER_TIMEOUT_MS,
    RESEARCH_RESPONSE_TOKENS, RESEARCH_SCHEMA, researchAvailability, researchContext, researchIsFresh, researchModelSelection, researchReasoningMode,
    researchSummary, researchSystem } from '../extension/research.js';

const source = readFileSync(new URL('../extension/index.js', import.meta.url), 'utf8');

// The real reference key is a short hash of the card, scenario and World Info.
const referenceKey = (chatId, _messages, inputs = {}) => {
    const text = JSON.stringify(inputs);
    let a = 2166136261;
    for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    return `v2:${text.length}:${a >>> 0}:${chatId}`;
};
const CARD_INPUTS = { card: { name: 'Character' }, scenario: 'Eregion', worlds: [['lore', 'abc']] };

// The browser wiring lives in index.js beside code that needs a real host, so
// the same functions are lifted from its source into a scope with controlled
// planner and server transports. Research is enabled here; the shared harness
// keeps it off.
function extract(scope, names) {
    for (const name of names) {
        const match = source.match(new RegExp(`(?:export )?(?:async )?function ${name}\\([^]*?^}`, 'm'));
        assert.ok(match, name);
        vm.runInContext(match[0].replace(/^export /u, ''), scope);
    }
}

function researchHarness({ settings = {}, research = null, plan = null, server = null, chatId = 'chat' } = {}) {
    let metadata = { ...(research ? { [RESEARCH_KEY]: research } : {}) };
    const planner = [], requests = [], problems = [];
    let currentChat = chatId, saves = 0;
    const merged = { ...DEFAULT_RESEARCH_SETTINGS, researchEnabled: true, ...settings };
    const context = () => ({ chatMetadata: metadata, getCurrentChatId: () => currentChat, name1: 'Player', name2: 'Character',
        updateChatMetadata(value) { metadata = { ...metadata, ...value }; }, saveMetadata: async () => { saves++; }, getRequestHeaders: () => ({ 'X-CSRF': 'token' }) });
    const status = { textContent: '' };
    const scope = vm.createContext({
        console, DOMException, AbortController, setTimeout, clearTimeout,
        // The elapsed display ticks on an interval; tests only check that it starts and stops.
        setInterval: () => 1, clearInterval() {},
        EXTENSION_ID: 'test', PLANNER_SERVER_BASE: '/api/plugins/tale-fairy',
        getSettings: () => merged, currentContext: context,
        loadState: () => ({}), messagesFromChat: value => value, bootstrapContext: () => ({ description: 'A elf in Middle-earth' }),
        generationInputs: () => ({ card: { name: 'Character' }, scenario: 'Eregion', worlds: [['lore', 'abc']] }),
        plotInputKey: referenceKey,
        DEFAULT_RESEARCH_SETTINGS, formatResearch, normalizeResearch, parseResearchPlan, readResearch, RESEARCH_KEY, RESEARCH_PLANNER_TIMEOUT_MS,
        RESEARCH_RESPONSE_TOKENS, RESEARCH_SCHEMA, researchAvailability, researchContext, researchIsFresh, researchModelSelection, researchReasoningMode,
        researchSummary, researchSystem, extractJson, completionText,
        researchStage: '', researchStartedAt: 0, researchTicker: null, researchAutoPaused: false,
        requestAnalysisOnce: async (prompt, signal, meta, spec) => {
            planner.push({ prompt: JSON.parse(prompt), meta, spec });
            if (plan instanceof Error) throw plan;
            const text = typeof plan === 'string' ? plan : JSON.stringify(plan);
            return spec.parseResponse({ choices: [{ message: { content: text }, finish_reason: 'stop' }] });
        },
        plannerNativeFetch: async (url, init = {}) => {
            requests.push({ url, body: JSON.parse(init.body), headers: init.headers, signal: init.signal });
            if (server instanceof Error) throw server;
            if (typeof server === 'function') return server(url, init);
            return new Response(JSON.stringify(server), { status: 200, headers: { 'content-type': 'application/json' } });
        },
        getRequestHeaders: () => ({}), renderResearch: () => {}, recordPlannerProblem: (label, error) => problems.push({ label, message: error.message }),
        document: { querySelector: () => status },
        researchPromise: null, researchAbort: null, researchError: '',
    });
    extract(scope, ['researchReferenceKey', 'saveResearch', 'researchServerApi', 'runCanonResearch', 'ensureCanonResearch', 'timedOutAfter']);
    return { scope, planner, requests, problems, settings: merged,
        research: () => readResearch(metadata), raw: () => metadata[RESEARCH_KEY],
        changeChat: () => { currentChat = 'other-chat'; }, saves: () => saves };
}

const LOOKUP = { search: true, franchise: 'The Lord of the Rings', basis: 'canon', scope: 'Third Age, books', wiki_hint: 'lotr',
    queries: [{ q: 'Galadriel', target: 'wiki', wants: 'her history' }] };
const SERVER = { ok: true, sources: [{ kind: 'wiki', publisher: 'One Wiki', host: 'lotr.fandom.com', title: 'Galadriel', url: 'https://lotr.fandom.com/wiki/Galadriel', text: 'Galadriel was the Lady of Lothlorien.' }],
    notices: ['No web engine is configured.'], wikis: ['lotr.fandom.com'], engine: { provider: 'none', configured: false } };

test('research asks the planner, sends the plan to the server plugin and saves the result for this chat', async () => {
    const h = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchEngine: 'none', researchWikipediaLang: 'en', researchWikiUrl: 'https://example-wiki.org/api.php', researchFocus: 'books only' } });
    const result = await h.scope.runCanonResearch({ force: true });
    assert.equal(result.research.status, 'ok');
    assert.equal(h.planner.length, 1, 'one small planner request');
    assert.equal(h.requests.length, 1, 'one server request');
    assert.equal(h.saves(), 1, 'one chat metadata save');
    const request = h.planner[0];
    assert.equal(request.spec.schema.name, 'tale_fairy_canon_research_v1');
    assert.equal(request.spec.singleShot, false, 'the non-single-shot transport retries when a provider requires reasoning');
    assert.equal(request.spec.compactOutput, true, 'and still asks for plain JSON, with no structured-output negotiation');
    assert.equal(request.spec.allowValidationRepair, undefined, 'an unreadable answer is not retried for a second paid request');
    assert.equal(request.spec.responseTokens, RESEARCH_RESPONSE_TOKENS);
    assert.equal(request.spec.reasoningMode, '', 'research inherits the planner reasoning setting');
    assert.equal(request.meta, null, 'research is never handed to the detached server planner');
    assert.equal(request.prompt.roleplay.character_name, 'Character');
    assert.equal(request.prompt.roleplay.card.description, 'A elf in Middle-earth');
    assert.equal(request.prompt.user_focus, 'books only');
    assert.deepEqual(request.prompt.available, { wikipedia: true, fandom: true, custom_wiki: true, web: false });
    assert.equal(h.requests[0].url, '/api/plugins/tale-fairy/research');
    assert.equal(h.requests[0].body.plan.wiki_hint, 'lotr');
    assert.equal(h.requests[0].body.plan.queries[0].q, 'Galadriel');
    assert.deepEqual(h.requests[0].body.engine, { provider: 'none', searxngUrl: '' });
    assert.equal(h.requests[0].body.customWikiUrl, 'https://example-wiki.org/api.php');
    assert.equal(h.requests[0].body.wikipediaLanguage, 'en');
    const saved = h.research();
    assert.equal(saved.franchise, 'The Lord of the Rings');
    assert.equal(saved.scope, 'Third Age, books');
    assert.deepEqual(saved.queries.map(item => item.q), ['Galadriel']);
    assert.equal(saved.sources[0].title, 'Galadriel');
    assert.equal(saved.notices.join('|'), 'No web engine is configured.');
    assert.equal(saved.searchedAt > 0, true);
    assert.equal(saved.referenceKey, referenceKey('chat', [], CARD_INPUTS), 'the record remembers which references it describes');
    assert.equal(Object.hasOwn(h.raw(), 'chatId'), false, 'the chat id is a save guard, not stored state');
});

test('a planner that finds nothing to look up saves an empty record without calling the server', async () => {
    const h = researchHarness({ plan: { search: false, franchise: 'Original story', basis: 'original', queries: [] } });
    const result = await h.scope.runCanonResearch({ force: true });
    assert.equal(result.research.status, 'empty');
    assert.equal(h.requests.length, 0);
    assert.equal(h.research().franchise, 'Original story');
    const queries = researchHarness({ plan: { search: true, franchise: 'X', basis: 'canon', queries: [] } });
    assert.equal((await queries.scope.runCanonResearch({ force: true })).research.status, 'empty');
    assert.equal(queries.requests.length, 0, 'no plan, no lookup');
});

test('a failed planner request or server answer is reported and leaves earlier research and planning untouched', async () => {
    const earlier = normalizeResearch({ status: 'ok', franchise: 'Earlier', searchedAt: Date.now(), referenceKey: 'ref',
        sources: [{ title: 'Old', url: 'https://lotr.fandom.com/wiki/Old', text: 'Earlier saved source text.' }] });
    const plannerFailure = researchHarness({ plan: Error('Planner endpoint unavailable'), research: earlier });
    const failed = await plannerFailure.scope.runCanonResearch({ force: true });
    assert.equal(failed.error, 'Planner endpoint unavailable');
    assert.equal(plannerFailure.requests.length, 0);
    assert.deepEqual(plannerFailure.problems.map(item => item.label), ['Canon research']);
    assert.equal(plannerFailure.saves(), 0);
    assert.equal(formatResearch(plannerFailure.research()), formatResearch(earlier), 'the earlier lookup stays exactly as it was');

    const offline = researchHarness({ plan: LOOKUP, server: Error('network down') });
    assert.equal((await offline.scope.runCanonResearch({ force: true })).error, 'network down');
    assert.equal(offline.saves(), 0);

    const missing = researchHarness({ plan: LOOKUP, server: (_url, init) => new Response('<html>Not found</html>', { status: 404 }) });
    const notInstalled = await missing.scope.runCanonResearch({ force: true });
    assert.match(notInstalled.error, /does not offer canon research\. Update it and restart SillyTavern/);

    const refused = researchHarness({ plan: LOOKUP, server: { ok: false, error: 'Unsupported research engine.' } });
    assert.equal((await refused.scope.runCanonResearch({ force: true })).error, 'Unsupported research engine.');

    const garbage = researchHarness({ plan: 'I could not decide anything.' });
    const unreadable = await garbage.scope.runCanonResearch({ force: true });
    assert.match(unreadable.error, /not a JSON object/);
    assert.equal(garbage.requests.length, 0, 'nothing is searched when the planner gave no usable plan');
});

test('a chat switch or Stop during research saves nothing', async () => {
    let release;
    const waiting = researchHarness({ plan: LOOKUP, server: SERVER });
    waiting.scope.requestAnalysisOnce = () => { waiting.planner.push({}); return new Promise(resolve => { release = resolve; }); };
    const first = waiting.scope.runCanonResearch({ force: true });
    const second = waiting.scope.runCanonResearch({ force: true });
    assert.equal(waiting.planner.length, 1, 'a second click while the planner is still answering starts nothing new');
    waiting.changeChat();
    release({ choices: [{ message: { content: JSON.stringify(LOOKUP) } }] });
    assert.match(JSON.stringify(await first), /chat changed/);
    assert.match(JSON.stringify(await second), /chat changed/, 'the second click shares the first result');
    assert.equal(waiting.saves(), 0);
    assert.equal(waiting.raw(), undefined);

    const stopped = researchHarness({ plan: LOOKUP, server: SERVER });
    stopped.scope.requestAnalysisOnce = (_prompt, signal) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Stopped.', 'AbortError')), { once: true }));
    const running = stopped.scope.runCanonResearch({ force: true });
    stopped.scope.researchAbort.abort(new DOMException('Settings changed.', 'AbortError'));
    assert.equal(JSON.stringify(await running), JSON.stringify({ skipped: 'stopped' }));
    assert.equal(stopped.problems.length, 0, 'a deliberate stop is not a planner problem');
    assert.equal(stopped.saves(), 0);
    assert.equal(stopped.scope.researchPromise, null, 'the slot is released for the next run');
});

test('automatic research runs only when enabled, allowed by its mode, and not already covered by a fresh record', async () => {
    const off = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchEnabled: false } });
    assert.equal(JSON.stringify(await off.scope.ensureCanonResearch()), JSON.stringify({ skipped: 'disabled' }));
    assert.equal(off.planner.length, 0, 'off means no planner request and no server request');
    assert.equal(off.requests.length, 0);

    const manual = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchMode: 'manual' } });
    assert.equal(JSON.stringify(await manual.scope.ensureCanonResearch()), JSON.stringify({ skipped: 'mode' }));
    assert.equal(manual.planner.length, 0);
    const forced = await manual.scope.runCanonResearch({ force: true });
    assert.equal(forced.research.status, 'ok', 'the button works in manual mode');

    const fresh = normalizeResearch({ status: 'ok', franchise: 'Saved', searchedAt: Date.now(), referenceKey: referenceKey('chat', [], CARD_INPUTS),
        sources: [{ title: 'Saved', url: 'https://en.wikipedia.org/wiki/Saved', text: 'Saved source text that is still current.' }] });
    const covered = researchHarness({ plan: LOOKUP, server: SERVER, research: fresh });
    const reused = await covered.scope.ensureCanonResearch();
    assert.equal(reused.skipped, 'fresh');
    assert.equal(covered.planner.length, 0, 'a current lookup is reused without any request');
    assert.equal(formatResearch(reused.research), formatResearch(fresh));

    const changed = researchHarness({ plan: LOOKUP, server: SERVER, research: { ...fresh, referenceKey: 'chat:old-card' } });
    assert.equal((await changed.scope.ensureCanonResearch()).research.status, 'ok');
    assert.equal(changed.planner.length, 1, 'a changed card or World Info asks again');
    assert.equal(changed.planner[0].prompt.previous_research.lookups.length, 0, 'an older record without lookups sends an empty list');
    assert.match(changed.planner[0].prompt.previous_research.franchise, /^Saved$/);

    const stale = researchHarness({ plan: LOOKUP, server: SERVER, research: { ...fresh, searchedAt: Date.now() - 20 * 86400000 }, settings: { researchStaleDays: 14 } });
    assert.equal((await stale.scope.ensureCanonResearch()).research.status, 'ok');
    const every = researchHarness({ plan: LOOKUP, server: SERVER, research: fresh, settings: { researchMode: 'fresh' } });
    assert.equal((await every.scope.ensureCanonResearch()).research.status, 'ok');
});

test('the button re-runs research in manual mode even when a record exists', async () => {
    const stale = normalizeResearch({ status: 'ok', franchise: 'Saved', searchedAt: 5, sources: [{ title: 'Saved', url: 'https://en.wikipedia.org/wiki/Saved', text: 'Saved source text.' }] });
    const h = researchHarness({ plan: LOOKUP, server: SERVER, research: stale, settings: { researchMode: 'manual' } });
    const result = await h.scope.runCanonResearch({ force: true });
    assert.equal(result.research.franchise, 'The Lord of the Rings');
    assert.equal(h.saves(), 1);
});

test('the planning snapshot carries saved research beside the card, and nothing when there is none', () => {
    const withResearch = generationHarness([], undefined, { [RESEARCH_KEY]: { status: 'ok', franchise: 'The Lord of the Rings', scope: 'Third Age', searchedAt: Date.now(),
        sources: [{ kind: 'wiki', publisher: 'One Wiki', host: 'lotr.fandom.com', title: 'Galadriel', url: 'https://lotr.fandom.com/wiki/Galadriel', text: 'Galadriel was the Lady of Lothlorien.' }] } });
    const install = harness => {
        Object.assign(harness.scope, { readEvidenceProviders, evidenceRevisionKey, plannerStorage: () => null,
            replacementPlanningDeferred: () => false, bootstrapContext: () => ({ description: 'An elf in Eregion.' }),
            ownPromptKey: 'test', PLANNING_EPOCH_KEY: 'taleFairyPlanningEpoch', FUTURE_KEY: 'taleFairyFuture' });
        harness.scope.readEvidenceProviders = () => [];
        harness.scope.readResearch = readResearch;
        harness.scope.formatResearch = formatResearch;
        extract(harness.scope, ['readCampaignSnapshot']);
        return harness.scope.readCampaignSnapshot();
    };
    const snapshot = install(withResearch);
    assert.equal(snapshot.reference.description, 'An elf in Eregion.');
    assert.match(snapshot.reference.canonResearch, /^External canon research\n/);
    assert.match(snapshot.reference.canonResearch, /Franchise: The Lord of the Rings · Scope: Third Age/);
    assert.match(snapshot.reference.canonResearch, /not accepted history/);
    assert.match(snapshot.reference.canonResearch, /\n1\. Galadriel \(One Wiki, lotr\.fandom\.com\)\nGaladriel was the Lady of Lothlorien\./);
    const empty = install(generationHarness([], undefined, { [RESEARCH_KEY]: { status: 'empty', searchedAt: Date.now(), sources: [] } }));
    assert.equal(Object.hasOwn(empty.reference, 'canonResearch'), false, 'an empty record adds nothing to the planner input');
    const none = install(generationHarness([]));
    assert.equal(Object.hasOwn(none.reference, 'canonResearch'), false);
});

test('Stop ends the running lookup, saves nothing and pauses automatic research until it is run by hand', async () => {
    const h = researchHarness({ plan: LOOKUP, server: SERVER });
    let mark;
    h.scope.requestAnalysisOnce = (_prompt, signal) => new Promise((_resolve, reject) => {
        h.planner.push({});
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        mark = () => h.scope.researchAbort.abort(new DOMException('Canon research stopped by the user.', 'AbortError'));
    });
    const running = h.scope.runCanonResearch({ force: true });
    h.scope.researchAutoPaused = true; // the Stop button pauses before it aborts
    mark();
    assert.equal(JSON.stringify(await running), JSON.stringify({ skipped: 'stopped' }));
    assert.equal(h.saves(), 0);
    assert.equal(h.requests.length, 0, 'no server lookup is started after a stop');
    assert.equal(h.problems.length, 0, 'a stop is not a failure');
    assert.equal(JSON.stringify(await h.scope.ensureCanonResearch()), JSON.stringify({ skipped: 'paused' }), 'the next planning pass does not retry by itself');
    assert.equal(h.planner.length, 1);
    const resumed = researchHarness({ plan: LOOKUP, server: SERVER });
    resumed.scope.researchAutoPaused = true;
    assert.equal((await resumed.scope.runCanonResearch({ force: true })).research.status, 'ok', 'Research canon now lifts the pause');
    assert.equal(resumed.scope.researchAutoPaused, false);
});

test('a research model that never answers is given up after the time limit and reported', async () => {
    const h = researchHarness({ plan: LOOKUP, server: SERVER });
    h.scope.RESEARCH_PLANNER_TIMEOUT_MS = 10;
    h.scope.requestAnalysisOnce = (_prompt, signal) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    const result = await h.scope.runCanonResearch({ force: true });
    assert.match(result.error, /did not answer within 0s/);
    assert.equal(h.requests.length, 0);
    assert.equal(h.saves(), 0);
    assert.equal(h.problems.length, 1);
    assert.equal(h.scope.researchTicker, null, 'the elapsed display stops with the run');
    assert.equal(h.scope.researchStage, '');
    assert.equal(RESEARCH_PLANNER_TIMEOUT_MS, 120000);
    assert.equal(h.scope.researchAutoPaused, false, 'a timeout does not pause research');
});

test('the stage and elapsed time are tracked while research runs and cleared when it ends', async () => {
    const h = researchHarness({ plan: LOOKUP, server: SERVER });
    let release;
    // Like the real transport, the stand-in parses the model's answer before returning it.
    h.scope.requestAnalysisOnce = (_prompt, _signal, _meta, spec) => new Promise(resolve => { release = () => resolve(spec.parseResponse({ choices: [{ message: { content: JSON.stringify(LOOKUP) } }] })); });
    const pending = h.scope.runCanonResearch({ force: true });
    try {
        assert.equal(h.scope.researchStage, 'Waiting for the planner model', 'the status names what research is waiting on');
        assert.equal(h.scope.researchStartedAt > 0, true, 'the elapsed time has a start');
        assert.notEqual(h.scope.researchTicker, null, 'the display keeps updating');
    } finally { release(); }
    assert.equal((await pending).research.status, 'ok');
    assert.equal(h.scope.researchTicker, null, 'the display stops with the run');
    assert.equal(h.scope.researchStage, '');
    assert.equal(h.scope.researchStartedAt, 0);
    assert.match(source, /Waiting for the research model/, 'a separate research model is named in the status');
    assert.match(source, /Reading \$\{plan\.queries\.length\} canon lookup/, 'the lookup stage is named in the status');
    assert.match(source, /Math\.max\(0, Math\.round\(\(Date\.now\(\) - researchStartedAt\) \/ 1000\)\)\}s/, 'the status shows elapsed seconds');
});

test('research can use its own model, chosen the same way as the planner model', async () => {
    const shared = researchHarness({ plan: LOOKUP, server: SERVER });
    assert.equal((await shared.scope.runCanonResearch({ force: true })).research.status, 'ok');
    assert.equal(shared.planner[0].spec.selection, null, 'by default research follows the planner model');
    assert.equal(shared.planner[0].spec.reasoningMode, '', 'following the analysis model includes its reasoning setting');

    const direct = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchModelSeparate: true, researchModelSource: 'direct', researchModelProvider: 'custom',
        researchModelUrl: 'https://api.example.org/v1/', researchModel: 'fast-small', researchModelSecretId: 'secret-7', researchModelReasoning: 'low' } });
    assert.equal((await direct.scope.runCanonResearch({ force: true })).research.status, 'ok');
    assert.equal(JSON.stringify(direct.planner[0].spec.selection), JSON.stringify({ direct: true, provider: 'custom', model: 'fast-small', url: 'https://api.example.org/v1/', secretId: 'secret-7' }));
    assert.equal(direct.planner[0].spec.reasoningMode, 'low');

    const profile = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchModelSeparate: true, researchModelSource: 'profile', researchModelProfileId: 'profile-2', researchModelReasoning: 'maximum' } });
    await profile.scope.runCanonResearch({ force: true });
    assert.equal(JSON.stringify(profile.planner[0].spec.selection), JSON.stringify({ profileId: 'profile-2' }));
    assert.equal(profile.planner[0].spec.reasoningMode, '', 'an unknown reasoning value inherits the planner setting');

    const active = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchModelSeparate: true, researchModelSource: 'active', researchModelReasoning: 'medium' } });
    await active.scope.runCanonResearch({ force: true });
    assert.equal(JSON.stringify(active.planner[0].spec.selection), JSON.stringify({ active: true }));
    assert.equal(active.planner[0].spec.reasoningMode, 'medium');

    const unconfigured = researchHarness({ plan: LOOKUP, server: SERVER, settings: { researchModelSeparate: true, researchModelSource: 'direct' } });
    const failed = await unconfigured.scope.runCanonResearch({ force: true });
    assert.match(failed.error, /research API URL is not configured/);
    assert.equal(unconfigured.planner.length, 0, 'nothing is sent with an incomplete model choice');
    assert.equal(unconfigured.requests.length, 0);
    assert.throws(() => researchModelSelection({ researchModelSeparate: true, researchModelSource: 'direct', researchModelUrl: 'https://api.example.org/v1' }), /research model is not configured/);
    assert.throws(() => researchModelSelection({ researchModelSeparate: true, researchModelSource: 'profile' }), /research connection profile is not selected/);
    assert.equal(researchModelSelection({ researchModelSeparate: false, researchModelSource: 'direct' }), null);
    assert.equal(researchReasoningMode({ researchModelSeparate: true, researchModelReasoning: 'high' }), 'high');
    assert.equal(researchReasoningMode({ researchModelSeparate: false, researchModelReasoning: 'high' }), '', 'without a separate model research inherits the planner setting');
    assert.equal(researchReasoningMode({ researchModelSeparate: true }), '', 'the default inherits');
    assert.equal(researchReasoningMode({ researchModelSeparate: true, researchModelReasoning: 'auto' }), '');
    assert.equal(researchReasoningMode({ researchModelSeparate: true, researchModelReasoning: 'off' }), 'off', 'an explicit choice is honoured');
    assert.equal(researchReasoningMode({ researchModelSeparate: true, researchModelReasoning: 'nonsense' }), '');
    assert.match(source, /singleShot: false, compactOutput: true,\s*\n\s*systemPrompt: researchSystem\(\)/, 'research uses the transport that retries a refused reasoning control');
});

test('the campaign pass waits for research before reading its snapshot', () => {
    const body = source.match(/async function runCampaignAnalysis\(work\)\s*\{[^]*?\n\}/m)[0];
    const research = body.indexOf('await ensureCanonResearch(showCampaignPhase);');
    const snapshot = body.indexOf('const sharedSnapshot = readCampaignSnapshot();');
    const warmed = body.indexOf('await warmPlotWorldInputs(initial);');
    assert.ok(warmed > 0 && research > warmed, 'research runs after World Info is loaded, so its reference key is complete');
    assert.ok(research > 0 && snapshot > research, 'the snapshot is read after research has been saved');
    assert.match(body.slice(research, snapshot), /stopSequence !== analysisStopSequence/, 'the pass re-checks for a stop or chat change after research');
    const legacy = source.match(/const referenceSources = \[\];\s*if \(fullContextPass\) \{[^]*?\n        \}/m)[0];
    assert.ok(legacy.indexOf('await ensureCanonResearch();') < legacy.indexOf("referenceSources.push({ label: 'Canon research'"), 'the legacy path researches before adding the reference');
    assert.match(source, /researchAbort\?\.abort\(new DOMException\(reason, 'AbortError'\)\);\n\s+if \(!options\?\.preserveFuture\)/, 'Stop and chat changes cancel research');
});
