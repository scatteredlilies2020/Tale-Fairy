import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { PLANNER_RETRY_WAIT_MINUTES } from '../extension/planner-progress.js';

const source = await readFile(new URL('../extension/index.js', import.meta.url), 'utf8');
const stateSource = await readFile(new URL('../extension/state.js', import.meta.url), 'utf8');
const analysisSource = await readFile(new URL('../extension/analysis.js', import.meta.url), 'utf8');
const offscreenSource = await readFile(new URL('../extension/offscreen-world.js', import.meta.url), 'utf8');
const causalSource = await readFile(new URL('../extension/causal-context.js', import.meta.url), 'utf8');
const gmSource = await readFile(new URL('../extension/game-master.js', import.meta.url), 'utf8');
const schedulerSource = await readFile(new URL('../extension/planner-scheduler.js', import.meta.url), 'utf8');
const fallbackSource = await readFile(new URL('../extension/fallback-direction.js', import.meta.url), 'utf8');
const template = await readFile(new URL('../extension/settings.html', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
const pluginPackage = JSON.parse(await readFile(new URL('../plugin/package.json', import.meta.url), 'utf8'));
const pluginSource = await readFile(new URL('../plugin/index.js', import.meta.url), 'utf8');

test('CM availability repairs late binding and repaints creative cards without a planning trigger', () => {
    assert.match(source, /if \(bridge && bridge === continuityBoundBridge\) return/);
    assert.match(source, /readCampaignContinuity\(context, bridge\);\s+renderBoard\(\);/);
    assert.match(source, /bindContinuityBridge\(\);\s+refreshContinuityAvailability\(\);/);
    assert.match(source, /onChange: \(\) => renderBoard\(\)/);
    assert.doesNotMatch(source, /\$\{e\.confidence \|\| e\.status\}/);
});

test('fork compatibility does not require SillyTavern to export SHA-256', () => {
    assert.doesNotMatch(source, /from\s+['"]\/lib\.js['"]/u);
    assert.ok(source.includes(`import { sha256 } from './sha256.js?v=${manifest.version}';`));
    assert.ok(manifest.js.startsWith(`extension/index.js?v=${manifest.version}&`));
    assert.match(source, /return sha256\(JSON\.stringify\(value\)\)/u);
    assert.match(source, /writeNotebookArchive\(payload, \{ headers: getRequestHeaders\(\), hashFn: sha256 \}\)/u);
});

test('settings explanations stay concise', () => {
    const explanations = [...template.matchAll(/<small>([\s\S]*?)<\/small>/gu)].map(match => match[1]);
    assert.ok(explanations.length > 20);
    for (const explanation of explanations) {
        assert.ok(explanation.trim().split(/\s+/u).length <= 40, explanation);
        assert.doesNotMatch(explanation, /not a competing|not history|never injected|without making enemies/i);
    }
});

test('manual future planning and its status belong beside the other Guide controls', () => {
    const controls = template.slice(template.indexOf('<h4>Guide controls</h4>'),
        template.indexOf('<div class="living-world-guide-grid living-world-guide-note-grid">'));
    const buttons = controls.match(/<div class="living-world-guide-button-row">([\s\S]*?)<\/div>/u)?.[1];
    assert.ok(buttons, 'Guide controls have a shared action row');
    for (const action of ['guide', 'plan-future', 'rebuild', 'stop']) {
        assert.ok(buttons.includes(`data-action="${action}"`));
    }
    assert.match(controls, /data-role="future-status"/u);
    assert.match(controls, /leaving current cards and writer guidance unchanged/u);
    assert.equal([...template.matchAll(/data-action="plan-future"/gu)].length, 1);
    assert.equal([...template.matchAll(/data-role="future-status"/gu)].length, 1);
    const settings = template.slice(template.indexOf('<h4>Private future Chapters</h4>'),
        template.indexOf('<h4>Prompt placement</h4>'));
    assert.match(settings, /data-setting="future-enabled"/u);
    assert.match(settings, /data-setting="future-interval"/u);
    assert.doesNotMatch(settings, /data-action="plan-future"/u);
});

test('manifest, browser runtime, and detached plugin share the release version', () => {
    assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
    const script = new URL(manifest.js, 'https://extension.invalid/');
    const style = new URL(manifest.css, 'https://extension.invalid/');
    assert.equal(script.pathname, '/extension/index.js');
    assert.equal(style.pathname, '/extension/style.css');
    assert.equal(script.searchParams.get('v'), manifest.version);
    assert.equal(style.searchParams.get('v'), manifest.version);
    assert.equal(pluginPackage.version, manifest.version);
    assert.equal(pluginSource.match(/const VERSION = '([^']+)'/)?.[1], manifest.version);
    assert.equal(source.match(/const RUNTIME_VERSION = '([^']+)'/)?.[1], manifest.version);
});

test('future controls invalidate the cached settings template as well as scripts and CSS', () => {
    const templateUrl = source.match(/\.\/settings\.html\?[^`]+/)?.[0];
    assert.match(templateUrl, /&future-controls=1(?:&|$)/);
    assert.match(templateUrl, /&causal-futures=1(?:&|$)/);
});

test('creative contract updates invalidate the browser entry and schema imports', async () => {
    const story = await readFile(new URL('../extension/story-selection.js', import.meta.url), 'utf8');
    const bounded = await readFile(new URL('../extension/bounded-story.js', import.meta.url), 'utf8');
    assert.match(source, /from '\.\/story-director\.js\?[^']*story-director=1[^']*'/);
    assert.match(bounded, /from '\.\/campaign-planner\.js\?[^']*&working-plan=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1[^']*'/);
    assert.match(source, /from '\.\/campaign-session\.js\?[^']*&recovery=1&review-checkpoint=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1[^']*'/);
    assert.match(source, /from '\.\/planner-progress\.js\?[^']*&review-checkpoint=1&story-workshop=1[^']*'/);
    const session = await readFile(new URL('../extension/campaign-session.js', import.meta.url), 'utf8');
    assert.match(session, /from '\.\/campaign-runtime\.js\?[^']*&review-checkpoint=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1[^']*'/);
    for (const module of ['campaign-planner', 'state', 'generation-context']) {
        assert.match(source, new RegExp(`from '\\./${module}\\.js\\?[^']*&working-plan=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1[^']*'`));
    }
    assert.match(story, /from '\.\/selected-material\.js\?[^']*&creative=1&follow-through=1&story-goal=2&story-horizons=1[^']*'/);
    assert.match(story, /from '\.\/background-progress\.js\?[^']*&creative=1&follow-through=1[^']*'/);
});

for (const [marker, seeds] of [
    ['world-frame-activities', ['story-director.js', 'story-structure.js', 'chat-maintenance.js', 'storage-migration.js']],
    ['chat-maintenance', ['chat-maintenance.js', 'storage-migration.js']],
    ['shared-plans', ['generation-context.js']],
    ['context-chunks', ['planner-chunks.js', 'campaign-session.js', 'future-host.js']],
    ['future-notes', ['future-planner.js']],
    ['resource-policy', ['story-budget.js', 'story-director.js', 'campaign-session.js', 'story-structure.js', 'future-host.js', 'future-planner.js', 'working-plan.js', 'evidence-providers.js', 'campaign-continuity.js', 'index.js']],
    ['writer-fit', ['story-budget.js', 'story-director.js', 'campaign-planner.js', 'campaign-session.js', 'campaign-jobs.js', 'generation-context.js', 'index.js']],
    ['writer-target', ['story-budget.js', 'story-director.js', 'campaign-planner.js', 'generation-context.js', 'index.js']],
    ['causal-futures', ['future-causality.js', 'future-planner.js', 'future-host.js', 'future-cards.js', 'story-director.js', 'index.js']],
    ['future-controls', ['future-cards.js', 'future-planner.js', 'future-host.js', 'story-budget.js', 'story-director.js', 'index.js']],
    ['future-cards', ['future-cards.js', 'future-planner.js', 'future-host.js', 'index.js']],
    ['future-chapters', ['future-planner.js', 'future-host.js', 'campaign-runtime.js', 'campaign-session.js', 'campaign-jobs.js', 'story-director.js', 'index.js']],
    ['chapter-labels', ['story-structure.js', 'story-director.js', 'story-cards.js', 'index.js']],
    ['server-jobs', ['campaign-jobs.js', 'campaign-session.js', 'planner-progress.js', 'index.js']],
    ['saga-hierarchy', ['story-director.js', 'story-cards.js', 'index.js']],
    ['arc-focus', ['story-director.js']],
    ['genre-frame', ['story-director.js']],
    ['portable-frame', ['story-director.js', 'output-negotiation.js']],
    ['rp-world-frame', ['story-director.js']],
    ['frame-stability', ['story-director.js']],
    ['world-frame', ['story-director.js', 'story-structure.js']],
    ['fresh-summary', ['campaign-evidence.js', 'story-director.js', 'index.js']],
    ['creative-planning', ['campaign-runtime.js', 'campaign-session.js', 'story-director.js', 'planner-context.js', 'index.js']],
    ['present-future', ['story-structure.js', 'story-director.js', 'story-cards.js', 'index.js']],
    ['no-phase', ['story-director.js', 'story-cards.js']],
    ['player-cards', ['story-structure.js', 'story-director.js', 'story-cards.js', 'story-budget.js']],
    ['story-cards', ['story-cards.js', 'story-structure.js', 'story-director.js', 'story-budget.js', 'index.js']],
    ['ensemble-pressure', ['story-structure.js', 'story-director.js', 'story-budget.js', 'campaign-planner.js', 'index.js']],
    ['concise-arcs', ['story-structure.js', 'story-director.js', 'index.js']],
    ['story-structure', ['story-structure.js', 'story-director.js', 'working-plan.js', 'story-budget.js', 'bounded-story.js', 'campaign-planner.js', 'campaign-review.js', 'campaign-session.js', 'index.js']],
    ['story-director', ['story-director.js', 'campaign-session.js', 'planner-progress.js', 'index.js']],
    ['relaxed-conditions', ['story-initiative.js', 'working-plan.js', 'story-progression.js', 'story-outlook.js', 'story-preparation.js']],
    ['concise-prompts', ['story-preparation.js', 'output-negotiation.js']],
    ['autonomous-life', ['story-initiative.js', 'story-progression.js', 'working-plan.js', 'bounded-story.js', 'story-preparation.js', 'story-outlook.js', 'selected-material.js', 'index.js']],
    ['future-entry', ['working-plan.js', 'story-preparation.js', 'story-outlook.js']],
    ['story-life', ['story-progression.js', 'working-plan.js', 'bounded-story.js', 'story-preparation.js', 'story-outlook.js', 'selected-material.js', 'campaign-planner.js', 'campaign-review.js', 'planner-context.js', 'index.js']],
    ['story-lifecycle', ['campaign-planner.js', 'campaign-runtime.js', 'campaign-session.js', 'evidence-providers.js', 'generation-context.js', 'index.js', 'state.js']],
    ['story-horizons', ['bounded-story.js', 'campaign-planner.js', 'generation-context.js', 'selected-material.js', 'story-budget.js', 'story-selection.js']],
    ['story-progression', ['story-progression.js', 'working-plan.js', 'bounded-story.js']],
    ['rp-activities', ['bounded-story.js']],
    ['story-workshop', ['story-preparation.js', 'bounded-story.js', 'story-progression.js', 'campaign-session.js', 'planner-progress.js', 'index.js']],
    ['story-bridge', ['background-progress.js', 'bounded-story.js', 'campaign-planner.js', 'campaign-review.js', 'campaign-session.js', 'index.js', 'story-preparation.js', 'working-plan.js']],
    ['story-outlook', ['story-outlook.js', 'story-preparation.js', 'working-plan.js', 'bounded-story.js', 'selected-material.js']],
    ['story-throughline', ['story-progression.js', 'working-plan.js', 'bounded-story.js', 'story-preparation.js', 'story-outlook.js', 'campaign-review.js', 'planner-context.js', 'index.js']],
    ['persistent-entry', ['campaign-planner.js', 'story-preparation.js', 'index.js']],
    ['planner-depth', ['planner-budgets.js', 'planner-capacity.js', 'future-host.js']],
    ['retry-wait', ['planner-progress.js', 'campaign-session.js', 'future-host.js']],
]) test(`${marker} cache invalidation reaches every transitive browser importer`, async () => {
    const directory = new URL('../extension/', import.meta.url);
    const files = (await readdir(directory)).filter(name => name.endsWith('.js'));
    const edges = (await Promise.all(files.map(async file => {
        const text = await readFile(new URL(file, directory), 'utf8');
        return [...text.matchAll(/(?:from\s*|import\s*)['"]\.\/([^?'"/]+\.js)([^'"]*)['"]/g)]
            .map(match => ({ file, target: match[1], query: match[2] }));
    }))).flat();
    const changed = new Set(seeds);
    for (let size = -1; size !== changed.size;) {
        size = changed.size;
        for (const edge of edges) if (changed.has(edge.target)) changed.add(edge.file);
    }
    for (const edge of edges.filter(edge => changed.has(edge.target))) {
        assert.match(edge.query, new RegExp(`[?&]${marker}=${marker === 'writer-target' ? 2 : 1}(?:&|$)`), `${edge.file} must reload ${edge.target}`);
    }
    assert.match(manifest.js, new RegExp(`[?&]${marker}=${marker === 'writer-target' ? 2 : 1}(?:&|$)`));
});

test('the retry wait setting shares one policy between the panel, the browser entry and the server plugin', () => {
    const { default: fallback, min, max } = PLANNER_RETRY_WAIT_MINUTES;
    const templateUrl = source.match(/\.\/settings\.html\?[^`]+/)?.[0];
    assert.match(templateUrl, /&retry-wait=1(?:&|$)/);
    assert.ok(template.includes(`type="number" data-setting="planner-retry-wait" min="${min}" max="${max}" step="1" value="${fallback}"`));
    assert.match(source, /requestTimeoutMs: plannerRetryWaitMs\(getSettings\(\)\)/);
    assert.match(source, /\[data-setting="planner-retry-wait"\]'\)\.addEventListener\('change', e => \{ s\.plannerRetryWaitMinutes = normalizePlannerRetryWait\(e\.target\.value\); e\.target\.value = s\.plannerRetryWaitMinutes; save\(\); \}\);/,
        'the control saves the bounded value without invalidating the planner');
    assert.equal(source.split('timeoutMs: plannerResponseWait,').length - 1, 2, 'both the guide and the future sessions wait with the setting');
    assert.match(pluginSource, /requestedTimeoutMs\(req\.body\?\.requestTimeoutMs, requestTimeoutMs\)/);
    // Evaluate the server constants, so formatting never masks a different policy.
    const constant = name => Function(`return ${pluginSource.match(new RegExp(`^const ${name} = ([^;]+);$`, 'm'))[1]}`)();
    assert.equal(constant('REQUEST_TIMEOUT_MS'), fallback * 60 * 1000);
    assert.deepEqual(constant('REQUEST_TIMEOUT_LIMITS_MS'), [min * 60 * 1000, max * 60 * 1000]);
});

test('planner input proof travels through normal saves and detached recovery', () => {
    assert.match(source, /analysisSelection\.plotInputsKey = plotInputKey\(chatId, \[\], generationInputs\(context, current\)\)/);
    assert.match(source, /next\.analysisModel = analysisSelection/);
    assert.match(source, /next\.analysisModel = meta\.analysisSelection/);
    assert.match(pluginSource, /analysisSelection: suppliedMeta\.analysisSelection/);
});

test('planner and story context have separate visible status indicators', () => {
    assert.match(template, /Planner: <span data-role="analysis-status">/);
    assert.match(template, /Story context: <span data-role="injection-status">/);
    assert.match(template, /No request verified on this page/);
});

test('removed narrative mode has no dangling settings bindings', () => {
    assert.doesNotMatch(template, /data-setting="mode"/);
    assert.doesNotMatch(source, /data-setting="mode"/);
    assert.match(template, /Follow preset \(default\)/);
});

test('live and recovered planner results bound diagnostic prose before strict validation', () => {
    const parser = source.slice(source.indexOf('function parseAnalysisResponse('), source.indexOf('async function acknowledgeDetachedPlannerJob('));
    assert.match(parser, /normalizeAnalysisDiagnostics\(abstractIncrementalVisibleBranches\(rawResult\)\)/);
    assert.ok(parser.indexOf('normalizeAnalysisDiagnostics(') < parser.indexOf('validateAnalysisResult('));
    assert.match(parser, /transcriptHeadAlignmentErrors\(result, prompt\)/);
    assert.match(source, /parseAnalysisResponse\(job.text, alignmentPromptFromMeta\(meta\)\)/);
    assert.match(source, /parseAnalysisResponse\(value, prompt\)/);
    assert.match(source, /missingAnalysis \|\| 'No generated story frame yet\.'/);
    assert.match(source, /missingAnalysis \|\| 'No generated lore model yet\.'/);
});

test('roleplay injection never migrates the user default into a system message', () => {
    assert.match(source, /injectionRole:\s*DEFAULT_INJECTION_ROLE/);
    assert.doesNotMatch(source, /injectionRole\s*===\s*['"]user['"][^\n]*injectionRole\s*=\s*['"]system['"]/);
    assert.match(template, /<option value="user">User \(default\)<\/option>/);
    assert.match(template, /<option value="system">System<\/option>/);
    assert.match(template, /<option value="assistant">Assistant<\/option>/);
});

test('runtime uses causal context and deferred world state without prescriptive beat-director dependency', () => {
    assert.match(source, /from '\.\/causal-context\.js\?v=0\.14\.22'/);
    assert.match(stateSource, /from '\.\/causal-context\.js\?v=0\.14\.22'/);
    assert.doesNotMatch(source, /beat-director/);
    assert.doesNotMatch(stateSource, /beat-director/);
    assert.match(stateSource, /export const STATE_VERSION = 59/);
    assert.match(stateSource, /offscreenWorld/);
    assert.match(stateSource, /delete state\.beatDirective/);
});

test('planner contracts return active world conditions rather than future branches', () => {
    assert.match(analysisSource, /contract_version=12/);
    assert.match(analysisSource, /contract_version=13/);
    assert.match(analysisSource, /private creative GM/i);
    assert.match(analysisSource, /present causes only/i);
    assert.match(analysisSource, /world and updates contain factual state only/i);
    assert.match(analysisSource, /Explicit user\/OOC constraints and manifested consequences outrank proposals/i);
    assert.match(analysisSource, /deferred debt, not continuous ticking/i);
    assert.match(analysisSource, /Broad preparation may remain dormant/i);
    assert.match(analysisSource, /Keep unused possibilities/i);
    assert.match(offscreenSource, /scheduled arrival/i);
    assert.match(analysisSource, /transcript begins observation, not the world/i);
    assert.match(analysisSource, /Adapt to the RP/i);
    assert.match(analysisSource, /communities, settlements, organizations, institutions, resources, economies, infrastructure/i);
    assert.doesNotMatch(analysisSource, /one primary.*two.*alternatives/i);
});

test('provider context exposes only clean relevant conditions', () => {
    assert.match(causalSource, /RELEVANT UNDERLYING CONDITIONS/);
    assert.match(causalSource, /RELEVANT UNDERLYING CONDITIONS:/);
    assert.match(gmSource, /TALE FAIRY CONTEXT:'/);
    assert.doesNotMatch(gmSource, /Notebook proposals are not established history/i);
    assert.doesNotMatch(gmSource, /SELF-PROPELLING MOVEMENT|Every reply changes the current situation/i);
    assert.doesNotMatch(causalSource, /question|interrogat/i);
    assert.match(causalSource, /confidence !== 'tentative'/);
    assert.doesNotMatch(causalSource, /branchIndex|weighted random choice|NEXT-STEP EFFECT/);
    assert.match(stateSource, /formatCausalContext/);
    assert.match(stateSource, /if \(!enabled \|\| !isStoryGeneration\(generationType\)\) return ''/);
    assert.match(stateSource, /formatPacingPreference\(s\.pacing\.mode\)/);
});

test('generation archives and reuses the same causal slice for regeneration', () => {
    assert.match(source, /guidanceSnapshot\(state, guideSelectionOptions\(state, context\)\)/);
    assert.match(source, /payload, reused: true/);
    assert.doesNotMatch(source, /branchIndex|selectBeatBranchIndex/);
    const interceptor = source.slice(source.indexOf('export async function livingWorldGuideGenerateInterceptor'), source.indexOf('globalThis.livingWorldGuideGenerateInterceptor'));
    assert.doesNotMatch(interceptor, /await |analyzeNow\(/);
});

test('scratchpad rendering derives its request preview from defined live state', () => {
    assert.match(source, /const preparedSelection = generationGuideSelection\?\.chatId === chatId \? generationGuideSelection : null/);
    assert.doesNotMatch(source, /\bactiveSelection\b/);
});

test('failed planning supplies only transcript-grounded fallback conditions', () => {
    assert.match(fallbackSource, /causalContext/);
    assert.match(fallbackSource, /fallbackCausalConditions/);
    assert.match(fallbackSource, /authoritative transcript status/);
    assert.match(fallbackSource, /next\.lastInject = true/);
    assert.match(analysisSource, /beginning of observation, not the birth of the world/);
    assert.match(source, /allowValidationRepair: false/);
    assert.match(schedulerSource, /causalContext/);
});

test('SillyTavern interception and detached planner compatibility remain intact', () => {
    assert.equal(manifest.loading_order, 65);
    assert.equal(manifest.generate_interceptor, 'livingWorldGuideGenerateInterceptor');
    assert.match(source, /globalThis\.livingWorldGuideGenerateInterceptor\s*=\s*livingWorldGuideGenerateInterceptor/);
    assert.match(source, /CHAT_COMPLETION_PROMPT_READY/);
    assert.match(source, /GENERATE_AFTER_COMBINE_PROMPTS/);
    assert.match(source, /ensureGuidanceInChat/);
    assert.match(source, /ensureGuidanceInText/);
    assert.match(source, /X-Tale-Fairy-Job-Id/);
    assert.match(pluginSource, /router\.post\('\/planner-jobs\/generate'/);
    assert.match(pluginSource, /\[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14\]\.includes\(value\.contract_version\)/);
});

test('planner token budgets, retries, and nonblocking behavior remain compatible', () => {
    // One resolver derives every planner size from the context window and depth.
    assert.match(source, /const budgets = resolvePlannerBudgets\(s\);\n\s+const snapshot = \{ state: state\.campaignPreparation/);
    assert.match(source, /plannerInputLimit\(rebuild \? budgets\.rebuildInput : budgets\.input\)/);
    assert.match(source, /continuityTokens: budgets\.memory/);
    assert.match(source, /plannerBudgets\(s, \{ bootstrapScan, fullContextPass \}\)/);
    assert.match(source, /resolvePlannerBudgets\(getSettings\(\), \{ providerContext \}\)\.input/);
    assert.match(source, /if \(previousContextVersion < 17\)/);
    assert.match(template, /data-setting="planning-depth"/);
    assert.match(template, /data-setting="planner-input"/);
    assert.match(template, /data-setting="memory-context"/);
    assert.match(template, /data-setting="planner-response"/);
    // Retired size controls cannot return through the panel or its handlers.
    for (const control of ['routine-budget', 'review-budget', 'recent-budget', 'summary-budget', 'budget', 'setup-output-target', 'review-output-target', 'future-card-target']) {
        assert.doesNotMatch(template, new RegExp(`data-setting="${control}"`));
        assert.doesNotMatch(source, new RegExp(`data-setting="${control}"`));
    }
    assert.ok(source.indexOf('lastSummaryAudit = plannerEvidenceAudit(plannerPrompt') > source.indexOf('const plannerPrompt = await buildTokenBudgetedAnalysisPrompt'));
    assert.match(source, /const INCREMENTAL_RESPONSE_TOKENS = 4096/);
    assert.match(source, /const REVIEW_RESPONSE_TOKENS = 6144/);
    assert.match(source, /bootstrapScan \? REBUILD_RESPONSE_TOKENS : REVIEW_RESPONSE_TOKENS/);
    const requestTier = source.slice(source.indexOf('async function requestAnalysis('), source.indexOf('export async function analyzeNow('));
    assert.match(requestTier, /reasoningMode: 'off'/, 'replacement disables optional thinking');
    assert.match(source, /cacheNamespace: 'analysis-world-v14'/);

    assert.match(source, /fullReview: fullContextPass && \[8, 9, 12, 14\]\.includes\(result\.contract_version\)/);
    assert.match(source, /fullReview: meta\.fullContextPass === true && \[8, 9, 12, 14\]\.includes\(result\.contract_version\)/);
    assert.match(source, /const REBUILD_RESPONSE_TOKENS = 8192/);
    assert.match(source, /PLANNER_MAX_AUTO_RETRIES = 0/);
    assert.match(source, /No Tale Fairy work is awaited and no verification failure can[\s\S]*reject the provider request/);
    assert.match(source, /Generation will continue without Tale Fairy blocking it/);
});

test('settings describe private simulation and causal injection without branch controls', () => {
    assert.match(template, /Current world preparation/i);
    assert.match(template, /Private future Chapters/i);
    assert.match(template, /causal context|underlying conditions/i);
    assert.match(template, /prepares story context and possible developments at the current scale/i);
    assert.doesNotMatch(template, /competing GM policy|not history or mandatory|adapts its causal units/i);
    assert.doesNotMatch(template, /one primary NPC\/world response and two redirect-safe alternatives/i);
    assert.doesNotMatch(template, /one compatible external branch/i);
    assert.match(template, /data-setting="pacing"/);
});

test('Continuity remains optional one-way evidence rather than an authority dependency', () => {
    assert.match(template, /First guide, Full rebuild and future planning read CM's complete Story so far when available/i);
    const binding = source.slice(source.indexOf('function bindContinuityBridge'), source.indexOf('// The generation interceptor runs'));
    assert.match(binding, /bridge\.subscribe\(snapshot/);
    assert.match(binding, /reconcileStateWithContinuity/);
    assert.doesNotMatch(binding, /bridge\.(?:publish|mutate|retrieve|write|update)\s*\(/);
    assert.match(source, /Evidence availability for next planning pass/);
    assert.match(source, /const continuityStatus = campaign \? campaignRecall\.map/);
});
