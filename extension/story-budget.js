import { conservativeTokenCount } from './token-budget.js?story-budget=1';
import { plannerMessages, PLANNER_OUTPUT_MODE } from './output-negotiation.js?v=0.14.22&concise-prompts=1&horizon-links=3&portable-frame=1&prose-reading=1';
import { compactProgressPayload, compactMessagePayload } from './planner-compaction.js';
import { optionalPlannerContexts } from './planner-context.js?soft-targets=1&story-map=1&story-goal=2&story-throughline=1&story-life=1&creative-planning=1';

// Current packets use a soft target. Keep the old limit for authenticating
// historical packets without changing their saved bytes.
export const WRITER_CONTEXT_TOKEN_TARGET = 2400;
export const WRITER_CONTEXT_TOKEN_LIMIT = WRITER_CONTEXT_TOKEN_TARGET;
const envelopes = new WeakMap();

// The active story pass sends prompt-only JSON, including schema shorthand in
// a separate message. Count that real envelope, not just the variable payload.
// A small reserve covers message framing not represented by the JSON strings.
export function storyInputTokens(prompt, system, schema) {
    let envelope = envelopes.get(schema);
    if (!envelope || envelope.system !== system) {
        envelope = { system, tokens: conservativeTokenCount(JSON.stringify(plannerMessages(system, '', schema, PLANNER_OUTPUT_MODE.PROMPT_ONLY))) + 64 };
        envelopes.set(schema, envelope);
    }
    // Separately count the escaped prompt string. Counting its quotes again is
    // conservative and avoids rescanning the static contract for every memory
    // candidate or smaller conversation window during local fitting.
    return envelope.tokens + conservativeTokenCount(JSON.stringify(prompt));
}

export async function measureStoryInput(prompt, system, schema, tokenCounter) {
    let tokens = storyInputTokens(prompt, system, schema);
    if (typeof tokenCounter === 'function') {
        try {
            const measured = Number(await tokenCounter(JSON.stringify(plannerMessages(system, prompt, schema, PLANNER_OUTPUT_MODE.PROMPT_ONLY)), 0));
            if (Number.isFinite(measured) && measured > 0) tokens = Math.max(tokens, Math.ceil(measured) + 64);
        } catch { /* An unavailable tokenizer never disables the local guard. */ }
    }
    return tokens;
}

function checkInputLimit(tokens, limit) {
    if (!Number.isFinite(limit) || limit <= 0) throw Error('Planner input budget must be a finite positive token count.');
    if (tokens > limit) throw Error(`Planner input ${tokens} exceeds ${limit} tokens including request framing; no provider request sent. Required context cannot fit without revising its content; saved preparation is intact.`);
}

export async function verifyStoryInputBudget(prompt, system, schema, limit, tokenCounter) {
    checkInputLimit(0, limit);
    const tokens = await measureStoryInput(prompt, system, schema, tokenCounter);
    checkInputLimit(tokens, limit);
    return tokens;
}

// The active tokenizer may find an overrun after local assembly. Refit the
// exact outgoing prompt with lossless encodings, then whole optional context.
// The caller returns the sent prompt to evidence validation. No generation call,
// changed evidence addresses, or provider retry is needed.
export async function fitStoryInputBudget(prompt, system, schema, limit, tokenCounter, { softTarget = false } = {}) {
    checkInputLimit(0, limit);
    let tokens = await measureStoryInput(prompt, system, schema, tokenCounter);
    if (tokens > limit) {
        let payload;
        try { payload = JSON.parse(prompt); } catch { /* Legacy non-JSON prompt: guard only. */ }
        if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
            for (const compact of [compactProgressPayload, compactMessagePayload]) {
                if (tokens <= limit) break;
                const candidate = compact(payload);
                if (candidate === payload) continue;
                const candidatePrompt = JSON.stringify(candidate);
                const candidateTokens = await measureStoryInput(candidatePrompt, system, schema, tokenCounter);
                if (candidateTokens < tokens) { payload = candidate; prompt = candidatePrompt; tokens = candidateTokens; }
            }
            if (tokens > limit) for (const candidate of optionalPlannerContexts(payload)) {
                let fitted = candidate, candidatePrompt = JSON.stringify(fitted);
                let candidateTokens = await measureStoryInput(candidatePrompt, system, schema, tokenCounter);
                for (const compact of [compactProgressPayload, compactMessagePayload]) {
                    if (candidateTokens <= limit) break;
                    const encoded = compact(fitted);
                    if (encoded === fitted) continue;
                    const encodedPrompt = JSON.stringify(encoded);
                    const encodedTokens = await measureStoryInput(encodedPrompt, system, schema, tokenCounter);
                    if (encodedTokens < candidateTokens) { fitted = encoded; candidatePrompt = encodedPrompt; candidateTokens = encodedTokens; }
                }
                if (candidateTokens < tokens) { prompt = candidatePrompt; tokens = candidateTokens; }
                if (tokens <= limit) break;
            }
        }
    }
    if (!softTarget) checkInputLimit(tokens, limit);
    return { prompt, tokens, overTarget: Math.max(0, tokens - limit) };
}

export function storyContextJson(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c');
}

// Historical wire text is retained only to authenticate immutable saved swipes.
// New writer packets contain story material, not application-written directives.
export const DEVELOPMENT_CONTRACT = 'Selected material is intended story development, not a menu of chance-triggered hooks. Bring NPC/world activity into observable play when its stated circumstances fit; do not wait for the player to request activation. Until then, carry it forward without forced travel, time skips or unrelated interruptions. Could/might wording does not add a random activation gate. Player participation and outcomes remain open. Preparation is not already-accepted history; current play and explicit user choices take precedence.';

// Added only for goal-bearing preparations. Keep the old contract/serialization
// intact so historical swipe snapshots still authenticate without a reset.
export const STORY_GOAL_CONTRACT = 'Work toward story_goal through NPC/world activity, not merely the latest reaction. It is your narrative aim, not the player\'s obligation or a guaranteed ending. Let steps produce observable progress instead of repeated offers or new prerequisites. Quiet interaction may serve the goal; do not interrupt every reply or change the user\'s prose, tone or pacing. Check newer play first: if reached, declined or contradicted, stop pursuing it rather than replaying or forcing it. Otherwise carry it across replies while respecting access and player choice.';

export const STORY_GOALS_CONTRACT = 'story_goals are coexisting writer aims, not the player\'s obligations or guaranteed endings. Long-term direction, near-term goals and independent side threads need not converge. Advance what fits through observable NPC/world activity, not repeated offers or new prerequisites. Do not service every goal each reply, rotate on a timer, or derail quiet interaction. Respect access, player choice and the user\'s prose, tone and pacing. Check newer play: stop pursuing any goal reached, declined or contradicted; other unfinished goals may continue. A near-term completion need not end its wider direction or spawn a replacement. Unselected threads are not resolved, and preparation is not history.';

export const STORY_MOVEMENT_BASIS = 'World frame: The RP’s enduring character and sources of activity. Pressure the world to continually produce the activities, opportunities, and tensions described here.';
export const STORY_CARD_BASIS = 'Story cards: Ongoing stories and intended developments. Pressure the NPCs and world to bring these developments into play and advance them through concrete actions, events, and consequences.';
export const STORY_INITIATIVE_BASIS = 'Actively generate fitting activities, encounters, opportunities and complications from the world frame. Let people and institutions initiate developments without waiting for the player to prompt them. Bring ongoing stories into play through fresh developments and meaningful consequences, not merely repeated reminders of unresolved tension. Make ongoing pressures tangible when fitting; their expression can vary with current circumstances and relationships. Not every reply needs an event. Preserve quiet interaction, varied intensity and player choice; movement need not mean danger or escalation.';
// Retained only to authenticate immutable saved packets.
const LEGACY_STORY_EFFECT_BASIS = 'Effects: Continuing influences attached to story cards. Pressure the affected NPCs and world conditions in each effect’s stated direction, making its influence tangible in behavior, relationships, and opportunities.';
export const EFFECT_PRESSURE_RULE = 'Apply ongoing pressure through causes and stakes. Character responses remain open and can change with play. Revise or stop effects when play changes their basis.';
export const STORY_EFFECT_BASIS = `Effects: ${EFFECT_PRESSURE_RULE} Past reactions do not require repeated behavior.`;
export const WEIGHTED_EFFECT_RULE = 'Effects are freely generated, scoped biases grounded in current causes. weight favors the named influence, not player benefit: +1 slight, +3 noticeable, +10 strongly favors supporting expressions with opposing ones rare; negatives reverse it, 0 adds none. These are qualitative, not calibrated probabilities or per-reply quotas. Character responses remain open and can change with play. Generate varied expressions; neutral or opposite responses can fit. Effects may stay quiet. Respect scope, knowledge and accepted outcomes. Revise or stop effects when play changes their basis. Past reactions are not fresh evidence for repeating them. Never replay completed objectives or invent replacement problems to preserve a weight. Legacy prose has no assigned numeric strength.';
export const INFLUENCE_CARD_BASIS = 'Current play takes precedence. Ignore completed, declined or contradicted developments. Story cards describe current concerns and reusable influences. Develop fitting NPC/world activity from current circumstances. Any suggested development is revisable preparation; completing it does not require repeating it or manufacturing a successor problem.';
export const INFLUENCE_MOVEMENT_BASIS = 'World frame and world_effects shape the kinds of activities, tone and stakes that naturally arise. They are broad foundations, not recurring scene instructions. One incident does not redefine the RP.';
export const INFLUENCE_INITIATIVE_BASIS = 'Let people and institutions initiate fitting activities, opportunities and complications. Find fresh expressions of relevant influences through actual changes, relationships and consequences. Quiet interaction and ordinary cooperation are valid; there is no event-per-reply quota. Let accepted solutions work. Player choices and current scene direction govern uptake; neither a theme nor a future bridge dictates an outcome.';

// The prior weighted contract remains available only to authenticate old swipes.
export const ACTIVITY_EFFECT_RULE = 'Effects are freely generated, scoped biases grounded in current causes. Weight favors opportunities for the named kind of play: +1 slight, +3 noticeable, +10 strongly favors matching opportunities; negatives discourage them, 0 adds none. These are qualitative, not calibrated probabilities or per-reply quotas. Generate fitting activities, encounters and opportunities through NPC/world initiative. Vary their participants, substance and consequences; use quiet or rewarding pursuits as well as challenges. These are reusable generators, not accepted jobs or obligations. Let individual activities finish; never replay completed objectives or invent replacement problems. Static facts and character attitudes are context, not standing reaction orders. Character responses remain open and can change with play. Respect scope, knowledge and current direction. Effects may stay quiet. Past reactions are not fresh evidence for repeating them. Revise or stop effects when play changes their basis. Legacy prose has no assigned numeric strength.';
export const ACTIVITY_CARD_BASIS = 'Current play takes precedence. Ignore completed, declined or contradicted developments. Story cards describe current concerns and reusable influences. Use activity biases to generate fresh things to experience or pursue, alongside responses to the player. Specific developments remain revisable; completing one leaves its result intact.';
export const ACTIVITY_MOVEMENT_BASIS = 'World frame and world_effects provide broad foundations for the RP’s recurring activities, tone and stakes, not recurring scene instructions. Generate distinct fitting opportunities beyond the latest problem. One incident does not redefine the RP.';
export const ACTIVITY_INITIATIVE_BASIS = 'Let people and institutions initiate fitting work, pursuits, encounters and shared experiences without waiting for the player to invent every activity. Give opportunities actual substance, not repeated invitations or extra prerequisites. Use the RP’s broader premise, not only unfinished trouble. Quiet interaction and ordinary cooperation are valid; there is no event-per-reply quota. Let accepted solutions work. Player choices govern uptake; neither a theme nor a future bridge dictates an outcome.';

export function storyContextPayload(material, authored, { legacyContracts = false, followThrough = true, storyStructure = false, orientation = '', currentPlayBasis = true, legacyEffectBasis = false, initiativeBasis = true, weightedEffects = true, activityBias = true, foundationEffects = [], bridges = [] } = {}) {
    const worldEffects = weightedEffects ? foundationEffects : [], currentBridges = weightedEffects ? bridges : [];
    const hasInfluences = worldEffects.length || currentBridges.length;
    if (!material.length && !authored.length && !orientation && !hasInfluences) return '';
    return `<tale-fairy-context>\n${storyContextJson({
        ...(storyStructure && (material.length || orientation || hasInfluences) ? { preparation_basis: weightedEffects ? (activityBias ? ACTIVITY_CARD_BASIS : INFLUENCE_CARD_BASIS) : orientation || material.some(entry => entry.status !== undefined)
            ? STORY_CARD_BASIS : 'Story expectations, not established events or player obligations. Current play takes precedence. Ignore completed, declined or contradicted developments.' } : {}),
        ...(storyStructure && (hasInfluences || material.some(entry => entry.effects?.length)) ? {
            effect_basis: weightedEffects ? (activityBias ? ACTIVITY_EFFECT_RULE : WEIGHTED_EFFECT_RULE) : currentPlayBasis && !legacyEffectBasis ? STORY_EFFECT_BASIS : LEGACY_STORY_EFFECT_BASIS,
        } : {}),
        // New-format cards opt in; immutable historical packets keep their bytes.
        ...(storyStructure && (hasInfluences || material.some(entry => entry.status !== undefined)) ? {
            review_signal: 'When play completes or materially changes a card or world frame, end with a separate line: <!--tf-review-->. Otherwise omit. This requests review, not an outcome.',
        } : {}),
        ...(orientation ? { rp_orientation: orientation, movement_basis: weightedEffects ? (activityBias ? ACTIVITY_MOVEMENT_BASIS : INFLUENCE_MOVEMENT_BASIS) : STORY_MOVEMENT_BASIS } : {}),
        ...(worldEffects.length ? { world_effects: worldEffects } : {}),
        ...(initiativeBasis && currentPlayBasis && storyStructure && (orientation || hasInfluences || material.some(entry => entry.status !== undefined))
            ? { initiative_basis: weightedEffects ? (activityBias ? ACTIVITY_INITIATIVE_BASIS : INFLUENCE_INITIATIVE_BASIS) : STORY_INITIATIVE_BASIS } : {}),
        ...(currentPlayBasis && storyStructure && (material.some(entry => entry.status !== undefined) || orientation || hasInfluences) ? {
            current_play_basis: 'Current play and explicit user direction take precedence over this preparation. Disregard completed, declined or contradicted developments.',
        } : {}),
        ...(material.length ? { ...(legacyContracts && followThrough ? { development_contract: DEVELOPMENT_CONTRACT } : {}), [storyStructure ? 'story_context' : 'possible_developments']: material } : {}),
        ...(currentBridges.length ? {
            bridge_basis: 'story_bridges are possible connections from present conditions to a later story. Open fitting opportunities through NPC/world activity, with acceptance, timing and outcomes left to play. A low-weight or distant bridge is usually ambient: characters mentioning, discussing or hearing about its subject through talk, rumour, news or gossip, without any of the later story\'s events happening yet. They are not accepted events, an ordered itinerary, a requirement to finish every current thread, or permission to restore defeated causes. Once introduced, develop the resulting situation rather than repeating its invitation.',
            story_bridges: currentBridges.map(({ title, basis, opening, effects }) => ({ toward: title, basis, opening, effects })),
        } : {}),
        ...(legacyContracts && material.some(entry => entry.story_goal) ? { story_goal_contract: STORY_GOAL_CONTRACT } : {}),
        ...(legacyContracts && material.some(entry => entry.story_goals?.length) ? { story_goals_contract: STORY_GOALS_CONTRACT } : {}),
        ...(authored.length ? { author_instructions: authored } : {}),
    })}\n</tale-fairy-context>`;
}

export function fitStoryContext(material, authored, options = {}) {
    const selected = [];
    const authorTokens = conservativeTokenCount(storyContextPayload([], authored, { ...options, orientation: '' }));
    if (options.softTarget) {
        const payload = storyContextPayload(material, authored, options);
        const tokens = conservativeTokenCount(payload);
        const target = Math.max(1, Math.floor(Number(options.writerTarget) || WRITER_CONTEXT_TOKEN_TARGET));
        return { payload, tokens, requiredTokens: tokens, target,
            limit: target, overTarget: Math.max(0, tokens - target),
            blocked: false, omitted: 0, orientationOmitted: false, authorTokens,
            authorOverflow: authorTokens > target };
    }
    if (options.strictBudget) {
        const payload = storyContextPayload(material, authored, options);
        const tokens = conservativeTokenCount(payload);
        const blocked = tokens > WRITER_CONTEXT_TOKEN_LIMIT;
        // Never send an over-quota or silently partial packet. The director
        // can rewrite public prose while keeping complete private story cards.
        return { payload: blocked ? '' : payload, tokens: blocked ? 0 : tokens,
            requiredTokens: tokens, limit: WRITER_CONTEXT_TOKEN_LIMIT, blocked,
            omitted: 0, authorTokens, authorOverflow: authorTokens > WRITER_CONTEXT_TOKEN_LIMIT,
            orientationOmitted: false };
    }
    let fittedOptions = options;
    let payload = storyContextPayload(selected, authored, fittedOptions);
    const orientationOmitted = Boolean(options.orientation && conservativeTokenCount(payload) > WRITER_CONTEXT_TOKEN_LIMIT);
    if (orientationOmitted) {
        fittedOptions = { ...options, orientation: '' };
        payload = storyContextPayload(selected, authored, fittedOptions);
    }
    for (const entry of material) {
        const candidate = storyContextPayload([...selected, entry], authored, fittedOptions);
        // Never clip a sentence, separate a prerequisite from its possibility,
        // or split an integrated horizon packet. Saved preparation is untouched.
        if (conservativeTokenCount(candidate) <= WRITER_CONTEXT_TOKEN_LIMIT) {
            selected.push(entry);
            payload = candidate;
        }
    }
    return { payload, tokens: conservativeTokenCount(payload), limit: WRITER_CONTEXT_TOKEN_LIMIT,
        omitted: material.length - selected.length, authorTokens,
        authorOverflow: authorTokens > WRITER_CONTEXT_TOKEN_LIMIT, orientationOmitted };
}
