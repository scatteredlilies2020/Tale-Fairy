import { sha256 } from './sha256.js?v=0.20.24';
import { createStorageMigrationClient, storageMigrationLabel, storageMaintenanceDetails } from './storage-migration.js?v=0.20.24&chat-maintenance=1&world-frame-activities=1';
import { upgradeChatMetadata } from './chat-maintenance.js?v=0.20.24&effect-migration=1&effect-retention=1&planner-input=1&episode-fields=1&token-budget=1&rp-plot=1&progress=1&response=2&history-budget=1&partial-updates=1&partial-evidence=1&creative=1&follow-through=1&compaction=1&working-plan=1&guidance-preview=1&draft-budget=1&recovery=1&review-checkpoint=1&commit-revision=1&rp-opportunities=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&rp-activities=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&request-policy=2&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-director=1&story-structure=1&full-rebuild=1&empty-fields=1&open-scope=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&planner-timeout=1&player-cards=1&no-phase=1&present-future=1&creative-planning=1&fresh-summary=1&world-frame=1&frame-stability=1&rp-world-frame=1&portable-frame=1&genre-frame=1&arc-focus=1&server-jobs=1&saga-hierarchy=1&chapter-labels=1&future-chapters=1&chapter-scope=2&future-cards=1&story-persistence=1&future-controls=1&causal-futures=1&context-guard=1&writer-target=2&writer-fit=1&continuous-guidance=2&compact-cache=1&gemini4=1&nonblocking-injection=1&bounded-retries=1&passive-browsing=1&resource-policy=1&pending-recovery=1&future-notes=1&fork-sdk=1&causal-effects=1&world-initiative=1&model-discovery=2&future-decision-blank=1&weighted-influences=2&future-bridges=1&context-chunks=1&shared-plans=1&bulk-storage=1&chat-maintenance=1&world-frame-activities=1';
import { PROBLEM_LOG_KEY, problemHistory, appendProblem, clearProblems, attemptProblem, attemptProblemDismissed, problemMessage } from './problem-log.js?v=0.20.16';
import { normalizePlannerContext, plannerContextLimit, plannerInputCapacity, plannerOutputCapacity, plannerModeInputTokens } from './planner-capacity.js?context-guard=1&concise-prompts=1&portable-frame=1&horizon-links=3&planner-depth=1';
import { renderFutureCards } from './future-cards.js?future-cards=1&future-controls=1&causal-futures=1&problem-log=1';
import { campaignAuthorInstructions, campaignPayloadBudget, campaignUsable, campaignMaterialUsable, campaignWriterUsable, emptyCampaign, validCampaignState, eventPointWire, EVENT_POINTS_FORMAT } from './campaign-planner.js?v=0.14.36&token-budget=1&rp-plot=1&follow-through=1&working-plan=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&continuous-guidance=2&resource-policy=1&causal-effects=1&world-initiative=1&weighted-influences=2&future-bridges=1&world-frame-activities=1';
import { directorInput as ownedInput, directorPass as ownedPass, nextPlanRevision, DIRECTOR_SCHEMA as OWNED_SCHEMA, DIRECTOR_SYSTEM as OWNED_SYSTEM, PLANNER_OUTPUT_LIMIT, plannerInputLimit } from './story-director.js?effect-migration=1&effect-retention=1&story-workshop=1&story-horizons=1&story-progression=1&rp-activities=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&request-policy=2&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-director=1&story-structure=1&full-rebuild=1&empty-fields=1&open-scope=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&no-phase=1&present-future=1&creative-planning=1&fresh-summary=1&world-frame=1&frame-stability=1&rp-world-frame=1&portable-frame=1&genre-frame=1&arc-focus=1&saga-hierarchy=1&chapter-labels=1&future-chapters=1&chapter-scope=2&story-persistence=1&future-controls=1&causal-futures=1&writer-target=2&writer-fit=1&continuous-guidance=2&resource-policy=1&causal-effects=1&world-initiative=1&future-decision-blank=1&weighted-influences=2&future-bridges=1&world-frame-activities=1&prose-reading=1&same-chat-retention=1&bridge-echo=1';
import { fitStoryInputBudget, measureStoryInput } from './story-budget.js?follow-through=1&compaction=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-throughline=1&story-life=1&concise-prompts=1&horizon-links=3&story-structure=1&ensemble-pressure=1&story-cards=1&player-cards=1&creative-planning=1&portable-frame=1&future-controls=1&writer-target=2&writer-fit=1&continuous-guidance=2&resource-policy=1&causal-effects=1&world-initiative=1&weighted-influences=2&future-bridges=1&context-chunks=1&prose-reading=1&same-chat-retention=1';
import { readCampaignContinuity } from './campaign-continuity.js?resource-policy=1&availability=1';
import { chunkPlannerContext } from './planner-chunks.js?follow-through=1&compaction=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-throughline=1&story-life=1&concise-prompts=1&horizon-links=3&story-structure=1&ensemble-pressure=1&story-cards=1&player-cards=1&creative-planning=1&portable-frame=1&future-controls=1&writer-target=2&writer-fit=1&continuous-guidance=2&resource-policy=1&causal-effects=1&world-initiative=1&weighted-influences=2&future-bridges=1&context-chunks=1&context-guard=1&prose-reading=1&planner-depth=1&older-play-reading=1';
import { createContinuityAvailabilityMonitor } from './continuity-availability.js';
// Keep the public registration URL stable so external adapters share this registry.
import { readEvidenceProviders, evidenceRevisionKey } from './evidence-providers.js?story-lifecycle=1&resource-policy=1&availability=1';
import { campaignEvidenceMessages, campaignReviewWindow } from './campaign-evidence.js?fresh-summary=1';
import { campaignReviewedCount, campaignCheckpoint, campaignReconsideration, verifiedClosedSubjects } from './campaign-review.js?rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&resource-policy=1&causal-effects=1&world-initiative=1&world-frame-activities=1';
import { CampaignSession, CAMPAIGN_ATTEMPT_KEY } from './campaign-session.js?v=0.14.36&token-budget=1&rp-plot=1&progress=1&follow-through=1&working-plan=1&recovery=1&review-checkpoint=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&request-policy=2&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-director=1&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&planner-timeout=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&server-jobs=1&chapter-labels=1&future-chapters=1&future-controls=1&writer-target=2&writer-fit=1&resource-policy=1&pending-recovery=1&fork-sdk=1&causal-effects=1&world-initiative=1&context-chunks=1&world-frame-activities=1&retry-wait=1';
import { campaignAttemptSummary, normalizePlannerRetryWait, PLANNER_RETRY_WAIT_MINUTES, plannerBrowserWaitMs, plannerRetryWaitMs, serverPlannerProgress } from './planner-progress.js?v=1&recovery=1&review-checkpoint=1&story-workshop=1&request-policy=2&story-director=1&planner-timeout=1&server-jobs=1&bounded-retries=1&pending-recovery=1&retry-wait=1';
import { finalizeNotebookCompactions, writeNotebookArchive } from './notebook-compaction.js?v=0.14.22';
import { eventSource, event_types, extension_prompt_roles, extension_prompt_types, generateRaw, Generate, setExtensionPrompt, getRequestHeaders, getCharacterCardFields, saveSettingsDebounced } from '/script.js';
import { getContext } from '/scripts/st-context.js';
import { extension_settings } from '/scripts/extensions.js';
import { ConnectionManagerRequestService } from '/scripts/extensions/shared.js';
import { SECRET_KEYS, secret_state, writeSecret } from '/scripts/secrets.js';
import { oai_settings, openai_setting_names, openai_settings, promptManager } from '/scripts/openai.js';
import { abstractIncrementalVisibleBranches, AnalysisValidationError, alignRetainedStateToTranscript, applyAnalysis, ANALYSIS_OUTPUT_CONTRACT, ANALYSIS_SCHEMA, buildAnalysisPrompt, buildStoryEvidence, storyEvidenceQuery, extractJson, INCREMENTAL_ANALYSIS_OUTPUT_CONTRACT, INCREMENTAL_ANALYSIS_SCHEMA, INCREMENTAL_SYSTEM, normalizeAnalysisActorUpdates, normalizeAnalysisDiagnostics, SYSTEM, transcriptHeadAlignmentErrors, validateAnalysisResult } from './analysis.js?v=0.14.22&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&resource-policy=1&causal-effects=1&world-initiative=1&shared-plans=1&world-frame-activities=1';
import { applyPlannerAuthorLayer, buildPromptPayload, clearState, defaultPlannerState as defaultState, fingerprintMessages, generationRetrySource, guidanceSnapshot, isAnalysisSourceCurrent, isDirectionCurrent, isGuidanceUsable, isReplacementVerificationCurrent, isStateAligned, loadPlannerState as loadState, reconcileContinuityThreads, returnedReplyMatchesVerification, saveState, STATE_KEY, STATE_VERSION } from './state.js?v=0.14.23&token-budget=1&rp-plot=1&follow-through=1&working-plan=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&continuous-guidance=2&resource-policy=1&causal-effects=1&world-initiative=1&world-frame-activities=1';
import { isStoryGeneration, refreshGameMasterContract } from './game-master.js?v=0.14.22';
import { selectSituationalOpenings } from './situations.js?v=0.13.9';
import { DEFAULT_REFRESH_INTERVAL, markAssistantTurn, normalizePlannerSchedule, plannerPassDecision, plannerRefreshDecision, withRefreshReason } from './planner-scheduler.js?v=0.14.22';
import { resolveInjectionPlacement } from './injection-placement.js?v=0.13.9';
import { DEFAULT_INJECTION_ROLE, normalizeInjectionRole } from './injection-role.js?v=0.13.9';
import { clearPromptManagerInjection, configurePromptManagerInjection } from './prompt-manager-injection.js?v=0.13.9';
import { blankSavedPromptMemory, isUnsavedPromptExport } from './preset-leak-guard.js';
import { chatHasCurrentGuidance, ensureGuidanceInChat, ensureGuidanceInText, extractTaleFairyContext, requestContainsMarker, textHasCurrentGuidance } from './request-injection.js?v=0.14.22';
import { discoverDirectModels } from './models.js?model-discovery=2&format-detection=1';
import { buildReasoningRequest, isMandatoryReasoningError, isReasoningControlError, normalizeReasoningMode, plannerModelRejectsTemperature, plannerOutputTokenBudget, reasoningFallbackPayload, resolveReasoningMode } from './reasoning-policy.js?v=0.14.35&gemini4=1';
import { readContinuityBridge, waitForContinuityBridge } from './continuity.js?v=0.14.22';
import { isPlannerTimeoutError, plannerRetryDelay, shouldRetryPlannerError } from './retry-policy.js?v=0.13.9';
import { collectSummarySources } from './summary-context.js?v=0.14.22';
import { estimateTokenCount } from './token-budget.js?v=0.13.9';
import { fitPromptToBudget, plannerEvidenceAudit } from './prompt-budget.js?v=0.14.22';
import { normalizePlanningDepth, plannerBudgets, resolvePlannerBudgets } from './planner-budgets.js?v=0.20.24&concise-prompts=1&portable-frame=1&planner-depth=1';
import { relevantActors } from './evidence-selection.js?v=0.13.9';
import { completionText } from './completion-response.js?v=0.14.22';
import { DEFAULT_RESEARCH_SETTINGS, formatResearch, normalizeResearch, parseResearchPlan, readResearch, RESEARCH_KEY, RESEARCH_RESPONSE_TOKENS, RESEARCH_SCHEMA,
    KEYED_RESEARCH_ENGINES, KEYLESS_RESEARCH_ENGINES, RESEARCH_PLANNER_TIMEOUT_MS, RESEARCH_REASONING_MODES, researchAvailability, researchContext, researchIsFresh, researchModelSelection,
    researchReasoningMode, researchSummary, researchSystem } from './research.js?v=0.20.24&canon-research=4';
import { sampleDirectorSignals } from './director-sampling.js?v=0.13.9';
import { customOutputPayload, detachedPlannerFailure, isUnsupportedStructuredOutputError, negotiateOutputModes, plannerMessages, plannerOutputModes, plannerBudgetEnvelope, plannerPrompt, PLANNER_OUTPUT_MODE, stripStructuredOutputControls } from './output-negotiation.js?v=0.14.22&concise-prompts=1&horizon-links=3&portable-frame=1&prose-reading=1';
import { clearPlannerRecoveryRepair, clearPlannerFailed, clearPlannerPending, markPlannerFailed, markPlannerPending, plannerFailedForSnapshot, plannerWasInterrupted, waitForPlannerHandoff } from './planner-lifecycle.js?v=0.13.10';
import { exceedsAppendAllowance, mergePlannerIntents, normalizePlannerIntent } from './planner-coalescer.js?v=0.13.9';
import { hasUsableCausalContext } from './causal-context.js?v=0.14.22';
import { formatHiddenMotives } from './scratchpad-format.js?v=0.13.9';
import { renderStoryCards } from './story-cards.js?story-cards=1&player-cards=1&no-phase=1&present-future=1&ensemble-pressure=1&concise-arcs=1&story-structure=1&world-frame=1&saga-hierarchy=1&chapter-labels=1&continuous-guidance=2&resource-policy=1&weighted-influences=2&future-bridges=1&world-frame-activities=1';
import { WORLD_PLANNER_SYSTEM, WORLD_PLANNER_SCHEMA } from './world-planner.js?v=0.14.22';
import { buildWorldPlannerPrompt } from './analysis.js?v=0.14.22&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&resource-policy=1&causal-effects=1&world-initiative=1&shared-plans=1&world-frame-activities=1';
import { defaultPreparedWorld, preparedWorldUsable, unchangedSourcePrefix, stampPreparedWorld } from './prepared-world.js?v=0.14.22';
import { alignmentPromptFromMeta, transcriptHeadFromPrompt } from './detached-meta.js?v=0.13.9';
import { canRetainSuccessfulPlan, createSafetyFallbackState } from './fallback-direction.js?v=0.14.22&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&resource-policy=1&causal-effects=1&world-initiative=1&world-frame-activities=1';
import { classifyAssistantReply } from './response-usability.js?v=0.13.9';
import { buildPlotAnchor, cachedGenerationContext, compactGenerationContextCache, compactGenerationPacket, hasNewerPlannerState, generationContextEntries, generationPreviewDescription, GENERATION_CONTEXT_KEY, hasPlannerConditions, legacyPlotInputKey, migrateCampaignBudgetKeys, PLOT_ANCHOR_VERSION, plotCardInputs, plotInputKey, plotVariableInputs, plotWorldNames, rememberGenerationContext, REPLACEMENT_PENDING_KEY, replacementPendingForMessages } from './generation-context.js?v=0.14.34&token-budget=1&rp-plot=1&follow-through=1&working-plan=1&rp-understanding=1&soft-targets=1&story-map=1&story-goal=2&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&story-lifecycle=1&story-life=1&future-entry=1&persistent-entry=1&autonomous-life=1&concise-prompts=1&relaxed-conditions=1&rp-departures=1&horizon-links=3&story-structure=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&player-cards=1&present-future=1&creative-planning=1&world-frame=1&portable-frame=1&chapter-labels=1&future-controls=1&writer-target=2&writer-fit=1&continuous-guidance=2&compact-cache=1&resource-policy=1&causal-effects=1&world-initiative=1&weighted-influences=2&future-bridges=1&shared-plans=1&world-frame-activities=1';
import { getWorldInfoSettings, loadWorldInfo, selected_world_info, world_info, worldInfoCache } from '/scripts/world-info.js';
import { ActivatedStoryContext, readHostStoryEvidence } from './rp-context.js?story-lifecycle=1&resource-policy=1';
import { campaignJobMeta, campaignJobMatches, recoverCampaignJob } from './campaign-jobs.js?server-jobs=1&future-chapters=1&writer-fit=1';
import { FUTURE_KEY, FUTURE_ATTEMPT_KEY, FUTURE_RECEIPTS_KEY, PLANNING_EPOCH_KEY,
    futureInterval, futureCapacity, futureOptions, futureReceipts, futureForDirector, validFuture, usableFuture } from './future-planner.js?v=0.20.0&future-chapters=1&chapter-labels=1&portable-frame=1&world-frame=1&creative-planning=1&present-future=1&player-cards=1&story-cards=1&ensemble-pressure=1&concise-arcs=1&story-structure=1&relaxed-conditions=1&concise-prompts=1&autonomous-life=1&future-entry=1&story-life=1&story-lifecycle=1&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&persistent-entry=1&chapter-scope=2&future-cards=1&future-controls=1&causal-futures=1&context-guard=1&writer-target=2&writer-fit=1&resource-policy=1&future-notes=1&fork-sdk=1&causal-effects=1&world-initiative=1&weighted-influences=2&future-bridges=1&world-frame-activities=1&same-chat-retention=1';
import { createFutureHost, serializeActivePlanner } from './future-host.js?v=0.20.0&future-chapters=1&chapter-labels=1&server-jobs=1&portable-frame=1&world-frame=1&creative-planning=1&present-future=1&player-cards=1&story-cards=1&ensemble-pressure=1&concise-arcs=1&story-structure=1&story-director=1&relaxed-conditions=1&concise-prompts=1&autonomous-life=1&future-entry=1&story-life=1&story-lifecycle=1&story-horizons=1&story-progression=1&story-workshop=1&story-bridge=1&story-outlook=1&story-throughline=1&persistent-entry=1&chapter-scope=2&future-cards=1&future-controls=1&causal-futures=1&context-guard=1&writer-target=2&writer-fit=1&resource-policy=1&pending-recovery=1&future-notes=1&causal-effects=1&world-initiative=1&context-chunks=1&world-frame-activities=1&planner-depth=1&same-chat-retention=1&manual-future=1&retry-wait=1';

const activatedStoryContext = new ActivatedStoryContext();

const EXTENSION_ID = 'living-world-guide';
const RUNTIME_VERSION = '0.20.24';
const PLANNER_SERVER_BASE = '/api/plugins/tale-fairy';
const PLANNER_BACKEND_PATHS = new Set([
    '/api/backends/chat-completions/generate',
    '/api/backends/text-completions/generate',
    '/api/backends/kobold/generate',
    '/api/backends/koboldhorde/generate',
]);
const PROMPT_KEY = `${EXTENSION_ID}_context`;
const DIRECT_CUSTOM_CHOICE = '__direct_custom__';
const DIRECT_OPENROUTER_CHOICE = '__direct_openrouter__';
const INJECTION_POSITIONS = new Set(['before-main', 'after-main', 'before-character-definitions', 'after-character-definitions', 'before-example-messages', 'after-example-messages', 'before-an', 'after-an', 'before-chat-history', 'after-chat-history', 'before-jailbreak', 'after-jailbreak', 'at-depth']);
const DEFAULT_SETTINGS = { enabled: true, automaticPlanning: true, earlyReviews: false, planningDepth: 'balanced', plannerContextTokens: 0, plannerInputTokens: 0, memoryContextTokens: 0, plannerResponseTokens: 0, plannerRetryWaitMinutes: PLANNER_RETRY_WAIT_MINUTES.default, writerContextTokens: 2400, futureEnabled: true, futureInterval: 40, futureCanon: true, futureBackground: false, futureCapacity: 6, mode: 'balanced', analysisProfileId: '', analysisSource: 'active', analysisProvider: 'custom', analysisModel: '', analysisUrl: '', analysisSecretId: '', analysisReasoningMode: 'low', analysisTemperature: 1, directSettingsMigrated: false, directCustomModel: '', directCustomUrl: '', directCustomSecretId: '', directOpenRouterModel: '', directOpenRouterUrl: '', directOpenRouterSecretId: '', injectionPosition: 'at-depth', injectionDepth: 1, injectionRole: DEFAULT_INJECTION_ROLE, includeWorldInfo: false, showDirectorNotes: false, continuityIntegration: true, fullReviewInterval: DEFAULT_REFRESH_INTERVAL, contextSettingsVersion: 17, ...DEFAULT_RESEARCH_SETTINGS };
// Replaced by the derived planner sizes in planner-budgets.js, with each
// former default. Older migrations still read these values.
const RETIRED_SIZE_SETTINGS = Object.freeze({ maxPromptTokens: 10000, setupOutputTokens: 1400, reviewOutputTokens: 900, futureCardTokens: 150, recentContextTokens: 6000, messageTokenLimit: 700, summaryContextTokens: 1000, continuityContextTokens: 3500, routineInputTokens: 6000, reviewInputTokens: 14000 });
let settings = null;
let analysisPromise = null;
let campaignSession = null;
let futureHost = null;
// Includes preflight, the asynchronous Web Lock grant, and lock release—not
// just the provider/session promise, which settles before the lock is released.
let campaignHostWork = null;
let analysisAbortController = null;
let analysisRequestFingerprint = '';
let analysisRequestInputKey = '';
let analysisRunId = 0;
let analysisRetryTimer = null;
let analysisRetryAttempt = 0;
let analysisPhaseTimer = null;
let generationRevision = 0;
let analysisStopSequence = 0;
let activeAnalysisIntent = null;
let activeAnalysisMessageCount = 0;
let queuedAnalysisIntent = null;
let transcriptRefreshTimer = null;
let lastAnalysisError = '';
let pendingRequestVerification = null;
let generationGuideSelection = null;
let boardRenderPending = false;
let storyGenerationInProgress = false;
let activeGenerationType = '';
// Page-local only: synced request history is not proof of a new request.
let injectionStatus = 'No request verified on this page';
let uiMountPromise = null;
let uiMountObserver = null;
let uiMountTimeout = null;
let lastSummaryAudit = { count: 0, includedTokens: 0, originalTokens: 0, labels: [] };
let continuityUnsubscribe = null;
let continuityBoundBridge = null;
let continuityReplacementRevision = 0;
const legacyUpgradeAttempts = new Set();
const directModelCache = new Map();
const directModelDiscovery = new Map();
const plannerOutputModeCache = new Map();
const detachedPlannerJobIds = new Map();
const plannerNativeFetch = globalThis.fetch?.taleFairyNativeFetch || globalThis.fetch.bind(globalThis);
let detachedPlannerEnabled = false;
let detachedCampaignEnabled = false;
let detachedFutureEnabled = false;
let detachedPlannerRecovering = false;
let detachedCampaignRecovery = null;
let replyRepairTimer = null;
let replyRepairInFlight = false;
// Canon research runs at most once per page. It precedes a full planning pass
// and is shared by that pass and the next ones until it is due again.
let researchPromise = null;
let researchAbort = null;
let researchError = '';
let researchEngineStatus = null;
let researchStage = '';
let researchStartedAt = 0;
let researchTicker = null;
// A manual Stop pauses automatic research for this page until the user runs it
// again, so a slow lookup is not retried on the very next planning pass.
let researchAutoPaused = false;
const researchModelList = new Map();
// Routine output targets 1200–1800 tokens; leave room for corrections and
// JSON structure. Full reviews/rebuilds have separate, bounded allowances.
const INCREMENTAL_RESPONSE_TOKENS = 4096;
const REBUILD_RESPONSE_TOKENS = 8192;
const REVIEW_RESPONSE_TOKENS = 6144;
const PLANNER_MAX_AUTO_RETRIES = 0;
const UI_MOUNT_TIMEOUT_MS = 30000;
const LEGACY_UPGRADE_MAX_ATTEMPTS = 1;
const INTERNAL_PLANNER_MARKER = 'You are Tale Fairy, the private authorial planning layer for SillyTavern roleplay.';
// Some OpenAI-compatible servers silently ignore native structured output.
// Keep a compact human-readable contract in the prompt, while the native
// request still carries the machine schema. Never duplicate the full schema in
// prompt tokens: that space belongs to lore, summaries, and conversation evidence.
const PLANNER_SYSTEM_PROMPT = `${SYSTEM}\n\n${ANALYSIS_OUTPUT_CONTRACT}`;
const INCREMENTAL_SYSTEM_PROMPT = `${INCREMENTAL_SYSTEM}\n\n${INCREMENTAL_ANALYSIS_OUTPUT_CONTRACT}`;
// Budget fitting uses the selected transport: native schema metadata or its
// shorter compatibility shape, plus the system prompt exactly once.

globalThis.taleFairyRuntime = Object.freeze({ version: RUNTIME_VERSION, loadedAt: Date.now() });
console.info(`[${EXTENSION_ID}] Tale Fairy runtime ${RUNTIME_VERSION} loaded`);

function randomVariationNonce() {
    if (globalThis.crypto?.getRandomValues) {
        const values = new Uint32Array(1);
        globalThis.crypto.getRandomValues(values);
        return values[0] & 0x7fffffff;
    }
    return Math.floor(Math.random() * 0x80000000);
}

function getSettings() {
    const stored = extension_settings[EXTENSION_ID];
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) extension_settings[EXTENSION_ID] = {};
    settings = extension_settings[EXTENSION_ID];
    const previousContextVersion = Math.max(0, Number(settings.contextSettingsVersion) || 0);
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        if (!Object.hasOwn(settings, key)) settings[key] = value;
    }
    if (previousContextVersion < 3) {
        if ([16, 24].includes(Number(settings.messageWindow))) settings.messageWindow = 12;
        settings.contextSettingsVersion = 3;
    }
    if (previousContextVersion > 0 && previousContextVersion < 4) {
        settings.contextSettingsVersion = 4;
    }
    if (previousContextVersion > 0 && previousContextVersion < 5) {
        if (settings.injectionPosition === 'at-depth' && Number(settings.injectionDepth) === 2) settings.injectionDepth = 0;
        settings.contextSettingsVersion = 5;
    }
    if (previousContextVersion > 0 && previousContextVersion < 6) {
        if (settings.injectionPosition === 'at-depth' && settings.injectionRole === 'system' && Number(settings.injectionDepth) === 0) {
            settings.injectionRole = 'user';
            settings.injectionDepth = 1;
        }
        settings.contextSettingsVersion = 6;
    }
    if (previousContextVersion < 7) {
        // Character-based settings cannot represent a provider token budget.
        // Move every existing install to the explicit 12k-token default.
        settings.messageTokenLimit = Number(settings.messageTokenLimit) || RETIRED_SIZE_SETTINGS.messageTokenLimit;
        settings.maxPromptTokens = Number(settings.maxPromptTokens) || RETIRED_SIZE_SETTINGS.maxPromptTokens;
        settings.continuityContextTokens = Number(settings.continuityContextTokens) || 3500;
        delete settings.messageCharLimit;
        delete settings.maxPromptChars;
        delete settings.continuityContextLimit;
        settings.contextSettingsVersion = 7;
    }
    if (previousContextVersion < 8) {
        // A message count gives wildly different context depending on turn
        // length. Replace it with a bounded raw-recency token allocation;
        // persistent summaries and relevance retrieval use the remaining
        // planner budget independently.
        settings.recentContextTokens = Number(settings.recentContextTokens) || RETIRED_SIZE_SETTINGS.recentContextTokens;
        delete settings.messageWindow;
        settings.contextSettingsVersion = 8;
    }
    if (previousContextVersion < 9) {
        // Continuity Memory is now one provider in a generic summary-evidence
        // layer. Preserve any larger old allocation while moving the setting
        // to its provider-neutral token budget.
        settings.summaryContextTokens = Math.max(
            RETIRED_SIZE_SETTINGS.summaryContextTokens,
            Number(settings.summaryContextTokens) || 0,
            Number(settings.continuityContextTokens) || 0,
        );
        delete settings.continuityContextTokens;
        settings.contextSettingsVersion = 9;
    }
    if (previousContextVersion > 0 && previousContextVersion < 10) {
        // Move untouched v9 defaults to the roomier long-form RP budget. Keep
        // deliberate custom allocations unchanged.
        if (Number(settings.recentContextTokens) === 4000) settings.recentContextTokens = 6000;
        if (Number(settings.maxPromptTokens) === 12000) settings.maxPromptTokens = 16000;
        settings.contextSettingsVersion = 10;
    }
    if (previousContextVersion > 0 && previousContextVersion < 11) {
        if (settings.injectionPosition === 'at-depth' && settings.injectionRole === 'user' && Number(settings.injectionDepth) === 2) {
            settings.injectionDepth = 1;
        }
        settings.contextSettingsVersion = 11;
    }
    if (previousContextVersion > 0 && previousContextVersion < 12) {
        if (Number(settings.routineInputTokens) === 10000) settings.routineInputTokens = RETIRED_SIZE_SETTINGS.routineInputTokens;
    }
    // Move the former default to the modestly larger soft input target once;
    // preserve smaller custom targets and any later choice to return to 8,000.
    if (previousContextVersion < 14 && Number(settings.maxPromptTokens) === 8000) settings.maxPromptTokens = 10000;
    // Older campaign controls forced a 3-4 reply cadence. Start the story map
    // at the wider default once, while preserving later deliberate choices.
    if (previousContextVersion < 15 && Number(settings.fullReviewInterval) <= 4) settings.fullReviewInterval = DEFAULT_REFRESH_INTERVAL;
    if (previousContextVersion > 0 && previousContextVersion < 16) {
        if (Number(settings.futureCapacity) === 10) settings.futureCapacity = DEFAULT_SETTINGS.futureCapacity;
        if (settings.analysisReasoningMode === 'auto') settings.analysisReasoningMode = DEFAULT_SETTINGS.analysisReasoningMode;
    }
    if (previousContextVersion < 17) {
        // Planner sizes are derived now. Former defaults become automatic (0)
        // and deliberate input or memory sizes move to the matching override.
        // Custom response and recent-chat targets have no equivalent.
        const legacyInput = Math.floor(Number(settings.maxPromptTokens));
        const legacyMemory = Math.floor(Number(settings.summaryContextTokens));
        // The v7 continuity default was folded into the memory budget for every
        // install by the v9 step, so 3,500 was never a deliberate choice either.
        const formerMemory = [RETIRED_SIZE_SETTINGS.summaryContextTokens, RETIRED_SIZE_SETTINGS.continuityContextTokens];
        if (legacyInput > 0 && legacyInput !== RETIRED_SIZE_SETTINGS.maxPromptTokens) settings.plannerInputTokens = legacyInput;
        if (legacyMemory > 0 && !formerMemory.includes(legacyMemory)) settings.memoryContextTokens = legacyMemory;
        // The former 32,768 default window is what Auto resolves to.
        if (Number(settings.plannerContextTokens) === 32768) settings.plannerContextTokens = 0;
        for (const key of Object.keys(RETIRED_SIZE_SETTINGS)) delete settings[key];
    }
    settings.plannerContextTokens = normalizePlannerContext(settings.plannerContextTokens);
    settings.contextSettingsVersion = DEFAULT_SETTINGS.contextSettingsVersion;
    settings.fullReviewInterval = Math.max(1, Math.floor(Number(settings.fullReviewInterval) || DEFAULT_REFRESH_INTERVAL));
    settings.futureEnabled ??= true;
    settings.futureCanon ??= true;
    settings.futureBackground ??= false;
    settings.futureCapacity = futureCapacity(settings.futureCapacity);
    settings.futureInterval = futureInterval(settings.futureInterval);
    if (!settings.directSettingsMigrated) {
        const legacySource = settings.analysisSource === 'openrouter' || settings.analysisProvider === 'openrouter' ? 'openrouter' : 'direct';
        const keys = directSettingKeys(legacySource);
        if (!settings[keys.model] && !settings[keys.url] && !settings[keys.secret]) {
            settings[keys.model] = settings.analysisModel;
            settings[keys.url] = settings.analysisUrl;
            settings[keys.secret] = settings.analysisSecretId;
        }
        settings.directSettingsMigrated = true;
    }
    if (!INJECTION_POSITIONS.has(settings.injectionPosition)) settings.injectionPosition = 'at-depth';
    settings.injectionDepth = Math.min(100, Math.max(0, Number(settings.injectionDepth) || 0));
    settings.injectionRole = normalizeInjectionRole(settings.injectionRole);
    settings.analysisReasoningMode = normalizeReasoningMode(settings.analysisReasoningMode);
    if (settings.analysisReasoningMode === 'default') settings.analysisReasoningMode = 'auto';
    settings.analysisTemperature = normalizePlannerTemperature(settings.analysisTemperature);
    settings.planningDepth = normalizePlanningDepth(settings.planningDepth);
    // Neither a provider nor a budget change: it never restarts work in flight.
    settings.plannerRetryWaitMinutes = normalizePlannerRetryWait(settings.plannerRetryWaitMinutes);
    for (const key of ['plannerInputTokens', 'memoryContextTokens', 'plannerResponseTokens']) {
        settings[key] = Math.max(0, Math.floor(Number(settings[key]) || 0));
    }
    settings.writerContextTokens = Math.max(1, Math.floor(Number(settings.writerContextTokens) || DEFAULT_SETTINGS.writerContextTokens));
    return settings;
}

function recordRuntimeStage(stage, detail = {}) {
    try {
        const s = getSettings();
        const entry = {
            version: RUNTIME_VERSION,
            stage: String(stage || ''),
            at: Date.now(),
            chatId: String(currentContext().getCurrentChatId?.() || ''),
            ...detail,
        };
        s.runtimeDiagnostic = entry;
        s.runtimeDiagnostics = [...(Array.isArray(s.runtimeDiagnostics) ? s.runtimeDiagnostics : []), entry].slice(-20);
        saveSettingsDebounced();
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Runtime diagnostic could not be recorded.`, error);
    }
}

function normalizePlannerTemperature(value) {
    const temperature = Number(value);
    if (!Number.isFinite(temperature)) return DEFAULT_SETTINGS.analysisTemperature;
    return Math.round(Math.min(2, Math.max(0, temperature)) * 100) / 100;
}

function plannerTemperature() {
    return normalizePlannerTemperature(getSettings().analysisTemperature);
}

function messagesFromChat(chat = []) { return chat.map(m => ({ mes: m?.mes || '', is_user: Boolean(m?.is_user), name: m?.name || '' })); }
function currentContext() { return getContext(); }

async function plannerServerApi(path, options = {}) {
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(options.signal.reason);
    if (options.signal?.aborted) forwardAbort();
    else options.signal?.addEventListener('abort', forwardAbort, { once: true });
    const timer = setTimeout(() => controller.abort(new DOMException('Planner server status request timed out after 15s.', 'TimeoutError')), 15000);
    try {
        controller.signal.throwIfAborted();
        const response = await waitForAbortable(plannerNativeFetch(`${PLANNER_SERVER_BASE}${path}`, {
            ...options,
            signal: controller.signal,
            headers: options.body
                ? (currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' })
                : options.headers,
            cache: 'no-store',
        }), controller.signal);
        const text = await waitForAbortable(response.text(), controller.signal);
        let payload;
        try { payload = text ? JSON.parse(text) : {}; }
        catch { payload = { error: text || response.statusText }; }
        if (!response.ok) throw new Error(payload.error || `${response.status} ${response.statusText}`);
        return payload;
    } finally {
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', forwardAbort);
    }
}

function rememberDetachedPlannerJob(runKey, id) {
    if (!runKey || !id) return;
    if (!detachedPlannerJobIds.has(runKey)) detachedPlannerJobIds.set(runKey, new Set());
    detachedPlannerJobIds.get(runKey).add(id);
}

function installDetachedPlannerTransport() {
    globalThis.fetch = async function taleFairyDetachedFetch(input, init = {}) {
        const rawUrl = typeof input === 'string' || input instanceof URL ? String(input) : input?.url;
        let pathname = '';
        try { pathname = new URL(rawUrl, globalThis.location?.origin || 'http://localhost').pathname; }
        catch { /* Leave unrelated or non-URL fetch inputs untouched. */ }
        if (!PLANNER_BACKEND_PATHS.has(pathname) || typeof init?.body !== 'string') {
            return plannerNativeFetch(input, init);
        }
        let request;
        try { request = JSON.parse(init.body); }
        catch { return plannerNativeFetch(input, init); }
        const meta = request?._taleFairyPlanner;
        if (!meta || typeof meta !== 'object') {
            let outboundInit = init;
            let guidanceBlock = '';
            try {
                const context = currentContext();
                const chatId = String(context.getCurrentChatId?.() || '');
                const generationType = request?.type ?? activeGenerationType;
                const plannerRequest = containsPlannerMarker(request);
                const roleplayRequest = !plannerRequest && isStoryGeneration(generationType) && (
                    Boolean(request?.type)
                    || Boolean(chatId && generationGuideSelection?.chatId === chatId)
                );
                const enabled = getSettings().enabled;
                // Explicit quiet/impersonation types override a still-active
                // story selection. Repair leaked context at the final boundary
                // too, but never alter or verify a marked planner request.
                if (!plannerRequest && (roleplayRequest || extractTaleFairyContext(request))) {
                    const payload = roleplayRequest && enabled ? currentGuidancePayload(generationType) : '';
                    if (Array.isArray(request.messages)) {
                        ensureGuidanceInChat(request.messages, payload, requestInjectionOptions());
                    } else if (typeof request.prompt === 'string') {
                        request.prompt = ensureGuidanceInText(request.prompt, payload);
                    }
                    // Serialize even when no fresh usable guidance was available:
                    // ensureGuidance* may have removed stale Tale Fairy context.
                    outboundInit = { ...init, body: JSON.stringify(request) };
                }
                guidanceBlock = roleplayRequest && enabled ? extractTaleFairyContext(JSON.parse(outboundInit.body)) : '';
                if (guidanceBlock) {
                    rememberVerifiedRequest(guidanceBlock, {
                        provider: request.chat_completion_source || currentContext().mainApi,
                        model: request.model,
                    });
                    recordRuntimeStage('provider-bound-proof-saved', { generationType: String(request?.type || '') });
                    renderInjectionActivity('Context verified in outgoing request');
                } else if (roleplayRequest && enabled && generationGuideSelection?.skipped) {
                    rememberSkippedRequest({
                        provider: request.chat_completion_source || currentContext().mainApi,
                        model: request.model,
                    });
                    recordRuntimeStage('provider-bound-skip-saved', { generationType: String(request?.type || '') });
                    renderInjectionActivity('No fresh usable causal context · no injection');
                }
            } catch (error) {
                recordRuntimeStage('provider-bound-proof-error', {
                    generationType: String(request?.type || ''),
                    error: String(error?.message || error).slice(0, 300),
                });
                reportNonBlockingInjectionFailure('Tale Fairy could not repair or record the final outbound payload', error);
            }

            // No Tale Fairy work is awaited and no verification failure can
            // reject the provider request.
            const response = plannerNativeFetch(input, outboundInit);
            recordRuntimeStage('network-dispatched', { generationType: String(request?.type || '') });
            try {
                if (guidanceBlock && getSettings().enabled) renderInjectionActivity('Context included · request sent; reply not yet confirmed');
            } catch (error) {
                console.warn(`[${EXTENSION_ID}] Passive injection verification failed without affecting generation.`, error);
            }
            return response;
        }
        if (!detachedPlannerEnabled) return plannerNativeFetch(input, init);
        delete request._taleFairyPlanner;
        const response = await plannerNativeFetch(`${PLANNER_SERVER_BASE}/planner-jobs/generate`, {
            method: 'POST',
            headers: init.headers || currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' },
            body: JSON.stringify({ request, meta, backendPath: pathname, requestTimeoutMs: plannerRetryWaitMs(getSettings()) }),
            signal: init.signal,
            cache: 'no-store',
        });
        rememberDetachedPlannerJob(meta.runKey, response.headers.get('X-Tale-Fairy-Job-Id'));
        if (meta.campaign && response.ok) {
            let { job } = await response.json();
            rememberDetachedPlannerJob(meta.runKey, job.id);
            while (['queued', 'processing', 'retry_wait'].includes(job.status)) {
                if (meta.campaign.kind !== 'future') showCampaignPhase(serverPlannerProgress(job));
                await waitForAbortable(new Promise(resolve => setTimeout(resolve, 2000)), init.signal);
                ({ job } = await plannerServerApi(`/planner-jobs/${encodeURIComponent(job.id)}`, { signal: init.signal }));
            }
            if (job.status !== 'complete') throw Error(job.error || 'Server planning did not complete.');
            const attempt = readCampaignSnapshot().attempt;
            if (attempt?.runKey === job.runKey && attempt.status !== 'stopped') {
                await saveCampaignAttempt({ ...attempt, serverAttempts: job.attempts });
            }
            return new Response(JSON.stringify({ choices: [{ message: { content: job.text }, finish_reason: 'stop' }] }), {
                status: 200, headers: { 'Content-Type': 'application/json', 'X-Tale-Fairy-Job-Id': job.id },
            });
        }
        // SillyTavern turns non-2xx response bodies into a generic
        // "Got response status ..." exception after showing its own toast.
        // Preserve the provider's actual reason here so output negotiation can
        // recognize unsupported response formats and retry without them.
        if (!response.ok) throw await detachedPlannerFailure(response);
        return response;
    };
    Object.defineProperty(globalThis.fetch, 'taleFairyNativeFetch', { value: plannerNativeFetch });
}

let storageMigrationState = null;
let storageMaintenanceAvailable = false;
let storageMaintenancePending = false;
const checkAllChatStorage = createStorageMigrationClient({
    api: plannerServerApi,
    onChange: state => { storageMigrationState = state; renderStorageMigration(); },
});

function renderStorageMigration() {
    const root = document.querySelector(`#${EXTENSION_ID}-settings`);
    const status = root?.querySelector('[data-role="storage-migration"]');
    if (status) status.textContent = storageMigrationLabel(storageMigrationState);
    const details = root?.querySelector('[data-role="storage-details"]');
    if (details) details.textContent = storageMaintenanceDetails(storageMigrationState)
        + (storageMaintenanceAvailable ? '' : ' Restart ST with the updated plugin to enable expanded maintenance.');
    const button = root?.querySelector('[data-action="check-storage"]');
    if (button) button.disabled = storageMaintenancePending || storageMigrationState?.status === 'running' || !storageMaintenanceAvailable;
}

async function runChatMaintenance() {
    await detachedPlannerReady;
    if (!storageMaintenanceAvailable || storageMaintenancePending) return;
    if (analysisPromise || campaignHostWork || campaignSession?.pending || futureHost?.pending) {
        storageMigrationState = { status: 'unavailable', error: 'Wait for active planning to finish before running maintenance.' };
        renderStorageMigration();
        return;
    }
    storageMaintenancePending = true;
    renderStorageMigration();
    try {
        const context = currentContext();
        const chatId = String(context.getCurrentChatId?.() || '');
        if (chatId) await context.saveMetadata?.();
        const snapshot = JSON.stringify(context.chatMetadata);
        const result = await checkAllChatStorage({ retry: true, maintenance: true });
        const active = currentContext();
        // Mirror only a verified, unchanged active chat. Do not save a stale
        // browser snapshot over a concurrent edit or a different chat.
        if (result?.maintenance === 1 && !result.issueCount && !result.remaining && chatId
            && String(active.getCurrentChatId?.() || '') === chatId && JSON.stringify(active.chatMetadata) === snapshot) {
            let metadata = upgradeChatMetadata(active.chatMetadata);
            const cache = compactGenerationContextCache(metadata?.[GENERATION_CONTEXT_KEY]);
            if (cache !== metadata?.[GENERATION_CONTEXT_KEY]) metadata = { ...metadata, [GENERATION_CONTEXT_KEY]: cache };
            if (metadata !== active.chatMetadata) active.updateChatMetadata(metadata);
            updatePrompt(loadState(metadata));
            renderBoard();
        }
    } catch (error) {
        storageMigrationState = { status: 'unavailable', error: `Maintenance stopped: ${error.message}` };
    } finally {
        storageMaintenancePending = false;
        renderStorageMigration();
    }
}

async function initializeDetachedPlanner() {
    try {
        const health = await plannerServerApi('/health');
        detachedPlannerEnabled = health?.detachedPlanner === true;
        detachedCampaignEnabled = health?.campaignJobs === 1;
        detachedFutureEnabled = health?.futureJobs === 1;
        storageMaintenanceAvailable = health?.storageMaintenance === 1;
        if (health?.storageMigration === 1) void checkAllChatStorage();
        else {
            storageMigrationState = { status: 'unavailable', error: 'Update the server plugin and restart ST for bulk conversion; open-chat conversion remains available.' };
            renderStorageMigration();
        }
        if (!detachedCampaignEnabled) console.warn(`[${EXTENSION_ID}] Pending campaign recovery requires the updated server plugin; restart SillyTavern after updating Tale Fairy.`);
    } catch (error) {
        detachedPlannerEnabled = false;
        storageMigrationState = { status: 'unavailable', error: 'Server plugin could not be reached; no bulk conversion was started.' };
        renderStorageMigration();
        console.warn(`[${EXTENSION_ID}] Browser-independent planner is unavailable; restart SillyTavern after updating Tale Fairy.`, error);
    }
    return detachedPlannerEnabled;
}

installDetachedPlannerTransport();
const detachedPlannerReady = initializeDetachedPlanner();

function analysisBudgetEnvelope(incremental) {
    return plannerBudgetEnvelope(WORLD_PLANNER_SYSTEM, WORLD_PLANNER_SCHEMA, PLANNER_OUTPUT_MODE.PROMPT_ONLY);
}

async function buildTokenBudgetedAnalysisPrompt(messages, state, note, bootstrap, options) {
    const tokenBudget = Math.max(options.incremental ? 6000 : 9000, Math.min(30000,
        Number(options.maxPromptTokens) || resolvePlannerBudgets(getSettings()).input));
    const context = currentContext();
    const historyCache = new Map(); // One transcript-bound cache per fit, never across turns.
    return fitPromptToBudget({
        tokenBudget,
        fixedEnvelope: analysisBudgetEnvelope(options.incremental),
        tokenCounter: typeof context?.getTokenCountAsync === 'function' ? context.getTokenCountAsync.bind(context) : null,
        buildPrompt: effectivePromptTokens => buildWorldPlannerPrompt(messages, state, note, bootstrap, { ...options, maxPromptTokens: tokenBudget, effectivePromptTokens, historyCache }),
    });
}

function analysisConnectionChoice(s = getSettings()) {
    if (s.analysisSource === 'profile') return String(s.analysisProfileId || '');
    if (s.analysisSource === 'openrouter') return DIRECT_OPENROUTER_CHOICE;
    if (s.analysisSource === 'direct') return DIRECT_CUSTOM_CHOICE;
    return '';
}

function directSettingKeys(source) {
    return source === 'openrouter'
        ? { model: 'directOpenRouterModel', url: 'directOpenRouterUrl', secret: 'directOpenRouterSecretId' }
        : { model: 'directCustomModel', url: 'directCustomUrl', secret: 'directCustomSecretId' };
}

function rememberDirectSettings(s, source = s.analysisSource) {
    if (source !== 'direct' && source !== 'openrouter') return;
    const keys = directSettingKeys(source);
    s[keys.model] = s.analysisModel;
    s[keys.url] = s.analysisUrl;
    s[keys.secret] = s.analysisSecretId;
}

function restoreDirectSettings(s, source) {
    const keys = directSettingKeys(source);
    s.analysisModel = String(s[keys.model] || '');
    s.analysisUrl = String(s[keys.url] || (source === 'openrouter' ? 'https://openrouter.ai/api/v1' : ''));
    s.analysisSecretId = String(s[keys.secret] || '');
}

function applyAnalysisConnectionChoice(value, s = getSettings()) {
    const choice = String(value || '');
    rememberDirectSettings(s);
    if (choice === DIRECT_CUSTOM_CHOICE || choice === DIRECT_OPENROUTER_CHOICE) {
        s.analysisSource = choice === DIRECT_OPENROUTER_CHOICE ? 'openrouter' : 'direct';
        s.analysisProvider = choice === DIRECT_OPENROUTER_CHOICE ? 'openrouter' : 'custom';
        s.analysisProfileId = '';
        restoreDirectSettings(s, s.analysisSource);
        return;
    }
    if (choice) {
        s.analysisSource = 'profile';
        s.analysisProfileId = choice;
        return;
    }
    s.analysisSource = 'active';
    s.analysisProfileId = '';
}

function refreshConnectionProfiles(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    const select = root?.querySelector('[data-setting="connection"]');
    if (!select) return;
    select.querySelectorAll('option[data-profile]').forEach(option => option.remove());
    const selected = analysisConnectionChoice();
    let selectedFound = !selected || selected === DIRECT_CUSTOM_CHOICE || selected === DIRECT_OPENROUTER_CHOICE;
    try {
        for (const profile of ConnectionManagerRequestService.getSupportedProfiles?.() || []) {
            const option = document.createElement('option');
            const hasModel = Boolean(String(profile?.model || '').trim());
            option.value = String(profile.id || '');
            option.textContent = `${profile.name || profile.id || 'Unnamed profile'}${hasModel ? ` — ${profile.model}` : ' — model not set'}`;
            option.disabled = !hasModel;
            option.dataset.profile = 'true';
            select.append(option);
            if (option.value === selected && hasModel) selectedFound = true;
        }
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Could not list connection profiles`, error);
    }
    if (!selectedFound && selected) {
        const unavailable = document.createElement('option');
        unavailable.value = selected;
        unavailable.textContent = 'Saved connection profile — unavailable or model not set';
        unavailable.disabled = true;
        unavailable.dataset.profile = 'true';
        select.append(unavailable);
    }
    select.value = selected;
}

function directModelCacheKey(s = getSettings()) {
    if (s.analysisSource !== 'direct' && s.analysisSource !== 'openrouter') return '';
    const fallbackUrl = s.analysisSource === 'openrouter' ? 'https://openrouter.ai/api/v1' : '';
    const url = String(s.analysisUrl || fallbackUrl).trim().replace(/\/+$/, '');
    return JSON.stringify([s.analysisSource, url, String(s.analysisSecretId || '')]);
}

function setModelListStatus(root, message) {
    const status = root?.querySelector('[data-role="model-list-status"]');
    if (status) status.textContent = message;
}

function renderDirectModelOptions(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    const select = root?.querySelector('[data-setting="model-list"]');
    const button = root?.querySelector('[data-action="fetch-models"]');
    if (!select) return;

    const s = getSettings();
    const direct = s.analysisSource === 'direct' || s.analysisSource === 'openrouter';
    const key = directModelCacheKey(s);
    const models = directModelCache.get(key) || [];
    const discovery = directModelDiscovery.get(key);
    const selected = String(s.analysisModel || '').trim();
    select.replaceChildren();

    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = models.length ? 'Choose a fetched model…' : 'Fetch models to populate this list';
    select.append(placeholder);

    for (const model of models) {
        const option = document.createElement('option');
        option.value = model.id;
        option.textContent = model.name && model.name !== model.id ? `${model.name} — ${model.id}` : model.id;
        select.append(option);
    }

    if (selected && !models.some(model => model.id === selected)) {
        const saved = document.createElement('option');
        saved.value = selected;
        saved.textContent = `${selected} (saved/manual)`;
        select.append(saved);
    }

    select.value = selected;
    if (select.value !== selected) select.value = '';
    select.disabled = !direct || Boolean(discovery?.pending) || models.length === 0;
    if (button) button.disabled = !direct || Boolean(discovery?.pending);
    setModelListStatus(root, discovery?.message || (models.length ? `${models.length} models available.` : 'No model list fetched yet.'));
}

async function fetchDirectModels(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    const s = { ...getSettings() }; // Freeze request identity across connection/key edits.
    const openRouter = s.analysisSource === 'openrouter';
    if (!openRouter && s.analysisSource !== 'direct') return;

    const url = String(s.analysisUrl || (openRouter ? 'https://openrouter.ai/api/v1' : '')).trim();
    const key = directModelCacheKey(s);
    if (directModelDiscovery.get(key)?.pending) return;
    const discovery = { pending: false, message: '' };
    directModelDiscovery.set(key, discovery);
    if (!url) {
        discovery.message = 'Enter an API URL before fetching models.';
        renderDirectModelOptions(root);
        return;
    }
    try {
        if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Unsupported protocol');
    } catch {
        discovery.message = 'Enter a valid HTTP(S) API URL before fetching models.';
        renderDirectModelOptions(root);
        return;
    }

    discovery.pending = true;
    discovery.message = 'Fetching models…';
    renderDirectModelOptions(root);
    try {
        const models = await discoverDirectModels({
            source: s.analysisSource, url, secretId: s.analysisSecretId,
            headers: currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' },
        });
        if (directModelDiscovery.get(key) !== discovery) return;
        directModelCache.set(key, models);
        discovery.message = `${models.length} models loaded.`;
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Could not fetch planner models`, error);
        discovery.message = `Could not fetch models: ${error?.message || error}`;
    } finally {
        discovery.pending = false;
        if (directModelCacheKey() === key) renderDirectModelOptions(root);
    }
}

function continuityContextState(context, allowStale = false) {
    const s = getSettings();
    if (!s.continuityIntegration) return { text: '', status: 'off' };
    const bridge = globalThis.continuityMemoryBridge;
    if ([1, 2].includes(Number(bridge?.version)) && typeof bridge.getContextSnapshot === 'function') {
        try {
            return readContinuityBridge(context, bridge, { allowStale });
        } catch (error) {
            console.warn(`[${EXTENSION_ID}] Continuity context bridge was unavailable`, error);
            return { text: '', status: 'unavailable' };
        }
    }
    const prompt = context.extensionPrompts?.continuity_memory_context?.value;
    return typeof prompt === 'string' && prompt
        ? { text: prompt, status: 'current' }
        : { text: '', status: 'unavailable' };
}

function optionalContinuityContext(context, allowStale = false) {
    return continuityContextState(context, allowStale);
}

async function optionalContinuityContextWhenReady(context, allowStale, signal) {
    const s = getSettings();
    const immediate = continuityContextState(context, allowStale);
    if (!s.continuityIntegration || immediate.text) return immediate;
    const ready = await waitForContinuityBridge(context, () => globalThis.continuityMemoryBridge, {
        allowStale,
        timeoutMs: 8000,
        intervalMs: 200,
        signal,
    });
    // Preserve compatibility with Continuity versions that expose only their
    // SillyTavern extension prompt rather than the bridge.
    const finalState = ready.text ? ready : continuityContextState(context, allowStale);
    return finalState;
}

function bootstrapContext(context, { broad = false } = {}) {
    const result = {};
    try {
        const fields = getCharacterCardFields?.() || context.getCharacterCardFields?.() || {};
        for (const key of ['description', 'personality', 'scenario', 'persona']) {
            if (fields[key]) result[key] = String(fields[key]);
        }
        // A card system field may contain real setting mechanics alongside RP
        // instructions. Pass it as untrusted reference material so the planner
        // can retain factual rules without adopting its behavioral directives.
        if (fields.system) result.cardSystemReference = String(fields.system);
    } catch { /* older hosts may not expose card fields */ }
    if (context.chatMetadata?.scenario) result.scenario = String(context.chatMetadata.scenario);
    if (broad && context.chatMetadata?.note_prompt) result.authorNote = String(context.chatMetadata.note_prompt);
    return result;
}

function guideSelectionOptions(state, context = currentContext()) {
    state = withLocalFutureBridges(state);
    const chatId = String(context.getCurrentChatId?.() || '');
    const chat = generationRetrySource(messagesFromChat(context.chat || []), activeGenerationType === 'swipe' || activeGenerationType === 'regenerate');
    const latestUserAction = [...chat].reverse().find(message => message.is_user)?.mes || '';
    const selectedSituations = selectSituationalOpenings(state.situationBoard, { scene: state.scene, sceneProfile: state.sceneProfile, latestUserAction });
    const selectedCausalContext = { ...(state.causalContext || {}), optionalSituations: selectedSituations.slice(0, 1).map(item => ({ premise: item.premise, entry: item.entry })) };
    if (generationGuideSelection?.chatId === chatId) {
        return {
            guidanceUsable: generationGuideSelection.usable,
            guideCandidates: generationGuideSelection.candidates,
            guideIndex: generationGuideSelection.index,
            regeneration: generationGuideSelection.regeneration,
            variationCue: generationGuideSelection.variationCue,
            directorSample: generationGuideSelection.directorSample,
            canonConstraints: generationGuideSelection.canonConstraints,
            sceneProfile: generationGuideSelection.sceneProfile,
            causalContext: generationGuideSelection.causalContext,
            plotAnchor: generationGuideSelection.plotAnchor,
            cachedPayload: generationGuideSelection.payload,
            preparedUsable: generationGuideSelection.preparedUsable,
            writerBudgetBlocked: generationGuideSelection.writerBudgetBlocked,
            horizonsOnly: generationGuideSelection.horizonsOnly,
            preparedWorld: generationGuideSelection.preparedWorld,
            campaignPreparation: generationGuideSelection.campaignPreparation,
            latestUserAction,
        };
    }
    const directionReady = plannerInputsMatch(state, chat, context) && isDirectionCurrent(state, chat, chatId);
    return {
        guidanceUsable: directionReady && isGuidanceUsable(state, chat, chatId),
        preparedUsable: preparedReady(state, chat, context, false, false, true),
        writerBudgetBlocked: state.plannerContract === 15 && campaignPayloadBudget(
            preparedReady(state, chat, context, false, false, true) ? state.campaignPreparation : null, campaignAuthorInstructions(state),
            { horizonsOnly: !preparedReady(state, chat, context, false, true, true) }).blocked === true,
        horizonsOnly: !preparedReady(state, chat, context, false, true, true),
        preparedWorld: state.preparedWorld,
        campaignPreparation: state.campaignPreparation,
        guideCandidates: null,
        guideIndex: 0,
        regeneration: false,
        variationCue: 0,
        directorSample: sampleDirectorSignals(state.mode, state.plannerSeed),
        latestUserAction,
        causalContext: selectedCausalContext,
        plotAnchor: buildPlotAnchor(chat, { state, stateCurrent: directionReady, bootstrap: bootstrapContext(context) }),
    };
}

function generationInputs(context, state) {
    let card = plotCardInputs(context, null);
    if (!card) {
        try { card = getCharacterCardFields?.() || context.getCharacterCardFields?.() || {}; } catch { card = {}; }
    }
    const { world_info: _allBookLinks, world_info_overflow_alert: _notificationOnly, ...worldSettings } = getWorldInfoSettings();
    const worlds = plotWorldNames(context, world_info, selected_world_info);
    const worldData = worlds.map(name => worldInfoCache.get(name));
    return {
        card,
        variables: plotVariableInputs([card, context.chatMetadata?.note_prompt, worldData], context.chatMetadata?.variables, extension_settings.variables?.global),
        group: context.groupId ? context.groups?.find(group => String(group.id) === String(context.groupId))?.members : null,
        scenario: context.chatMetadata?.scenario,
        authorNote: context.chatMetadata?.note_prompt,
        worldSettings,
        // Only books available to this chat matter. Fingerprint actual content,
        // not editor notifications or links belonging to other characters.
        worlds: worlds.map((name, index) => [name, worldInfoCache.has(name) ? plotInputKey(name, [], worldData[index]) : 'not-loaded']),
        mode: getSettings().mode,
        pacing: state.pacing.mode,
        // Pending author requests matter; planner diagnostics and note-resolution
        // timestamps do not invalidate a packet during regeneration.
        notes: state.userNotes.map(note => ({ text: note.text, kind: note.kind })),
        ...(state.plannerContract === 15 ? { campaignInstructions: campaignAuthorInstructions(state) } : {}),
    };
}

function replacementPlanningDeferred(context = currentContext()) {
    return replacementPendingForMessages(context.chatMetadata?.[REPLACEMENT_PENDING_KEY],
        messagesFromChat(context.chat || []), String(context.getCurrentChatId?.() || ''), fingerprintMessages);
}

function migrateCampaignReferences(context = currentContext()) {
    const previous = context.chatMetadata;
    const cache = compactGenerationContextCache(previous?.[GENERATION_CONTEXT_KEY]);
    const metadata = cache === previous?.[GENERATION_CONTEXT_KEY] ? previous : { ...previous, [GENERATION_CONTEXT_KEY]: cache };
    const state = loadState(metadata);
    const next = migrateCampaignBudgetKeys(metadata, {
        chatId: String(context.getCurrentChatId?.() || ''), messages: messagesFromChat(context.chat || []),
        inputs: generationInputs(context, state),
    });
    if (next === context.chatMetadata) return false;
    context.updateChatMetadata(next);
    scheduleVerificationPersistence(currentContext());
    return true;
}

async function warmPlotWorldInputs(context = currentContext()) {
    // The current planner reads host-exposed context, never whole books.
    if (campaignMode(context)) { migrateCampaignReferences(context); return; }
    const chatId = String(context.getCurrentChatId?.() || '');
    // Page reload clears ST's in-memory lore cache. Read the selected books
    // before deciding a saved packet is incompatible; this is not an AI call.
    await Promise.all(plotWorldNames(context, world_info, selected_world_info).map(async name => {
        if (worldInfoCache.has(name)) return;
        try { await loadWorldInfo(name); }
        catch (error) { console.warn(`[${EXTENSION_ID}] Could not load plot input book ${name}`, error); }
    }));
    if (chatId === String(currentContext().getCurrentChatId?.() || '')) migrateCampaignReferences(currentContext());
}

function retryPlannerSourceMatches(context, { fingerprint, messageCount, allowOneAssistantAppend } = {}) {
    const pending = context.chatMetadata?.[REPLACEMENT_PENDING_KEY];
    return Boolean(allowOneAssistantAppend && replacementPlanningDeferred(context)
        && pending.messageCount === messageCount
        && isAnalysisSourceCurrent(fingerprint, messageCount, messagesFromChat(context.chat || []), { allowOneAssistantAppend: true }));
}

function retryPlannerActive(context = currentContext()) {
    return Boolean(analysisPromise && !analysisAbortController?.signal.aborted
        && activeAnalysisIntent?.chatId === String(context.getCurrentChatId?.() || '')
        && retryPlannerSourceMatches(context, { fingerprint: analysisRequestFingerprint,
            messageCount: activeAnalysisMessageCount, allowOneAssistantAppend: activeAnalysisIntent?.allowOneAssistantAppend }));
}

function plannerInputsMatch(state, messages, context, metadata = context.chatMetadata) {
    const chatId = String(context.getCurrentChatId?.() || '');
    const inputs = generationInputs(context, state);
    if (state.analysisModel?.plotInputsKey) return state.analysisModel.plotInputsKey === plotInputKey(chatId, [], inputs);
    const inputKey = plotInputKey(chatId, messages, inputs);
    const sourceKey = plotInputKey(chatId, messages);
    const sourceFingerprint = fingerprintMessages(messages);
    return !generationContextEntries(metadata?.[GENERATION_CONTEXT_KEY]).some(item =>
        (item.sourceKey === sourceKey || item.sourceFingerprint === sourceFingerprint) && item.inputKey !== inputKey);
}

function campaignFingerprint(value) {
    return sha256(JSON.stringify(value));
}

function campaignMode(context = currentContext()) {
    return loadState(context.chatMetadata).plannerContract === 15;
}

// Read for each planner call: a changed retry wait reaches the next request of
// a long-lived session and never restarts work that is already in flight.
function plannerResponseWait() {
    return plannerBrowserWaitMs(plannerRetryWaitMs(getSettings()));
}

function getFutureHost() {
    return futureHost ||= createFutureHost({
        readBase: readCampaignSnapshot, metadata: () => currentContext().chatMetadata,
        settings: getSettings, fingerprint: campaignFingerprint,
        write: patch => { const c = currentContext(); c.updateChatMetadata({ ...c.chatMetadata, ...patch }); },
        persist: async () => { await currentContext().saveMetadata?.(); },
        sharedAttempt: chatId => { try { return JSON.parse(plannerStorage()?.getItem(`${FUTURE_ATTEMPT_KEY}:${chatId}`) || 'null'); } catch { return null; } },
        saveSharedAttempt: a => { try { plannerStorage()?.setItem(`${FUTURE_ATTEMPT_KEY}:${a.chatId}`, JSON.stringify(a)); } catch { /* metadata fallback */ } },
        buildCommon: snapshot => buildCampaignHostInput({ ...snapshot, futureCards: [], futurePlanning: true }),
        generateGate: task => analysisModelOptions().active ? serializeActivePlanner(task) : task(),
        timeoutMs: plannerResponseWait,
        prepareContext: preparePlannerContext,
        generate: (prompt, signal, meta, spec) => requestAnalysisOnce(prompt, signal, meta, { ...spec, parseResponse: campaignCompletion }),
        lock: (chatId, task) => withPlannerTabLock(`${chatId}:future`, task),
        jobs: async chatId => { await detachedPlannerReady; return detachedFutureEnabled ? detachedPlannerJobs(chatId) : null; },
        cancelJob: id => plannerServerApi(`/planner-jobs/${encodeURIComponent(id)}`, { method: 'DELETE', body: '{}' }),
        ackJob: acknowledgeDetachedPlannerJob, ackRun: acknowledgeDetachedPlannerRun,
        render: renderFutureBoard,
        status: message => {
            if (/unavailable|failed/iu.test(message)) recordPlannerProblem('Future outlook', message);
            const e = document.querySelector('[data-role="future-status"]'); if (e) e.textContent = message;
        },
    });
}

function renderFutureBoard() {
    const context = currentContext(), outlook = context.chatMetadata?.[FUTURE_KEY];
    renderPlannerProblems();
    const target = document.querySelector('[data-role="future-cards"]');
    if (target) {
        const snapshot = readCampaignSnapshot();
        const excluded = new Set(futureReceipts(context.chatMetadata, snapshot, campaignFingerprint).map(r => r.id));
        const visible = outlook && { ...outlook, parkedCanon: Array.isArray(outlook.parkedCanon)
            ? outlook.parkedCanon.filter(c => !excluded.has(c?.id)) : outlook.parkedCanon, cards: Array.isArray(outlook.cards)
            ? outlook.cards.filter(c => !excluded.has(c?.id)) : outlook.cards };
        renderFutureCards(target, visible, context.chatMetadata?.[FUTURE_ATTEMPT_KEY], {
            ...futureOptions(getSettings()),
            problemDismissed: attemptProblemDismissed(context.chatMetadata?.[PROBLEM_LOG_KEY], 'Future outlook', context.chatMetadata?.[FUTURE_ATTEMPT_KEY]),
            invalid: Boolean(outlook && !validFuture(outlook)),
            stale: Boolean(outlook?.revision && !usableFuture({ ...snapshot, state: outlook }, campaignFingerprint, true)),
        });
    }
    const running = Boolean(futureHost?.pending);
    const root = document.querySelector(`#${EXTENSION_ID}-settings`);
    root?.querySelector('[data-action="plan-future"]')?.toggleAttribute('disabled', running || !getSettings().enabled || !getSettings().futureEnabled);
    root?.querySelector('[data-action="reroll-future"]')?.toggleAttribute('disabled', running || !getSettings().enabled || !getSettings().futureEnabled);
    root?.querySelector('[data-action="stop"]')?.toggleAttribute('disabled', !running && !campaignHostWork && !analysisPromise);
    const status = root?.querySelector('[data-role="future-status"]');
    if (status) status.textContent = !getSettings().futureEnabled ? 'Disabled · saved outlook retained'
        : running ? 'Planning future Chapters…'
        : attemptProblemDismissed(context.chatMetadata?.[PROBLEM_LOG_KEY], 'Future outlook', context.chatMetadata?.[FUTURE_ATTEMPT_KEY])
        ? 'Previous problem dismissed · saved outlook retained' : context.chatMetadata?.[FUTURE_ATTEMPT_KEY]?.status || 'Not yet planned';
}

function scheduleFuturePlanning(options = {}) {
    if (getSettings().futureEnabled !== true) return Promise.resolve({ skipped: 'disabled' });
    return getFutureHost().run(options);
}

// A manual click that starts no request must say why; a silent return looks
// like a dead button. Automatic passes keep returning the bare result.
const FUTURE_SKIP_REASONS = {
    'disabled': 'Future planning is turned off.',
    'not-due': 'Nothing to plan from: open a chat that has messages.',
    'server-job-handled': 'An earlier future request on the server was settled first; its result is shown above. Click again to plan once more.',
    'source-changed': 'The chat or settings changed while planning started; nothing was requested. Click again.',
};

async function planFutureNow(mode = 'update') {
    const context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    const report = message => {
        const element = document.querySelector('[data-role="future-status"]');
        if (element && message) element.textContent = message;
    };
    if (!chatId) return report(FUTURE_SKIP_REASONS['not-due']);
    const sequence = analysisStopSequence;
    await warmPlotWorldInputs(context);
    if (sequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')) {
        return report(FUTURE_SKIP_REASONS['source-changed']);
    }
    const result = await scheduleFuturePlanning({ manual: true, mode });
    if (result?.skipped && FUTURE_SKIP_REASONS[result.skipped]) report(FUTURE_SKIP_REASONS[result.skipped]);
    return result;
}

async function disableFuturePlanning() {
    futureHost?.stop('Future planning disabled.');
    const context = currentContext(), chatId = String(context.getCurrentChatId?.() || '');
    const attempt = context.chatMetadata?.[FUTURE_ATTEMPT_KEY];
    if (attempt) {
        const stopped = { ...attempt, status: 'stopped' };
        context.updateChatMetadata({ ...context.chatMetadata, [FUTURE_ATTEMPT_KEY]: stopped });
        try { plannerStorage()?.setItem(`${FUTURE_ATTEMPT_KEY}:${chatId}`, JSON.stringify(stopped)); } catch { /* metadata fallback */ }
        await context.saveMetadata?.();
    }
    try {
        // Listing may finish after the user re-enables planning. Cancel only
        // the reservation stopped above, never a newly started future call.
        for (const job of (await detachedPlannerJobs(chatId)).filter(j => j.meta?.campaign?.kind === 'future'
            && attempt?.runKey && j.runKey === attempt.runKey)) {
            await plannerServerApi(`/planner-jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE', body: '{}' });
        }
    } catch { /* Disabled/epoch guards also prevent a late commit. */ }
    renderFutureBoard();
}

function readCampaignSnapshot() {
    const context = currentContext(), state = loadState(context.chatMetadata), s = getSettings();
    const chatId = String(context.getCurrentChatId?.() || '');
    const replacement = replacementPlanningDeferred(context);
    const rebuild = state.canonBootstrapPending || campaignHostWork?.chatId === chatId && campaignHostWork.rebuild === true;
    const messages = messagesFromChat(context.chat || []);
    const accepted = replacement ? messages.slice(0, context.chatMetadata[REPLACEMENT_PENDING_KEY].messageCount) : messages;
    const evidence = readEvidenceProviders(context, { continuityBridge: globalThis.continuityMemoryBridge,
        continuityEnabled: s.continuityIntegration !== false, replacement,
        enabled: context.chatMetadata?.taleFairyEvidence !== 'off' });
    const continuity = evidence.find(e => e.provider === 'continuity-memory') || { status: replacement ? 'replacement' : 'off' };
    const inputs = generationInputs(context, state);
    const reference = { ...bootstrapContext(context, { broad: true }), authorInstructions: campaignAuthorInstructions(state) };
    // Saved canon research is planner-only reference material beside the card.
    // Current and future planning read it; it never enters the writer packet.
    const canonResearch = formatResearch(readResearch(context.chatMetadata));
    if (canonResearch) reference.canonResearch = canonResearch;
    if (!replacement && context.chatMetadata?.taleFairyEvidence !== 'off') {
        const hostEvidence = readHostStoryEvidence(context, { ownPromptKey: PROMPT_KEY, activated: activatedStoryContext,
            exclude: [...Object.values(reference).filter(value => typeof value === 'string'), ...accepted.map(message => message.mes)] });
        if (hostEvidence) evidence.push(hostEvidence);
    }
    const referenceHash = plotInputKey(chatId, [], inputs);
    let attempt = context.chatMetadata?.[CAMPAIGN_ATTEMPT_KEY];
    try {
        let shared = JSON.parse(plannerStorage()?.getItem(`${CAMPAIGN_ATTEMPT_KEY}:${chatId}`) || 'null');
        // Metadata may already have upgraded this exact reservation before a
        // later budget change. Do not let its old shared copy undo that proof.
        if (attempt?.referenceHash === referenceHash && attempt?.runKey
            && shared?.chatId === chatId && shared.runKey === attempt.runKey && shared.key === attempt.key
            && shared.fingerprint === attempt.fingerprint && shared.messageCount === attempt.messageCount) {
            shared = { ...shared, referenceHash };
        }
        if (shared?.chatId === chatId && (!attempt || shared.at >= attempt.at)) attempt = shared;
    } catch { /* Metadata remains the reload fallback when shared storage is unavailable. */ }
    // A pre-upgrade cross-page reservation may outrank migrated chat metadata.
    // Preserve deduplication only with the same complete legacy-reference proof.
    if (attempt?.chatId === chatId && attempt.referenceHash === legacyPlotInputKey(chatId, [], inputs)) {
        attempt = { ...attempt, referenceHash };
    }
    // One resolved budget sizes this pass. A rebuild reads more of the story.
    const budgets = resolvePlannerBudgets(s);
    const snapshot = { state: state.campaignPreparation || emptyCampaign(), messages: accepted, chatId, replacement, rebuild,
        enabled: s.enabled, attempt,
        playerNames: [...new Set([context.name1, ...accepted.filter(m => m.is_user).map(m => m.name)]
            .filter(name => typeof name === 'string' && name.trim()))],
        referenceHash,
        requestSignature: campaignFingerprint({ epoch: context.chatMetadata?.[PLANNING_EPOCH_KEY] || '', recovery: 1, reviewCheckpoint: 1, contract: OWNED_SCHEMA, prompt: OWNED_SYSTEM, settings: Object.fromEntries(['analysisSource', 'analysisProvider', 'analysisProfileId',
            'analysisModel', 'analysisUrl', 'analysisSecretId', 'analysisReasoningMode', 'analysisTemperature', 'plannerContextTokens', 'continuityIntegration', 'futureEnabled', 'futureCanon']
            .map(key => [key, s[key]])) }),
        reference,
        continuity, evidence,
        continuityEnabled: s.continuityIntegration !== false && !replacement && context.chatMetadata?.taleFairyEvidence !== 'off',
        evidenceKey: evidenceRevisionKey(evidence),
        continuityTokens: budgets.memory,
        inputBudget: plannerInputLimit(rebuild ? budgets.rebuildInput : budgets.input),
        writerTarget: budgets.writer, setupOutputTarget: budgets.response.setup, reviewOutputTarget: budgets.response.review,
    };
    snapshot.futureCards = s.futureEnabled === true ? futureForDirector(context.chatMetadata?.[FUTURE_KEY], snapshot,
        campaignFingerprint, futureReceipts(context.chatMetadata, snapshot, campaignFingerprint, true), futureOptions(s)) : [];
    return snapshot;
}

function buildCampaignHostInput(snapshot) {
    if (snapshot.state.revision && !validCampaignState(snapshot.state)) throw Error('Saved campaign is invalid; inspect or rebuild it before planning.');
    const messages = snapshot.messages.map((m, index) => ({ index, role: m.is_user ? 'user' : 'assistant', name: m.name || '', content: m.mes || '' }));
    const proof = { ...snapshot, fingerprint: campaignFingerprint };
    const cardPlanning = OWNED_SCHEMA.name.startsWith('tale_fairy_story_director_');
    // A replacement may invalidate the latest review without invalidating an
    // earlier accepted plan. Recover only a fully verified source prefix, and
    // use it for review rather than directly restoring stale writer guidance.
    const checkpoint = snapshot.rebuild ? null : campaignCheckpoint(snapshot.state, proof);
    const reconsiderHorizon = checkpoint ? null : campaignReconsideration(cardPlanning
        ? { ...snapshot.state, archive: [] } : snapshot.state, proof);
    // Keep the live revision/archive for CAS and unique ids. A verified earlier
    // checkpoint preserves story identity without importing discarded replies.
    const planningState = { ...(checkpoint || emptyCampaign()), revision: snapshot.state.revision, archive: snapshot.state.archive };
    const previousUsable = Boolean(checkpoint);
    const fresh = cardPlanning && (snapshot.rebuild || !checkpoint && !reconsiderHorizon);
    const reviewedCount = cardPlanning ? checkpoint?.source.messageCount || 0
        : campaignReviewedCount(snapshot.state, { ...snapshot, fingerprint: campaignFingerprint });
    const verifiedPlanEvidence = Object.fromEntries(Object.entries(checkpoint?.planEvidence || {}).filter(([, entry]) =>
        campaignUsable({ source: entry.source }, { ...snapshot, fingerprint: campaignFingerprint })));
    const verifiedClosedIds = cardPlanning ? [] : verifiedClosedSubjects(snapshot.state, proof);
    let best;
    for (const count of [32, 24, 20, 16, 12, 8, 4, 2]) {
        const selected = campaignReviewWindow(messages, count, reviewedCount, { recentOnly: fresh });
        const input = ownedInput({ reference: snapshot.reference, state: planningState, playerNames: snapshot.playerNames, reviewedMessageCount: reviewedCount,
                messages: campaignEvidenceMessages(selected, { narrative: true }), previousUsable, verifiedPlanEvidence, verifiedClosedIds, resetPlan: snapshot.rebuild, reconsiderHorizon,
                continuity: snapshot.continuity, evidence: snapshot.evidence, continuityEnabled: snapshot.continuityEnabled,
                continuityTokens: snapshot.continuityTokens, requireSagaHierarchy: true, futurePlanning: snapshot.futurePlanning,
                futureCards: snapshot.futureCards, writerTarget: snapshot.writerTarget,
                outputTarget: fresh ? snapshot.setupOutputTarget : snapshot.reviewOutputTarget }, snapshot.inputBudget);
        if (!best || input.inputTokens < best.inputTokens) best = input;
        if (input.inputTokens <= input.inputLimit) return input;
    }
    // The target drives fitting, not failure. Only irreducible protected input
    // can remain above it; do not clip source or mark unseen choices reviewed.
    return best;
}

async function saveCampaignAttempt(attempt) {
    const context = currentContext();
    if (String(context.getCurrentChatId?.() || '') !== attempt.chatId) throw Error('Chat changed before campaign attempt could be recorded.');
    plannerStorage()?.setItem(`${CAMPAIGN_ATTEMPT_KEY}:${attempt.chatId}`, JSON.stringify(attempt));
    context.updateChatMetadata({ ...context.chatMetadata, [CAMPAIGN_ATTEMPT_KEY]: attempt });
    renderPlannerProblems();
    renderCampaignAttempt();
    // Reserve the attempt durably before spending the provider request.
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
}

function campaignCompletion(response) {
    // The browser provider envelope can carry a complete-looking JSON string
    // even when generation was truncated. Reject that draft; the bounded
    // recovery path may request a complete replacement. Never salvage fragments.
    const queue = [response], seen = new Set();
    for (let n = 0; queue.length && n < 16; n++) {
        const item = queue.shift();
        if (!item || typeof item !== 'object' || seen.has(item)) continue;
        seen.add(item);
        const reason = String(item.finish_reason || item.finishReason || item.stop_reason || '').toLowerCase();
        if (['length', 'max_tokens', 'max_output_tokens'].includes(reason)
            || item.status === 'incomplete' || item.incomplete_details) throw Object.assign(Error('Truncated campaign response.'), { code: 'TF_INVALID_PLANNER_RESPONSE' });
        for (const key of ['data', 'response', 'result', 'choices', 'candidates']) {
            if (Array.isArray(item[key])) queue.push(...item[key]); else if (item[key]) queue.push(item[key]);
        }
    }
    return { text: completionText(response), finishReason: 'stop' };
}

function researchReferenceKey(chatId = String(currentContext().getCurrentChatId?.() || '')) {
    const context = currentContext();
    const inputs = generationInputs(context, loadState(context.chatMetadata));
    // The roleplay's own references decide whether a saved lookup still
    // describes this setting. Notes, pacing and play do not; accepted play
    // never changes what the source material says.
    return plotInputKey(chatId, [], { card: inputs.card, scenario: inputs.scenario, authorNote: inputs.authorNote, worlds: inputs.worlds, group: inputs.group });
}

async function saveResearch(research) {
    const context = currentContext();
    if (String(context.getCurrentChatId?.() || '') !== research.chatId) throw new DOMException('The chat changed before Tale Fairy could save canon research.', 'AbortError');
    const { chatId, ...saved } = research;
    context.updateChatMetadata({ ...context.chatMetadata, [RESEARCH_KEY]: saved });
    await context.saveMetadata?.();
    renderResearch();
    return saved;
}

async function researchServerApi(path, body, signal) {
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(signal.reason);
    if (signal?.aborted) forwardAbort();
    else signal?.addEventListener('abort', forwardAbort, { once: true });
    const timer = setTimeout(() => controller.abort(new DOMException('Canon research request timed out after 90s.', 'TimeoutError')), 90000);
    try {
        controller.signal.throwIfAborted();
        const response = await plannerNativeFetch(`${PLANNER_SERVER_BASE}${path}`, {
            method: 'POST', body: JSON.stringify(body), signal: controller.signal, cache: 'no-store',
            headers: currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' },
        });
        const text = await response.text();
        let payload = null;
        try { payload = JSON.parse(text); } catch { /* reported below */ }
        if (!response.ok || !payload?.ok || !payload) {
            throw Error(payload?.error || (response.status === 404
                ? 'The Tale Fairy server plugin does not offer canon research. Update it and restart SillyTavern.'
                : `The canon research server failed (${response.status}).`));
        }
        return payload;
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', forwardAbort);
    }
}

// One research run: the planner names what to look up, the server plugin reads
// it. Every failure is reported and leaves planning untouched; an older saved
// lookup stays in use rather than being replaced by a partial result.
async function runCanonResearch({ force = false, onProgress = null } = {}) {
    if (researchPromise) return researchPromise;
    const context = currentContext(), s = getSettings();
    const chatId = String(context.getCurrentChatId?.() || '');
    if (!s.researchEnabled || !chatId) return { skipped: 'disabled' };
    const controller = new AbortController();
    researchAbort = controller;
    const savedBefore = readResearch(context.chatMetadata);
    const referenceKey = researchReferenceKey(chatId);
    let startedAt = 0, deadline = null;
    // The current stage and its elapsed time stay visible, so a slow model is
    // seen as such and can be stopped from the panel.
    const stage = label => {
        researchStage = label;
        startedAt ||= Date.now();
        researchStartedAt = startedAt;
        const paint = () => {
            const line = `${researchStage} · ${Math.max(0, Math.round((Date.now() - startedAt) / 1000))}s`;
            onProgress?.(line);
            const status = document.querySelector(`#${EXTENSION_ID}-settings [data-role="research-status"]`);
            if (status && researchPromise) status.textContent = line;
        };
        paint();
        clearInterval(researchTicker);
        researchTicker = setInterval(paint, 1000);
    };
    const promise = (async () => {
        try {
            if (!force && researchIsFresh(savedBefore, { referenceKey, staleDays: s.researchStaleDays, mode: s.researchMode })) return { skipped: 'fresh', research: savedBefore };
            researchError = '';
            researchAutoPaused = false;
            stage('Planning canon lookups');
            const chat = messagesFromChat(context.chat || []);
            const prompt = JSON.stringify(researchContext({ card: bootstrapContext(context, { broad: true }), characterName: context.name2,
                playerName: context.name1, messages: chat, focus: s.researchFocus, previous: savedBefore, available: researchAvailability(s) }));
            // null means research follows the planner model.
            const selection = researchModelSelection(s);
            stage(selection ? 'Waiting for the research model' : 'Waiting for the planner model');
            // A slow endpoint must not hold planning hostage for good.
            let timedOut = false;
            deadline = setTimeout(() => { timedOut = true; controller.abort(new DOMException('The research model did not answer in time.', 'TimeoutError')); }, RESEARCH_PLANNER_TIMEOUT_MS);
            const plan = await requestAnalysisOnce(prompt, controller.signal, null, {
                // Not single-shot: this path retries once with reasoning enabled when
                // a provider reports that reasoning is required, like the planner.
                singleShot: false, compactOutput: true,
                systemPrompt: researchSystem(), schema: RESEARCH_SCHEMA, responseTokens: RESEARCH_RESPONSE_TOKENS,
                // '' inherits the planner's reasoning setting.
                reasoningMode: researchReasoningMode(s), selection,
                parseResponse: value => parseResearchPlan(extractJson(completionText(value))),
                label: 'canon research', cacheNamespace: 'canon-research-v1',
            });
            clearTimeout(deadline); deadline = null;
            controller.signal.throwIfAborted();
            const base = { franchise: plan.franchise, basis: plan.basis, scope: plan.scope, wikiHint: plan.wikiHint,
                queries: plan.queries, searchedAt: Date.now(), referenceKey, notices: [], wikis: [] };
            if (!plan.search || !plan.queries.length) {
                const research = await saveResearch({ ...base, status: 'empty', sources: [], chatId });
                return { research };
            }
            stage(`Reading ${plan.queries.length} canon lookup${plan.queries.length === 1 ? '' : 's'}`);
            const result = await researchServerApi('/research', {
                plan: { search: true, franchise: plan.franchise, basis: plan.basis, scope: plan.scope, wiki_hint: plan.wikiHint,
                    queries: plan.queries.map(item => ({ q: item.q, target: item.target, wants: item.wants })) },
                engine: { provider: s.researchEngine, searxngUrl: s.researchSearxngUrl },
                wikipediaLanguage: s.researchWikipediaLang, customWikiUrl: s.researchWikiUrl,
            }, controller.signal);
            controller.signal.throwIfAborted();
            const research = normalizeResearch({ ...base, status: 'ok', sources: result.sources, notices: result.notices,
                wikis: result.wikis, engine: result.engine?.provider || '' });
            if (!research) throw Error('Canon research returned no usable result.');
            await saveResearch({ ...research, chatId });
            return { research };
        } catch (error) {
            if (timedOutAfter(deadline, error)) {
                researchError = `The research model did not answer within ${Math.round(RESEARCH_PLANNER_TIMEOUT_MS / 1000)}s. Choose a faster research model, turn its reasoning off, or stop research.`;
                recordPlannerProblem('Canon research', Error(researchError));
                return { error: researchError };
            }
            if (controller.signal.aborted) return { skipped: 'stopped' };
            researchError = error?.message || String(error);
            recordPlannerProblem('Canon research', error);
            return { error: researchError };
        } finally {
            clearTimeout(deadline);
            clearInterval(researchTicker);
            researchTicker = null;
            researchStage = '';
            researchStartedAt = 0;
            renderResearch();
        }
    })().finally(() => { if (researchPromise === promise) { researchPromise = null; researchAbort = null; } });
    researchPromise = promise;
    renderResearch();
    return promise;
}

// The deadline aborts the same controller the user and Stop use; only the
// deadline itself is reported as a failure.
function timedOutAfter(deadline, error) {
    return Boolean(deadline && error?.name === 'TimeoutError');
}

// Called ahead of a full planning pass. Research that is not due costs nothing;
// "manual" mode only runs from the settings button.
async function ensureCanonResearch(onProgress = null) {
    const s = getSettings();
    if (!s.researchEnabled) return { skipped: 'disabled' };
    if (s.researchMode === 'manual') return { skipped: 'mode' };
    if (researchAutoPaused) return { skipped: 'paused' };
    const saved = readResearch(currentContext().chatMetadata);
    if (researchIsFresh(saved, { referenceKey: researchReferenceKey(), staleDays: s.researchStaleDays, mode: s.researchMode })) return { skipped: 'fresh', research: saved };
    return runCanonResearch({ onProgress });
}

function researchDueLabel() {
    const s = getSettings(), saved = readResearch(currentContext().chatMetadata);
    if (s.researchMode === 'fresh') return 'before every full planning pass';
    if (s.researchMode === 'manual') return 'only with Research canon now';
    if (researchAutoPaused) return 'paused after Stop until Research canon now is pressed';
    if (saved && researchIsFresh(saved, { referenceKey: researchReferenceKey(), staleDays: s.researchStaleDays, mode: s.researchMode })) return 'again when stale or when the card or World Info changes';
    return 'due before the next full planning pass';
}

function researchConnectionChoice(s = getSettings()) {
    if (s.researchModelSource === 'profile') return String(s.researchModelProfileId || '');
    if (s.researchModelSource === 'openrouter') return DIRECT_OPENROUTER_CHOICE;
    if (s.researchModelSource === 'direct') return DIRECT_CUSTOM_CHOICE;
    return '';
}

function applyResearchConnectionChoice(value) {
    const s = getSettings(), choice = String(value || '');
    if (choice === DIRECT_CUSTOM_CHOICE || choice === DIRECT_OPENROUTER_CHOICE) {
        s.researchModelSource = choice === DIRECT_OPENROUTER_CHOICE ? 'openrouter' : 'direct';
        s.researchModelProvider = choice === DIRECT_OPENROUTER_CHOICE ? 'openrouter' : 'custom';
        s.researchModelProfileId = '';
        s.researchModelUrl = s.researchModelSource === 'openrouter' ? (String(s.researchModelUrl || '').trim() || 'https://openrouter.ai/api/v1') : String(s.researchModelUrl || '').trim();
    } else if (choice) {
        s.researchModelSource = 'profile';
        s.researchModelProfileId = choice;
    } else {
        s.researchModelSource = 'active';
        s.researchModelProfileId = '';
    }
}

// The planner's profile list, offered again for research.
function fillResearchProfileOptions(select) {
    if (!select) return;
    select.querySelectorAll('option[data-profile]').forEach(option => option.remove());
    const selected = researchConnectionChoice();
    let found = !selected || selected === DIRECT_CUSTOM_CHOICE || selected === DIRECT_OPENROUTER_CHOICE;
    try {
        for (const profile of ConnectionManagerRequestService.getSupportedProfiles?.() || []) {
            const option = document.createElement('option');
            const hasModel = Boolean(String(profile?.model || '').trim());
            option.value = String(profile.id || '');
            option.textContent = `${profile.name || profile.id || 'Unnamed profile'}${hasModel ? ` — ${profile.model}` : ' — model not set'}`;
            option.disabled = !hasModel;
            option.dataset.profile = 'true';
            select.append(option);
            if (option.value === selected && hasModel) found = true;
        }
    } catch (error) { console.warn(`[${EXTENSION_ID}] Could not list research connection profiles`, error); }
    if (!found && selected) {
        const unavailable = document.createElement('option');
        unavailable.value = selected;
        unavailable.textContent = 'Saved connection profile — unavailable or model not set';
        unavailable.disabled = true;
        unavailable.dataset.profile = 'true';
        select.append(unavailable);
    }
    select.value = selected;
}

function researchModelListKey(s = getSettings()) {
    return JSON.stringify([s.researchModelSource, String(s.researchModelUrl || '').trim().replace(/\/+$/u, ''), String(s.researchModelSecretId || '')]);
}

function renderResearchModelOptions(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    const select = root?.querySelector('[data-setting="research-model-list"]');
    if (!select) return;
    const s = getSettings();
    const models = researchModelList.get(researchModelListKey(s)) || [];
    const selected = String(s.researchModel || '').trim();
    select.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = models.length ? 'Choose a fetched model…' : 'Fetch models to populate this list';
    select.append(placeholder);
    for (const model of models) {
        const option = document.createElement('option');
        option.value = model.id;
        option.textContent = model.name && model.name !== model.id ? `${model.name} — ${model.id}` : model.id;
        select.append(option);
    }
    if (selected && !models.some(model => model.id === selected)) {
        const saved = document.createElement('option');
        saved.value = selected;
        saved.textContent = `${selected} (saved/manual)`;
        select.append(saved);
    }
    select.value = selected;
    if (select.value !== selected) select.value = '';
    select.disabled = models.length === 0;
}

function refreshResearchModelControls(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    const s = getSettings();
    const field = (control, value) => { const element = root.querySelector(`[data-setting="${control}"]`); if (element && document.activeElement !== element) element.value = value; };
    const on = s.researchModelSeparate === true;
    const direct = on && (s.researchModelSource === 'direct' || s.researchModelSource === 'openrouter');
    fillResearchProfileOptions(root.querySelector('[data-setting="research-model-connection"]'));
    field('research-model-connection', researchConnectionChoice(s));
    field('research-model-reasoning', s.researchModelReasoning || 'off');
    field('research-model-url', s.researchModelUrl || (s.researchModelSource === 'openrouter' ? 'https://openrouter.ai/api/v1' : ''));
    field('research-model', s.researchModel);
    const panel = root.querySelector('[data-research-model-panel]');
    if (panel) panel.hidden = !on;
    const directPanel = root.querySelector('[data-research-model-direct]');
    if (directPanel) directPanel.hidden = !direct;
    const reasoning = root.querySelector('[data-setting="research-model-reasoning"]');
    if (reasoning) reasoning.disabled = !on;
    const saved = Boolean(s.researchModelSecretId) && Object.values(secret_state || {}).some(list => Array.isArray(list) && list.some(item => item?.id === s.researchModelSecretId));
    const keyStatus = root.querySelector('[data-role="research-model-key-status"]');
    if (keyStatus) keyStatus.textContent = saved ? 'A password/key is saved in SillyTavern.' : 'No password/key saved; keyless endpoints are supported.';
    renderResearchModelOptions(root);
}

function mountResearchModelControls(root) {
    const s = getSettings();
    const save = () => { saveSettingsDebounced(); refreshResearchControls(root); };
    root.querySelector('[data-setting="research-model-separate"]')?.addEventListener('change', e => { s.researchModelSeparate = e.target.checked; save(); });
    root.querySelector('[data-setting="research-model-connection"]')?.addEventListener('change', e => { applyResearchConnectionChoice(e.target.value); save(); });
    root.querySelector('[data-setting="research-model-reasoning"]')?.addEventListener('change', e => {
        s.researchModelReasoning = RESEARCH_REASONING_MODES.includes(e.target.value) ? e.target.value : 'off'; save();
    });
    root.querySelector('[data-setting="research-model-url"]')?.addEventListener('change', e => { s.researchModelUrl = e.target.value.trim(); save(); });
    root.querySelector('[data-setting="research-model"]')?.addEventListener('change', e => { s.researchModel = e.target.value.trim(); save(); });
    root.querySelector('[data-setting="research-model-list"]')?.addEventListener('change', e => { s.researchModel = e.target.value.trim(); save(); });
    root.querySelector('[data-action="research-model-save-key"]')?.addEventListener('click', async () => {
        const input = root.querySelector('[data-setting="research-model-key"]');
        const value = input.value.trim();
        if (!value) return;
        const status = root.querySelector('[data-role="research-model-key-status"]');
        if (status) status.textContent = 'Saving key';
        try {
            s.researchModelSecretId = await writeSecret(s.researchModelProvider === 'openrouter' ? SECRET_KEYS.OPENROUTER : SECRET_KEYS.CUSTOM, value, 'Tale Fairy research key');
            input.value = '';
        } catch (error) { if (status) status.textContent = `Key not saved · ${error.message}`; return; }
        save();
    });
    root.querySelector('[data-action="research-model-fetch-models"]')?.addEventListener('click', async () => {
        const status = root.querySelector('[data-role="research-model-list-status"]');
        const openRouter = s.researchModelSource === 'openrouter';
        const url = String(s.researchModelUrl || (openRouter ? 'https://openrouter.ai/api/v1' : '')).trim();
        const key = researchModelListKey(s);
        if (!url) { if (status) status.textContent = 'Enter an API URL before fetching models.'; return; }
        if (status) status.textContent = 'Fetching models…';
        try {
            const models = await discoverDirectModels({ source: s.researchModelSource, url, secretId: s.researchModelSecretId,
                headers: currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' } });
            researchModelList.set(key, models);
            if (status) status.textContent = `${models.length} models loaded.`;
        } catch (error) {
            console.warn(`[${EXTENSION_ID}] Could not fetch research models`, error);
            if (status) status.textContent = `Could not fetch models: ${error?.message || error}`;
            return;
        }
        renderResearchModelOptions(root);
    });
}

function renderResearch(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    if (!root) return;
    const s = getSettings(), saved = readResearch(currentContext().chatMetadata);
    const running = Boolean(researchPromise);
    const status = root.querySelector('[data-role="research-status"]');
    if (status) status.textContent = !s.researchEnabled ? 'Off'
        : running ? `${researchStage || 'Researching'} · ${Math.max(0, Math.round((Date.now() - researchStartedAt) / 1000))}s`
            : researchError ? `Failed · ${researchError}`
                : saved ? `${researchSummary(saved)} · re-research ${researchDueLabel()}.`
                    : `No research saved for this chat · ${researchDueLabel()}.`;
    const list = root.querySelector('[data-role="research-sources"]');
    if (list) {
        const lines = (saved?.sources || []).map((item, index) => `${index + 1}. ${item.title || 'Untitled'} · ${item.publisher || item.host}\n${item.url}`);
        const notices = (saved?.notices || []).map(item => `Notice: ${item}`);
        list.textContent = [...lines, ...notices].join('\n') || 'Nothing saved for this chat.';
    }
    const chat = Boolean(currentContext().getCurrentChatId?.());
    for (const action of ['research-now', 'research-clear']) {
        const button = root.querySelector(`[data-action="${action}"]`);
        if (button) button.disabled = running || !s.researchEnabled || !chat;
    }
    const stop = root.querySelector('[data-action="research-stop"]');
    if (stop) stop.hidden = !running;
}

function refreshResearchControls(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    if (!root) return;
    const s = getSettings();
    const field = (control, value) => { const element = root.querySelector(`[data-setting="${control}"]`); if (element && document.activeElement !== element) element.value = value; };
    const check = (control, value) => { const element = root.querySelector(`[data-setting="${control}"]`); if (element) element.checked = value; };
    check('research-enabled', s.researchEnabled === true);
    check('research-model-separate', s.researchModelSeparate === true);
    refreshResearchModelControls(root);
    field('research-mode', s.researchMode);
    field('research-stale', s.researchStaleDays);
    field('research-focus', s.researchFocus);
    field('research-engine', s.researchEngine);
    field('research-searxng', s.researchSearxngUrl);
    field('research-wiki', s.researchWikiUrl);
    field('research-wikipedia-lang', s.researchWikipediaLang);
    const stale = root.querySelector('[data-research-stale]');
    if (stale) stale.hidden = s.researchMode !== 'cached';
    const keyed = KEYED_RESEARCH_ENGINES.includes(s.researchEngine);
    const keyRow = root.querySelector('[data-research-key-row]');
    if (keyRow) keyRow.hidden = !keyed;
    const searxng = root.querySelector('[data-research-searxng]');
    if (searxng) searxng.hidden = s.researchEngine !== 'searxng';
    const saveKey = root.querySelector('[data-action="research-save-key"]');
    if (saveKey) saveKey.hidden = !keyed;
    const engineStatus = root.querySelector('[data-role="research-engine-status"]');
    if (engineStatus) engineStatus.textContent = !s.researchEngine || s.researchEngine === 'none' ? 'Engine key: not needed for wikis'
        : s.researchEngine === 'searxng' ? 'Engine key: not needed for SearXNG'
            : KEYLESS_RESEARCH_ENGINES.includes(s.researchEngine) ? `Engine key: not needed for ${s.researchEngine}`
            : researchEngineStatus === undefined ? 'Engine key: server unavailable'
                : researchEngineStatus ? `Engine key: saved for ${researchEngineStatus}` : 'Engine key: none saved on the server';
    renderResearch(root);
}

function mountResearchControls(root) {
    const s = getSettings();
    const save = () => { saveSettingsDebounced(); refreshResearchControls(root); };
    root.querySelector('[data-setting="research-enabled"]')?.addEventListener('change', e => { s.researchEnabled = e.target.checked; save(); });
    root.querySelector('[data-setting="research-mode"]')?.addEventListener('change', e => { s.researchMode = e.target.value; save(); });
    root.querySelector('[data-setting="research-stale"]')?.addEventListener('change', e => {
        s.researchStaleDays = Math.max(1, Math.floor(Number(e.target.value) || 14)); save();
    });
    root.querySelector('[data-setting="research-focus"]')?.addEventListener('change', e => { s.researchFocus = e.target.value.trim(); save(); });
    root.querySelector('[data-setting="research-engine"]')?.addEventListener('change', e => { s.researchEngine = e.target.value; save(); });
    root.querySelector('[data-setting="research-searxng"]')?.addEventListener('change', e => { s.researchSearxngUrl = e.target.value.trim(); save(); });
    root.querySelector('[data-setting="research-wiki"]')?.addEventListener('change', e => { s.researchWikiUrl = e.target.value.trim(); save(); });
    root.querySelector('[data-setting="research-wikipedia-lang"]')?.addEventListener('change', e => { s.researchWikipediaLang = e.target.value.trim().toLowerCase(); save(); });
    root.querySelector('[data-action="research-now"]')?.addEventListener('click', () => void runCanonResearch({ force: true }));
    // Stop ends the running lookup and pauses automatic research for this page.
    root.querySelector('[data-action="research-stop"]')?.addEventListener('click', () => {
        researchAutoPaused = true;
        researchAbort?.abort(new DOMException('Canon research stopped by the user.', 'AbortError'));
    });
    root.querySelector('[data-action="research-clear"]')?.addEventListener('click', async () => {
        const context = currentContext();
        if (!context.chatMetadata?.[RESEARCH_KEY]) return;
        context.updateChatMetadata({ ...context.chatMetadata, [RESEARCH_KEY]: null });
        await context.saveMetadata?.();
        researchError = '';
        refreshResearchControls(root);
    });
    const engineStatus = async () => {
        const provider = getSettings().researchEngine;
        try {
            const result = await plannerServerApi('/research-key');
            researchEngineStatus = result?.engine?.configured ? result.engine.provider : '';
        } catch { researchEngineStatus = undefined; }
        if (provider === getSettings().researchEngine) refreshResearchControls(root);
    };
    root.querySelector('[data-action="research-save-key"]')?.addEventListener('click', async () => {
        const input = root.querySelector('[data-setting="research-key"]');
        const key = input.value.trim();
        const engine = root.querySelector('[data-role="research-engine-status"]');
        if (engine) engine.textContent = 'Saving key';
        try {
            const result = await plannerServerApi('/research-key', { method: 'POST', body: JSON.stringify({ provider: s.researchEngine, key }) });
            researchEngineStatus = result?.engine?.configured ? result.engine.provider : '';
        } catch (error) {
            if (engine) engine.textContent = `Key not saved · ${error.message}`;
            return;
        } finally { input.value = ''; }
        refreshResearchControls(root);
    });
    root.querySelector('[data-action="research-clear-key"]')?.addEventListener('click', async () => {
        try {
            await plannerServerApi('/research-key', { method: 'DELETE' });
            researchEngineStatus = '';
        } catch (error) {
            const engine = root.querySelector('[data-role="research-engine-status"]');
            if (engine) engine.textContent = `Key not removed · ${error.message}`;
            return;
        }
        refreshResearchControls(root);
    });
    mountResearchModelControls(root);
    void engineStatus();
}

function analyzeCampaignNow({ manual = false, rebuild = false, replacementRepair = false, acceptedPlay = false } = {}) {
    const context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    if (!chatId || !getSettings().enabled || !manual && getSettings().automaticPlanning === false) return Promise.resolve(loadState(context.chatMetadata));
    if (!manual && !acceptedPlay && !(context.chat || []).some(message => message?.is_user && String(message.mes || '').trim())) {
        return Promise.resolve(loadState(context.chatMetadata));
    }
    const stopSequence = analysisStopSequence;
    const previous = campaignHostWork;
    if (previous?.chatId === chatId && previous.stopSequence === stopSequence) {
        // A manual click during preflight can promote a not-yet-started
        // automatic pass, but never duplicates a request already in progress.
        previous.manual ||= manual;
        return previous.promise;
    }
    const work = { chatId, stopSequence, manual, rebuild, replacementRepair, promise: null, startedAt: Date.now(), runId: ++analysisRunId };
    work.promise = Promise.resolve(previous?.promise).catch(() => {}).then(() => {
        if (stopSequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')
            || !getSettings().enabled) return loadState(currentContext().chatMetadata);
        return runCampaignAnalysis(work);
    }).catch(error => {
        if (stopSequence === analysisStopSequence && chatId === String(currentContext().getCurrentChatId?.() || '')) {
            recordPlannerProblem('Current guide', error);
            const busy = error?.name === 'PlannerBusyInAnotherTabError';
            renderAnalysisActivity(busy
                ? 'Planner running in another page · existing preparation unchanged'
                : `Campaign preparation failed · ${error.message}`, false);
        }
        return loadState(currentContext().chatMetadata);
    }).finally(() => {
        if (campaignHostWork === work) {
            campaignHostWork = null;
            if (stopSequence === analysisStopSequence && chatId === String(currentContext().getCurrentChatId?.() || '')) {
                // A skipped recovery/preflight must not leave an orphaned
                // phase timer disabling Guide now after its owner finishes.
                if (analysisPhaseTimer) renderAnalysisActivity('Planner idle · saved preparation unchanged; Guide now can retry', false);
                updatePrompt(loadState(currentContext().chatMetadata));
                renderBoard();
            }
        }
    });
    // Publish before any async preflight or lock acquisition can re-enter.
    campaignHostWork = work;
    showCampaignPhase(previous ? 'Waiting for previous planner to finish' : 'Checking planning cadence');
    return work.promise;
}

async function runCampaignAnalysis(work) {
    const { chatId, stopSequence } = work;
    let initial = currentContext();
    if (initial.chatMetadata?.[STATE_KEY]?.plannerContract !== 15) {
        // Persist migration before generation, including on a failed first pass.
        // Old notebook/notes remain saved but cannot enter the event injection.
        initial.updateChatMetadata(saveState(initial.chatMetadata, loadState(initial.chatMetadata)));
        scheduleVerificationPersistence(currentContext());
        await cancelDetachedPlannerJobs(chatId);
        initial = currentContext();
        if (stopSequence !== analysisStopSequence || chatId !== String(initial.getCurrentChatId?.() || '')) return loadState(initial.chatMetadata);
    }
    await warmPlotWorldInputs(initial);
    if (stopSequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')) return loadState(currentContext().chatMetadata);
    // Research finishes before the snapshot is read, so this pass and the
    // future pass it launches both plan from the same saved lookups.
    await ensureCanonResearch(showCampaignPhase);
    if (stopSequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')) return loadState(currentContext().chatMetadata);
    const sharedSnapshot = readCampaignSnapshot();
    // Both jobs read the same accepted source and background at startup.
    // Neither result writes the other's preparation.
    void scheduleFuturePlanning({ baseSnapshot: sharedSnapshot });
    campaignSession ||= new CampaignSession({ read: readCampaignSnapshot, prepare: buildCampaignHostInput,
        generateGate: task => analysisModelOptions().active ? serializeActivePlanner(task) : task(),
        timeoutMs: plannerResponseWait,
        runPass: ownedPass, evidenceRestart: false,
        guardEvidence: !OWNED_SCHEMA.name.startsWith('tale_fairy_story_director_'),
        fingerprint: campaignFingerprint, saveAttempt: saveCampaignAttempt, commit: commitCampaignPreparation,
        interval: () => Number(getSettings().fullReviewInterval) || DEFAULT_REFRESH_INTERVAL,
        earlyReviews: () => getSettings().earlyReviews === true,
        onProgress: showCampaignPhase,
        prepareContext: (prompt, system, schema, options) => preparePlannerContext(prompt, system, schema, { ...options, outputTokens: PLANNER_OUTPUT_LIMIT }),
        generate: (prompt, systemPrompt, schema, { signal, snapshot, attempt, input, contextReading, responseTokens }) => {
            if (campaignHostWork?.chatId === snapshot.chatId) campaignHostWork.runKey = attempt.runKey;
            const meta = !contextReading && schema.name.startsWith('tale_fairy_story_director_')
                ? campaignJobMeta(snapshot, attempt, input, campaignFingerprint) : null;
            return requestAnalysisOnce(prompt, signal, meta, {
                onProgress: showCampaignPhase, inputBudget: snapshot.inputBudget,
                singleShot: true, gatedActive: true, systemPrompt, schema, responseTokens: contextReading ? responseTokens : PLANNER_OUTPUT_LIMIT, parseResponse: campaignCompletion,
                label: contextReading ? 'planner context reading' : 'campaign preparation', cacheNamespace: contextReading ? schema.name : `campaign-v15:${OWNED_SCHEMA.name}`,
            });
        },
    });
    const result = await withPlannerTabLock(chatId, async () => {
        if (stopSequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')
            || !getSettings().enabled) return { accepted: false, skipped: 'cancelled-before-lock' };
        const recovered = await recoverDetachedCampaignJobs({ duringPreflight: true });
        if (recovered.active || recovered.recovered) return { accepted: false, skipped: 'server-job-handled' };
        if (stopSequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')
            || !getSettings().enabled) return { accepted: false, skipped: 'cancelled-before-lock' };
        const result = await campaignSession.request({ manual: work.manual, replacementRepair: work.replacementRepair, snapshot: sharedSnapshot });
        if (result.accepted && work.runKey) await acknowledgeDetachedPlannerRun(work.runKey, chatId);
        return result;
    });
    if (stopSequence === analysisStopSequence && chatId === String(currentContext().getCurrentChatId?.() || '')) {
        if (result.accepted) {
            void scheduleFuturePlanning();
            const notices = [];
            if (result.evidenceRestart) notices.push('memory update incorporated from fresh context');
            if (result.recovery?.status === 'complete') notices.push('invalid response corrected automatically');
            if (result.recovery?.status === 'shortened') notices.push('preparation shortened automatically');
            if (result.budgetNotices?.length) notices.push(...result.budgetNotices);
            if (result.plannerNotices?.length) notices.push(...result.plannerNotices);
            if (result.warnings?.length) notices.push(`ignored ${result.warnings.length} unsupported citation(s)`);
            if (result.skippedProgress) notices.push(`skipped ${result.skippedProgress} unsupported progress update(s)`);
            if (result.skippedRetirements) notices.push(`retained ${result.skippedRetirements} subject(s) without verified retirement`);
            if (result.ignoredEpisodeFields?.length) notices.push(`ignored ${result.ignoredEpisodeFields.length} extra episode field(s)`);
            if (result.responseAdjustments?.length) notices.push(`normalized ${result.responseAdjustments.length} response variation(s)`);
            if (result.deferredDevelopments?.length) notices.push(`deferred ${result.deferredDevelopments.length} incomplete development(s)`);
            if (result.withheldMaterial) notices.push('dependent writer material withheld');
            const saved = loadState(currentContext().chatMetadata);
            const budget = campaignPayloadBudget(saved.campaignPreparation, campaignAuthorInstructions(saved), { writerTarget: getSettings().writerContextTokens });
            if (budget.omitted) notices.push(`${budget.omitted} oversized writer block(s) withheld; preparation saved`);
            if (budget.orientationOmitted) notices.push('RP orientation withheld to preserve author instructions within the writer budget');
            if (budget.authorOverflow) notices.push('author instructions retained above the writer token target');
            const ready = budget.blocked ? 'Preparation saved · writer output needs fitting'
                : result.withheldMaterial || budget.omitted || budget.orientationOmitted
                ? 'Preparation saved with withheld material' : 'Campaign preparation ready';
            renderAnalysisActivity([ready, elapsedLabel(Date.now() - work.startedAt), ...notices].join(' · '), false);
        }
        else if (result.skipped === 'server-job-handled') { /* Recovery already rendered the server status. */ }
        else if (result.error) renderAnalysisActivity(`${loadState(currentContext().chatMetadata).campaignPreparation?.revision
            ? 'Previous preparation retained' : 'No preparation available'} · ${result.error}`, false);
        else if (['not-due', 'already-attempted', 'inactive-or-replacement', 'cancelled-before-lock'].includes(result.skipped)) {
            renderAnalysisActivity(`No new planning pass needed · ${result.skipped}`, false);
        } else renderAnalysisActivity(`Planning result not saved · ${result.skipped || 'unknown result'} · saved preparation unchanged`, false);
    }
    return loadState(currentContext().chatMetadata);
}

async function startCampaignPlanning({ rebuild = false } = {}) {
    const chatId = String(currentContext().getCurrentChatId?.() || '');
    if (!chatId || !getSettings().enabled) return loadState(currentContext().chatMetadata);
    const previousWork = campaignHostWork?.promise || campaignSession?.pending || analysisPromise;
    const previousFuture = rebuild ? futureHost?.pending : null;
    // Clear and persist the old notebook before any replacement request, even
    // if it fails or is stopped. Ordinary Guide now retains preparation.
    const resetting = rebuild ? resetState({ rebuilding: true }) : null;
    if (!rebuild) interruptAnalysis('Refreshing plot preparation.', 'Preparing plot events', { preserveFuture: true });
    const switchSequence = analysisStopSequence;
    if (resetting) await resetting;
    await cancelDetachedPlannerJobs(chatId, { preserveFuture: !rebuild });
    if (previousWork) await previousWork.catch(() => {});
    if (previousFuture) await previousFuture.catch(() => {});
    const context = currentContext();
    if (switchSequence !== analysisStopSequence || String(context.getCurrentChatId?.() || '') !== chatId) return loadState(context.chatMetadata);
    const previous = loadState(context.chatMetadata);
    const next = { ...previous, plannerContract: 15,
        legacyPreparedWorld: rebuild ? null : previous.legacyPreparedWorld || previous.preparedWorld };
    context.updateChatMetadata(saveState(context.chatMetadata, next));
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
    if (switchSequence !== analysisStopSequence || String(currentContext().getCurrentChatId?.() || '') !== chatId) return loadState(currentContext().chatMetadata);
    generationGuideSelection = null;
    updatePrompt(next);
    renderBoard(next);
    return analyzeCampaignNow({ manual: true, rebuild });
}

async function applyCampaignInstruction(note) {
    const text = typeof note === 'string' ? note : typeof note?.text === 'string'
        ? `${note.kind ? `[${note.kind}] ` : ''}${note.text}` : '';
    if (!text.trim() || !getSettings().enabled) return loadState(currentContext().chatMetadata);
    const chatId = String(currentContext().getCurrentChatId?.() || '');
    if (!chatId) return loadState(currentContext().chatMetadata);
    const pending = campaignHostWork?.promise || campaignSession?.pending;
    interruptAnalysis('An author instruction changed the planning source.', 'Saving author instruction');
    const sequence = analysisStopSequence;
    if (pending) await pending.catch(() => {});
    const context = currentContext();
    if (sequence !== analysisStopSequence || chatId !== String(context.getCurrentChatId?.() || '')) return loadState(context.chatMetadata);
    const state = loadState(context.chatMetadata);
    state.campaignInstructions.push({ text, at: Date.now() });
    state.noteNeedsClarification = false;
    context.updateChatMetadata(saveState(context.chatMetadata, state));
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
    if (sequence !== analysisStopSequence || chatId !== String(currentContext().getCurrentChatId?.() || '')) return loadState(currentContext().chatMetadata);
    generationGuideSelection = null;
    updatePrompt(state);
    renderBoard(state);
    // The original instruction is already usable by the writer. This single
    // review develops compatible preparation; no classifier or repair call.
    return analyzeCampaignNow({ manual: true });
}

function preparedReady(state, messages, context = currentContext(), forReplanning = false, sceneOnly = false, keepDriftedReference = false) {
    const chatId = String(context.getCurrentChatId?.() || '');
    if (state.plannerContract === 15) {
        const preparation = state.campaignPreparation;
        if (!validCampaignState(preparation)) return false;
        const source = { chatId, messages, fingerprint: campaignFingerprint,
            referenceHash: plotInputKey(chatId, [], generationInputs(context, state)) };
        const interval = getSettings().fullReviewInterval;
        const check = forReplanning ? campaignUsable : sceneOnly ? campaignMaterialUsable : campaignWriterUsable;
        if (check(preparation, source, interval)) return true;
        // Writer requests keep the complete cards and World Frame while a card,
        // book, persona or note edit waits for the next planner review. The
        // chat, transcript prefix and validity checks above still apply; only
        // the reference hash is allowed to have drifted. Every replanning
        // decision keeps the strict result.
        return keepDriftedReference === true && preparation.source?.chatId === chatId
            && check(preparation, { ...source, referenceHash: preparation.source.referenceHash }, interval);
    }
    return preparedWorldUsable(state.preparedWorld, { chatId, messages, fingerprint: fingerprintMessages, forReplanning,
        inputsKey: plotInputKey(chatId, [], generationInputs(context, state)) });
}

function campaignWriterState(state, messages, context = currentContext()) {
    if (state.plannerContract !== 15 || preparedReady(state, messages, context)) return state;
    // Card archives are passive snapshots; old guidance never replaces the live map.
    if (state.campaignPreparation?.workingPlan?.storyStructure) return state;
    const chatId = String(context.getCurrentChatId?.() || '');
    const checkpoint = campaignCheckpoint(state.campaignPreparation, { chatId, messages, fingerprint: campaignFingerprint,
        referenceHash: plotInputKey(chatId, [], generationInputs(context, state)) });
    const candidate = checkpoint ? { ...state, campaignPreparation: checkpoint } : state;
    return preparedReady(candidate, messages, context, false, false, true) ? candidate : state;
}

// Writer-side background links. A connection to saved future chapters must not
// depend on a planner call succeeding. Each link is assembled from the chapter's
// own saved text and reads like any other story connection. The saved plan is
// never rewritten; only the writer packet receives the links.

// One draw per reply position in the chat. Swipes and regenerations of the
// same reply share it, so a retry keeps its links; each new reply draws again.
// The count is random as well: often none, usually one chapter, now and then
// two. Which chapters is random too.
function backgroundLinkRoll(chatId, messages) {
    const hash = sha256(JSON.stringify([String(chatId || ''), messages.length, fingerprintMessages(messages)]));
    const draw = parseInt(hash.slice(0, 8), 16) / 0x100000000;
    return { count: draw < 0.45 ? 0 : draw < 0.9 ? 1 : 2, seed: hash.slice(8) };
}

function pickBackgroundCards(cards, seed, limit = 1) {
    const rank = new Map(cards.map(card => [card.id, sha256(`${seed}:${card.id}`)]));
    return cards.filter(card => rank.has(card.id))
        .sort((left, right) => rank.get(left.id) < rank.get(right.id) ? -1 : rank.get(left.id) > rank.get(right.id) ? 1 : 0)
        .slice(0, limit);
}

function localFutureBridges(cards) {
    const clip = (value, max) => String(value ?? '').trim().slice(0, max);
    return (Array.isArray(cards) ? cards : []).filter(card => card && typeof card.id === 'string' && card.id).map(card => {
        const premise = clip(card.premise, 300);
        const pressure = clip((Array.isArray(card.pressures) ? card.pressures : []).map(item => item?.pressure).find(Boolean), 200) || premise;
        return {
            futureId: card.id, title: clip(card.title, 160) || premise,
            basis: `A later chapter taking shape beyond the current scene: ${premise}`,
            opening: clip(card.transition, 300) || 'Its subject can surface in everyday talk before anything from it happens.',
            effects: [{ label: 'Hint at it if possible, like background noise', weight: 1,
                scope: 'Background noise: talk, rumour or news about the subject; none of its events have happened yet', pressure }],
        };
    });
}

function withLocalFutureBridges(state) {
    try {
        const s = getSettings();
        const structure = state?.plannerContract === 15 && validCampaignState(state.campaignPreparation)
            ? state.campaignPreparation.workingPlan?.storyStructure : null;
        if (!structure || structure.bridges?.length || s.futureBackground !== true || s.futureEnabled !== true) return state;
        const context = currentContext(), snapshot = readCampaignSnapshot();
        const roll = backgroundLinkRoll(snapshot.chatId, snapshot.messages);
        if (!roll.count) return state;
        const cards = futureForDirector(context.chatMetadata?.[FUTURE_KEY], snapshot, campaignFingerprint,
            futureReceipts(context.chatMetadata, snapshot, campaignFingerprint, true), futureOptions(s));
        const bridges = localFutureBridges(pickBackgroundCards(cards, roll.seed, roll.count));
        if (!bridges.length) return state;
        const preparation = { ...state.campaignPreparation, workingPlan: { ...state.campaignPreparation.workingPlan,
            storyStructure: { ...structure, bridges } } };
        return validCampaignState(preparation) ? { ...state, campaignPreparation: preparation } : state;
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Background future links were skipped; saved cards are unchanged.`, error);
        return state;
    }
}

function runningSourceHasOnlyAppends(context = currentContext()) {
    return Boolean(analysisPromise && !activeAnalysisIntent?.allowOneAssistantAppend
        && activeAnalysisIntent?.chatId === String(context.getCurrentChatId?.() || '')
        && unchangedSourcePrefix({ fingerprint: analysisRequestFingerprint, messageCount: activeAnalysisMessageCount },
            messagesFromChat(context.chat || []), fingerprintMessages));
}

function bindResolvedNoteInputProof(next, previous, context = currentContext()) {
    const chatId = String(context.getCurrentChatId?.() || '');
    // The submitted note was part of this planner call. Recording its resolved
    // form must not make that very result look stale; unrelated edits still do.
    if (next.analysisModel?.plotInputsKey === plotInputKey(chatId, [], generationInputs(context, previous))) {
        next.analysisModel = { ...next.analysisModel, plotInputsKey: plotInputKey(chatId, [], generationInputs(context, next)) };
    }
}

// Pure packet construction: saving a completed plan must not replace the
// selection already frozen for an in-flight story request.
function buildGenerationPacket(state, messages, context, type = 'normal', currentDirectionReady = false) {
    state = withLocalFutureBridges(state);
    const chatId = String(context.getCurrentChatId?.() || '');
    const inputKey = plotInputKey(chatId, messages, generationInputs(context, state));
    const usable = currentDirectionReady && isGuidanceUsable(state, messages, chatId);
    const replacement = type === 'swipe' || type === 'regenerate';
    const latestUserAction = [...messages].reverse().find(message => message.is_user)?.mes || '';
    const situations = usable ? selectSituationalOpenings(state.situationBoard, {
        scene: state.scene, sceneProfile: state.sceneProfile, latestUserAction,
    }) : [];
    const selection = {
        chatId, inputKey, candidates: [], index: 0, usable, skipped: false,
        preparedUsable: preparedReady(state, messages, context, false, false, true),
        horizonsOnly: !preparedReady(state, messages, context, false, true, true),
        preparedWorld: state.preparedWorld,
        campaignPreparation: state.campaignPreparation,
        regeneration: replacement, replacement,
        variationCue: currentDirectionReady ? state.plannerSeed : 0,
        directorSample: sampleDirectorSignals(state.mode, currentDirectionReady ? state.plannerSeed : 0),
        canonConstraints: usable ? state.canonConstraints : [],
        sceneProfile: usable ? state.sceneProfile : null,
        causalContext: usable ? { ...state.causalContext, optionalSituations: situations.slice(0, 1).map(item => ({ premise: item.premise, entry: item.entry })) } : null,
        plotAnchor: buildPlotAnchor(messages, { state, stateCurrent: currentDirectionReady, bootstrap: bootstrapContext(context) }),
    };
    const payload = buildPromptPayload(state, { ...selection, guidanceUsable: usable, latestUserAction, generationType: type });
    if (state.plannerContract === 15) selection.writerBudgetBlocked = campaignPayloadBudget(
        selection.preparedUsable ? state.campaignPreparation : null, campaignAuthorInstructions(state),
        { horizonsOnly: selection.horizonsOnly }).blocked === true;
    return JSON.parse(JSON.stringify(compactGenerationPacket({ version: 1, anchorVersion: PLOT_ANCHOR_VERSION, chatId, inputKey,
        sourceFingerprint: fingerprintMessages(messages), sourceKey: plotInputKey(chatId, messages), payload, selection,
        // A compatible notebook does not make old scene facts current. Retry
        // rollback may rebind this snapshot, so retain only a factual fallback
        // when the packet was built from preparation alone.
        plannerState: state.plannerContract === 15 ? { ...state, lastRequestVerification: null }
            : currentDirectionReady ? { ...state, lastRequestVerification: null }
            : selection.preparedUsable ? { ...createSafetyFallbackState(defaultState(), {
                messages, chatId, fingerprint: fingerprintMessages(messages),
                turnCount: assistantTurnNumber(messages), reason: 'conditional preparation only',
            }), preparedWorld: state.preparedWorld, pacing: state.pacing } : null,
    })));
}

function archiveReadyPlannerContexts(metadata, states, context = currentContext()) {
    const messages = messagesFromChat(context.chat || []);
    const chatId = String(context.getCurrentChatId?.() || '');
    let cache = metadata?.[GENERATION_CONTEXT_KEY];
    const original = cache;
    for (const state of states) {
        if (state.plannerContract === 15) {
            const count = state.campaignPreparation?.source?.messageCount;
            if (!Number.isSafeInteger(count)) continue;
            const source = messages.slice(0, count);
            if (!preparedReady(state, source, context)) continue;
            const sources = [source];
            if (messages[count]?.is_user) sources.push(messages.slice(0, count + 1));
            for (const candidate of sources) {
                const key = plotInputKey(chatId, candidate, generationInputs(context, state));
                const existing = cachedGenerationContext(cache, key, chatId);
                if (existing?.selection.preparedUsable && !hasNewerPlannerState(state, existing)) continue;
                cache = rememberGenerationContext(cache, buildGenerationPacket(state, candidate, context));
            }
            continue;
        }
        if (!state.sourceMessageCount || state.plannerContract !== 14 && !hasPlannerConditions(state.causalContext)) continue;
        const source = messages.slice(0, state.sourceMessageCount);
        if (!(state.plannerContract === 14 ? isDirectionCurrent(state, source, chatId) && preparedReady(state, source, context)
            : isGuidanceUsable(state, source, chatId))) continue;
        const sources = [source];
        // Ahead plans also support exactly one new user contribution. Archive
        // that pre-reply input before the next completed plan can replace it.
        if (messages[source.length]?.is_user) sources.push(messages.slice(0, source.length + 1));
        for (const candidate of sources) {
            if (!plannerInputsMatch(state, candidate, context, { ...metadata, [GENERATION_CONTEXT_KEY]: cache })) continue;
            const key = plotInputKey(chatId, candidate, generationInputs(context, state));
            const existing = cachedGenerationContext(cache, key, chatId);
            if ((existing?.selection.preparedUsable || existing?.selection.usable && hasPlannerConditions(existing.selection.causalContext))
                && !hasNewerPlannerState(state, existing)) continue;
            cache = rememberGenerationContext(cache, buildGenerationPacket(state, candidate, context, 'normal', true));
        }
    }
    return cache === original ? metadata : { ...metadata, [GENERATION_CONTEXT_KEY]: cache };
}

function deferReplacementPlanning(context = currentContext(), sourceMessages = null, { preserveSelection = false } = {}) {
    if (!getSettings().enabled) return;
    if (migrateCampaignReferences(context)) context = currentContext();
    const messages = sourceMessages || generationRetrySource(messagesFromChat(context.chat || []), true);
    const chatId = String(context.getCurrentChatId?.() || '');
    const current = loadState(context.chatMetadata);
    const inputKey = plotInputKey(chatId, messages, generationInputs(context, current));
    const previousPending = context.chatMetadata?.[REPLACEMENT_PENDING_KEY];
    const previousSelection = generationGuideSelection;
    let metadata = archiveReadyPlannerContexts(context.chatMetadata, [current], context);
    const archived = current.campaignPreparation?.workingPlan?.storyStructure ? null
        : cachedGenerationContext(metadata?.[GENERATION_CONTEXT_KEY], inputKey, chatId);
    // Legacy notebooks roll back planner memory as well as visible injection.
    // Card planning keeps the live map and revision; archives remain passive.
    if (current.plannerContract !== 15
        && (!isDirectionCurrent(current, messages, chatId) || !plannerInputsMatch(current, messages, context, metadata))) {
        const restored = archived?.plannerState ? { ...archived.plannerState }
            : createSafetyFallbackState(defaultState(), {
            messages, chatId, fingerprint: fingerprintMessages(messages), turnCount: assistantTurnNumber(messages),
            reason: 'replacement has no compatible saved planner state',
        });
        if (archived?.plannerState) {
            // The normalized cache key proves the same input despite harmless
            // whitespace. Rebind the restored memory to the current transcript.
            restored.lastAnalysisFingerprint = fingerprintMessages(messages);
            restored.sourceMessageCount = messages.length;
            restored.sourceChatId = chatId;
        }
        metadata = saveState(metadata, { ...restored,
            userNotes: current.userNotes, mode: current.mode, pacing: current.pacing, lastRequestVerification: current.lastRequestVerification,
        });
    }
    // ST replaces its metadata object; a second write from context.chatMetadata
    // would restore the OLD planner. Commit rollback and marker atomically.
    context.updateChatMetadata({ ...metadata, [REPLACEMENT_PENDING_KEY]: {
        ...(previousPending?.chatId === chatId && previousPending.sourceKey === plotInputKey(chatId, messages) ? previousPending : {}),
        chatId, fingerprint: fingerprintMessages(messages), sourceKey: plotInputKey(chatId, messages), messageCount: messages.length,
    } });
    const keepRepair = (current.plannerContract === 15 && campaignSession?.pending
            && !campaignSession.sourceChange(readCampaignSnapshot()))
        || retryPlannerActive(currentContext())
        || (campaignHostWork?.replacementRepair && campaignHostWork.chatId === chatId
            && previousPending?.sourceKey === plotInputKey(chatId, messages))
        || (!analysisPromise && previousPending?.repairAttemptedKey === inputKey);
    if (keepRepair) {
        // Any pending review still based on the accepted prefix can continue.
        // Fast swipes must not cancel a valid review or missing-cache repair.
        generationGuideSelection = null;
        clearTranscriptRefresh();
        clearQueuedAnalysis();
    } else {
        interruptAnalysis('A replacement reuses its pre-response context.', 'Retry source preserved · no per-retry planner calls',
            current.plannerContract === 15 ? { detach: true } : undefined);
        // Campaign recovery checks the accepted prefix before cancelling an
        // obsolete server draft. A swipe alone cannot cancel valid server work.
        if (current.plannerContract !== 15) void cancelDetachedPlannerJobs(chatId);
    }
    if (preserveSelection && previousSelection?.chatId === chatId && previousSelection.inputKey === inputKey) generationGuideSelection = previousSelection;
    scheduleVerificationPersistence(context);
}

async function repairDeferredReplacementPlan() {
    let context = currentContext();
    if (!getSettings().enabled || !replacementPlanningDeferred(context)) return loadState(context.chatMetadata);
    if (loadState(context.chatMetadata).plannerContract === 15) {
        const state = loadState(context.chatMetadata), pending = context.chatMetadata[REPLACEMENT_PENDING_KEY];
        const messages = messagesFromChat(context.chat || []).slice(0, pending.messageCount);
        if (preparedReady(campaignWriterState(state, messages, context), messages, context)) return state;
        const inputKey = plotInputKey(String(context.getCurrentChatId?.() || ''), messages, generationInputs(context, state));
        const stopSequence = analysisStopSequence;
        if (pending.repairAttemptedKey === inputKey && pending.repairPolicyVersion === 7) return state;
        // Reserve once per pre-response source before any provider work. This
        // survives rapid swipes, failed passes, stops and reloads. The writer
        // proceeds immediately; only a later request can use the finished plan.
        context.updateChatMetadata({ ...context.chatMetadata, [REPLACEMENT_PENDING_KEY]: {
            ...pending, repairAttemptedKey: inputKey, repairPolicyVersion: 7 } });
        if (typeof context.saveMetadata === 'function') await context.saveMetadata();
        else scheduleVerificationPersistence(currentContext());
        const latest = currentContext();
        if (analysisStopSequence !== stopSequence || latest.getCurrentChatId?.() !== context.getCurrentChatId?.()
            || latest.chatMetadata?.[REPLACEMENT_PENDING_KEY]?.repairAttemptedKey !== inputKey
            || !replacementPlanningDeferred(latest)) return loadState(latest.chatMetadata);
        renderAnalysisActivity('Preparing missing pre-reply context once · generation will not wait', true);
        return analyzeCampaignNow({ replacementRepair: true });
    }
    if (retryPlannerActive(context)) return analysisPromise;
    const messages = messagesFromChat(context.chat || []).slice(0, context.chatMetadata[REPLACEMENT_PENDING_KEY].messageCount);
    deferReplacementPlanning(context, messages, { preserveSelection: true });
    context = currentContext();
    const state = loadState(context.chatMetadata);
    const chatId = String(context.getCurrentChatId?.() || '');
    const inputKey = plotInputKey(chatId, messages, generationInputs(context, state));
    const packet = cachedGenerationContext(context.chatMetadata?.[GENERATION_CONTEXT_KEY], inputKey, chatId);
    const packetState = packet?.plannerState || state;
    const failedPlan = !hasPlannerConditions(packetState.causalContext) && /planner fallback/iu.test(packetState.lastReason);
    const legacyNotebook = packetState.plannerContract === 14 && packetState.preparedWorld?.writer === undefined;
    if (!failedPlan && !legacyNotebook && (packet?.selection.preparedUsable || packet?.selection.usable && hasPlannerConditions(packet.selection.causalContext))) return state;
    const pending = context.chatMetadata[REPLACEMENT_PENDING_KEY];
    if (pending.repairAttemptedKey === inputKey && pending.repairPolicyVersion === 6) {
        renderAnalysisActivity('Missing retry plan · automatic repair already attempted; Guide now can retry', false);
        return state;
    }
    // One bounded repair per pre-reply input, including a cached fallback.
    // Generation start/stop and chat load share this persisted attempt marker.
    // Policy 3 permits one retry with explicit status changes and nonblank
    // content updates. Persist before starting so reloads cannot form a loop.
    context.updateChatMetadata({ [REPLACEMENT_PENDING_KEY]: { ...pending, repairAttemptedKey: inputKey, repairPolicyVersion: 6 } });
    scheduleVerificationPersistence(context);
    renderAnalysisActivity('Repairing missing pre-reply plan once · generation will not wait', true);
    return analyzeNow({ force: true, messages, allowOneAssistantAppend: true });
}

function prepareGenerationGuide(state, type) {
    let context = currentContext();
    if (migrateCampaignReferences(context)) {
        context = currentContext();
        state = loadState(context.chatMetadata);
    }
    const chatId = String(context.getCurrentChatId?.() || '');
    const messages = messagesFromChat(context.chat || []);
    const replacement = type === 'swipe' || type === 'regenerate';
    const replacementMessages = generationRetrySource(messages, replacement);
    state = campaignWriterState(state, replacementMessages, context);
    const inputs = generationInputs(context, state);
    const inputKey = plotInputKey(chatId, replacementMessages, inputs);
    const candidatePacket = state.campaignPreparation?.workingPlan?.storyStructure ? null
        : cachedGenerationContext(context.chatMetadata?.[GENERATION_CONTEXT_KEY], inputKey, chatId);
    const savedPacket = state.plannerContract === 15 && candidatePacket?.plannerState?.plannerContract !== 15 ? null : candidatePacket;
    const legacyNotebook = savedPacket?.plannerState?.plannerContract === 14 && savedPacket.plannerState.preparedWorld?.writer === undefined;
    const incompatibleCampaign = savedPacket?.plannerState?.plannerContract === 15
        && !preparedReady(savedPacket.plannerState, replacementMessages, context, false, false, true);
    const archived = legacyNotebook || incompatibleCampaign
        ? { ...savedPacket, selection: { ...savedPacket.selection, preparedUsable: false } }
        : savedPacket?.plannerState?.plannerContract === 15
            ? { ...savedPacket, selection: { ...savedPacket.selection,
                horizonsOnly: !preparedReady(savedPacket.plannerState, replacementMessages, context, false, true, true) } } : savedPacket;
    const currentDirectionReady = plannerInputsMatch(state, replacementMessages, context) && isDirectionCurrent(state, replacementMessages, chatId);
    const currentGuidanceUsable = currentDirectionReady && isGuidanceUsable(state, replacementMessages, chatId);
    const refreshPlan = (state.plannerContract === 15 ? preparedReady(state, replacementMessages, context, false, false, true)
        : currentGuidanceUsable && hasPlannerConditions(state.causalContext)) && hasNewerPlannerState(state, archived);
    const reuseArchived = () => {
        // Reformat the saved selection with current policy and source excerpts;
        // never substitute post-response planner facts into a retry.
        const plotAnchor = buildPlotAnchor(replacementMessages, { state: archived.plannerState || {},
            stateCurrent: Boolean(archived.plannerState), bootstrap: bootstrapContext(context) });
        const payload = archived.plannerState ? buildPromptPayload(archived.plannerState, {
            ...archived.selection, plotAnchor, guidanceUsable: archived.selection.usable,
        }) : refreshGameMasterContract(archived.payload);
        const writerBudgetBlocked = archived.plannerState?.plannerContract === 15 && campaignPayloadBudget(
            archived.selection.preparedUsable ? archived.plannerState.campaignPreparation : null,
            campaignAuthorInstructions(archived.plannerState), { horizonsOnly: archived.selection.horizonsOnly }).blocked === true;
        generationGuideSelection = { ...archived.selection, writerBudgetBlocked, plotAnchor, chatId, inputKey, replacement, regeneration: replacement, payload, reused: true };
        renderInjectionActivity(writerBudgetBlocked ? 'Writer output blocked by quota · run Guide now to fit preparation; saved cards are intact'
            : retryPlannerActive(context) ? 'Cached context included · planner updating in background'
            : archived.selection.preparedUsable ? archived.selection.horizonsOnly
                ? 'Future possibilities ready · stale scene details withheld' : 'Cached conditional preparation ready'
            : archived.selection.usable && hasPlannerConditions(archived.selection.causalContext)
                ? 'Cached plot context ready' : 'Cached scene excerpts included · no current planner context');
    };
    if (!refreshPlan && (archived?.selection.preparedUsable || archived?.selection.usable && hasPlannerConditions(archived.selection.causalContext))) {
        reuseArchived();
        return;
    }
    // Legacy request archives cannot prove card/lore inputs. Reconstruct a
    // local anchor rather than reusing unverified or post-response facts.
    // New plans record the actual input dependencies. An older packet made
    // before a book loaded must not veto a later plan that used that book.
    // Legacy plans still need the conservative history check.
    const upgradeFallback = archived && !archived.selection.preparedUsable && !hasPlannerConditions(archived.selection.causalContext)
        && (preparedReady(state, replacementMessages, context, false, false, true) || currentGuidanceUsable && hasPlannerConditions(state.causalContext));
    // A newer completed plan for this same pre-reply source can refresh the
    // next request. The selection already held by an in-flight request stays frozen.
    // A rules/excerpts-only packet may gain an already-ready, source-aligned
    // plan without making any call.
    // Refresh old fallback formatting locally too, so reloads do not preserve
    // the former chopped-sentence anchor forever.
    if (archived && !refreshPlan && !upgradeFallback && archived.anchorVersion === PLOT_ANCHOR_VERSION) {
        reuseArchived();
        return;
    }
    const cache = buildGenerationPacket(state, replacementMessages, context, type, currentDirectionReady);
    const backgroundLinks = (cache.selection.campaignPreparation?.workingPlan?.storyStructure?.bridges?.length || 0)
        - (state.campaignPreparation?.workingPlan?.storyStructure?.bridges?.length || 0);
    generationGuideSelection = { ...cache.selection, payload: cache.payload };
    context.updateChatMetadata({ ...context.chatMetadata, [GENERATION_CONTEXT_KEY]: rememberGenerationContext(context.chatMetadata?.[GENERATION_CONTEXT_KEY], cache) });
    scheduleVerificationPersistence(context);
    if (cache.selection.writerBudgetBlocked) {
        renderInjectionActivity('Writer output blocked by quota · run Guide now to fit preparation; saved cards are intact');
        return;
    }
    if (archived) renderInjectionActivity(currentGuidanceUsable
        ? 'Ready planner context refreshed for this request · no new planner calls'
        : 'Cached scene excerpts refreshed locally · no new planner calls');
    else if (cache.selection.preparedUsable && !cache.selection.horizonsOnly && backgroundLinks > 0) {
        renderInjectionActivity(`Cards sent with a background link to ${backgroundLinks} saved future ${backgroundLinks === 1 ? 'chapter' : 'chapters'} · no planner call needed`
            + (preparedReady(state, replacementMessages, context) ? '' : ' · card, lorebook or notes changed since planning · review due'));
    }
    else renderInjectionActivity(cache.selection.preparedUsable ? cache.selection.horizonsOnly
        ? 'Future possibilities ready · stale scene details withheld'
        : preparedReady(state, replacementMessages, context) ? 'Plot preparation ready for this request'
            : 'Cards sent from the saved plan · card, lorebook or notes changed since planning · review due'
        : cache.payload ? 'Scene context ready · no current plot preparation'
            : 'No plot preparation available · story generation can continue');
}

function assistantTurnNumber(messages = []) {
    return messages.reduce((count, message) => count + (message?.is_user ? 0 : 1), 0);
}

function clearAutomaticReplyRepair() {
    if (replyRepairTimer) clearTimeout(replyRepairTimer);
    replyRepairTimer = null;
}

function scheduleAutomaticReplyRepair({ chatId = '', responseKey = '', reason = '' } = {}) {
    clearAutomaticReplyRepair();
    if (!chatId || !responseKey || replyRepairInFlight) return;
    replyRepairTimer = setTimeout(async () => {
        replyRepairTimer = null;
        if (replyRepairInFlight) return;

        const context = currentContext();
        const activeChatId = String(context.getCurrentChatId?.() || '');
        if (activeChatId !== String(chatId)) return;
        const messages = messagesFromChat(context.chat || []);
        const activeResponseKey = `${activeChatId}:${assistantTurnNumber(messages)}`;
        const verdict = classifyAssistantReply(messages);
        const state = loadState(context.chatMetadata);
        if (activeResponseKey !== responseKey
            || !verdict.unusable
            || state.replyRepair.attemptedResponseKey !== responseKey
            || !getSettings().enabled) return;

        // Make the one-shot marker durable before asking the host to mutate the
        // latest assistant turn. The in-memory metadata is authoritative, but
        // saving here also prevents a reload from losing the loop guard.
        try {
            await context.saveMetadata?.();
        } catch (error) {
            console.warn(`[${EXTENSION_ID}] Could not persist automatic reply repair marker`, error);
        }

        const currentContextAfterSave = currentContext();
        const currentChatAfterSave = String(currentContextAfterSave.getCurrentChatId?.() || '');
        const currentMessagesAfterSave = messagesFromChat(currentContextAfterSave.chat || []);
        const currentKeyAfterSave = `${currentChatAfterSave}:${assistantTurnNumber(currentMessagesAfterSave)}`;
        if (currentChatAfterSave !== String(chatId)
            || currentKeyAfterSave !== responseKey
            || !classifyAssistantReply(currentMessagesAfterSave).unusable
            || !getSettings().enabled) return;
        if (typeof Generate !== 'function') {
            console.warn(`[${EXTENSION_ID}] Automatic reply repair is unavailable because Generate() is not exposed by SillyTavern.`);
            return;
        }

        replyRepairInFlight = true;
        recordRuntimeStage('reply-repair-started', { responseKey, reason });
        try {
            await Generate('regenerate');
            recordRuntimeStage('reply-repair-finished', { responseKey, reason });
        } catch (error) {
            console.warn(`[${EXTENSION_ID}] Automatic reply repair failed; keeping the original response`, error);
            recordRuntimeStage('reply-repair-failed', { responseKey, reason, error: String(error?.message || error || '') });
        } finally {
            replyRepairInFlight = false;
        }
    }, 0);
}

function prepareAuthorContract(state, type = '') {
    // Kept as a compatibility seam for hosts/tests that call this lifecycle.
    // v48 issues no separate author contract and performs no AI call.
    return state;
}

function updatePrompt(state) {
    const context = currentContext();
    const s = getSettings();
    const preparedPayload = preparedGuidancePayload(context, activeGenerationType);
    const payload = preparedPayload ?? buildPromptPayload(state, {
        enabled: s.enabled, generationType: activeGenerationType, ...guideSelectionOptions(state, context),
    });
    const placement = resolveInjectionPlacement(s, extension_prompt_types, extension_prompt_roles);
    const managerApplied = context.mainApi === 'openai' && configurePromptManagerInjection(promptManager, s, payload);
    if (!managerApplied) clearPromptManagerInjection(promptManager);
    setExtensionPrompt(
        PROMPT_KEY,
        managerApplied ? '' : payload,
        managerApplied ? extension_prompt_types.NONE : placement.position,
        managerApplied ? 0 : placement.depth,
        Boolean(s.includeWorldInfo),
        placement.role,
    );
}

function preparedGuidancePayload(context, generationType) {
    if (!storyGenerationInProgress || !getSettings().enabled || !isStoryGeneration(generationType)) return null;
    const chatId = String(context.getCurrentChatId?.() || '');
    return generationGuideSelection?.chatId === chatId && typeof generationGuideSelection.payload === 'string'
        ? generationGuideSelection.payload : null;
}

function currentGuidancePayload(generationType = activeGenerationType) {
    const context = currentContext();
    const preparedPayload = preparedGuidancePayload(context, generationType);
    if (preparedPayload !== null) return preparedPayload;
    const state = loadState(context.chatMetadata);
    return buildPromptPayload(state, { enabled: getSettings().enabled, generationType, ...guideSelectionOptions(state, context) });
}

function reconcileStateWithContinuity(state, continuityState) {
    if (!Array.isArray(continuityState?.planningEvidence)) return { state, changed: false };
    const reconciled = reconcileContinuityThreads(state.continuityThreads, continuityState.planningEvidence);
    if (!reconciled.changed) return { state, changed: false };
    return { state: { ...state, continuityThreads: reconciled.threads }, changed: true };
}

function requestInjectionOptions() {
    const s = getSettings();
    return {
        role: s.injectionRole,
        depth: s.injectionPosition === 'at-depth' ? s.injectionDepth : 0,
        inlineLatestUser: s.injectionPosition === 'at-depth' && s.injectionRole === 'user' && s.injectionDepth === 1,
    };
}

function containsPlannerMarker(value) {
    return requestContainsMarker(value, INTERNAL_PLANNER_MARKER);
}

function verificationFingerprint(value) {
    const source = String(value || '');
    let hash = 2166136261;
    for (let index = 0; index < source.length; index++) {
        hash ^= source.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return `tf-${source.length}-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function scheduleVerificationPersistence(context) {
    if (typeof context.saveMetadata !== 'function') return;
    setTimeout(() => {
        void Promise.resolve(context.saveMetadata()).catch(error => {
            console.warn(`[${EXTENSION_ID}] Could not persist injection proof immediately; the next chat save will retry it.`, error);
        });
    }, 0);
}

function cacheProviderBoundVerification(verification) {
    if (!verification?.chatId || (verification?.injectionDecision !== 'skip' && !verification?.guidanceBlock)) return;
    const s = getSettings();
    s.lastProviderBoundVerification = verification;
    saveSettingsDebounced();
}

function cachedProviderBoundVerification(chatId) {
    const verification = getSettings().lastProviderBoundVerification;
    return verification?.runtimeVersion === RUNTIME_VERSION
        && verification?.chatId === String(chatId || '')
        && (verification?.injectionDecision === 'skip' || verification?.guidanceBlock) ? verification : null;
}

function newestProviderBoundVerification(chatId, ...candidates) {
    return candidates
        .filter(item => item?.runtimeVersion === RUNTIME_VERSION && item?.chatId === String(chatId || '') && (item?.injectionDecision === 'skip' || item?.guidanceBlock))
        .sort((left, right) => Number(right.requestedAt || 0) - Number(left.requestedAt || 0))[0] || null;
}

function rememberVerifiedRequest(payload, { provider = '', model = '' } = {}) {
    const guidanceBlock = extractTaleFairyContext(payload);
    if (!guidanceBlock) return;
    const context = currentContext();
    const messages = messagesFromChat(context.chat || []);
    const s = getSettings();
    const state = loadState(context.chatMetadata);
    const replacementGeneration = generationGuideSelection?.replacement === true;
    const sourceMessages = generationRetrySource(messages, replacementGeneration);
    const verification = {
        status: 'included',
        injectionDecision: 'inject',
        runtimeVersion: RUNTIME_VERSION,
        verificationId: verificationFingerprint(guidanceBlock),
        guidanceBlock,
        requestedAt: Date.now(),
        confirmedAt: 0,
        sourceMessageCount: messages.length,
        sourceFingerprint: fingerprintMessages(sourceMessages),
        responseMessageCount: 0,
        chatId: String(context.getCurrentChatId?.() || ''),
        provider: String(provider || ''),
        model: String(model || ''),
        position: s.injectionPosition,
        role: s.injectionRole,
        depth: s.injectionPosition === 'at-depth' ? s.injectionDepth : 0,
        guideCandidates: [],
        canonConstraints: generationGuideSelection?.canonConstraints || [],
        selectedGuideIndex: generationGuideSelection?.index || 0,
        replacementGeneration,
        reusedContext: generationGuideSelection?.reused === true,
        // Archive only facts actually eligible for this request, never stale
        // metadata that happened to coexist with the context framing.
        ...guidanceSnapshot(state, guideSelectionOptions(state, context)),
        directorSample: generationGuideSelection?.directorSample || sampleDirectorSignals(state.mode, state.plannerSeed),
        directorSeed: generationGuideSelection?.variationCue ?? state.plannerSeed,
        conductorDevelopmentId: '', conductorContract: null,
    };
    pendingRequestVerification = verification;
    state.lastRequestVerification = verification;
    context.updateChatMetadata(saveState(context.chatMetadata, state));
    cacheProviderBoundVerification(verification);
    renderBoard(state);
    // Do not make the provider request wait on SillyTavern's chat-save lock.
    // The in-memory metadata is already authoritative and will also be written
    // by the normal response save; this timer makes the proof durable sooner.
    scheduleVerificationPersistence(context);
}

function rememberSkippedRequest({ provider = '', model = '' } = {}) {
    const context = currentContext();
    const messages = messagesFromChat(context.chat || []);
    const state = loadState(context.chatMetadata);
    const replacementGeneration = generationGuideSelection?.replacement === true;
    const sourceMessages = generationRetrySource(messages, replacementGeneration);
    const verification = {
        status: 'included', injectionDecision: 'skip', runtimeVersion: RUNTIME_VERSION,
        verificationId: verificationFingerprint(`skip:${fingerprintMessages(messages)}`), guidanceBlock: '', requestedAt: Date.now(), confirmedAt: 0,
        sourceMessageCount: messages.length, sourceFingerprint: fingerprintMessages(sourceMessages), responseMessageCount: 0, chatId: String(context.getCurrentChatId?.() || ''),
        provider: String(provider || ''), model: String(model || ''), position: '', role: 'user', depth: 0,
        guideCandidates: [], canonConstraints: state.canonConstraints, selectedGuideIndex: 0,
        replacementGeneration,
        sceneProfile: generationGuideSelection?.sceneProfile || state.sceneProfile,
        causalContext: generationGuideSelection?.causalContext || state.causalContext,
        directorSample: generationGuideSelection?.directorSample || sampleDirectorSignals(state.mode, state.plannerSeed),
        directorSeed: generationGuideSelection?.variationCue ?? state.plannerSeed,
        conductorDevelopmentId: '', conductorContract: null,
    };
    pendingRequestVerification = verification;
    state.lastRequestVerification = verification;
    context.updateChatMetadata(saveState(context.chatMetadata, state));
    cacheProviderBoundVerification(verification);
    renderBoard(state);
    scheduleVerificationPersistence(context);
}

function reportNonBlockingInjectionFailure(message, error) {
    console.warn(`[${EXTENSION_ID}] ${message} Generation will continue without Tale Fairy blocking it.`, error);
    try { renderInjectionActivity(`${message} · generation continued`); }
    catch { /* Verification UI must never affect generation. */ }
}

function ensureChatCompletionRequestGuidance(eventData) {
    try {
        if (eventData?.dryRun || containsPlannerMarker(eventData?.chat) || !Array.isArray(eventData?.chat)) return;
        const payload = currentGuidancePayload(eventData?.type ?? activeGenerationType);
        const hasGuidance = payload.includes('<tale-fairy-context>');
        const inserted = ensureGuidanceInChat(eventData.chat, payload, requestInjectionOptions());
        if (!hasGuidance) return;
        if (inserted) renderInjectionActivity('Context added to draft request');
        if (!chatHasCurrentGuidance(eventData.chat, payload)) throw new Error('Current guidance was absent after chat insertion.');
    } catch (error) {
        reportNonBlockingInjectionFailure('Tale Fairy could not place guidance in the chat request', error);
    }
}

function ensureTextCompletionRequestGuidance(eventData) {
    try {
        if (eventData?.dryRun || containsPlannerMarker(eventData?.prompt) || typeof eventData?.prompt !== 'string') return;
        const payload = currentGuidancePayload(eventData?.type ?? activeGenerationType);
        const hasGuidance = payload.includes('<tale-fairy-context>');
        eventData.prompt = ensureGuidanceInText(eventData.prompt, payload);
        if (!hasGuidance) return;
        if (!textHasCurrentGuidance(eventData.prompt, payload)) throw new Error('Current guidance was absent after text insertion.');
        rememberVerifiedRequest(extractTaleFairyContext(eventData.prompt), { provider: currentContext().mainApi });
        recordRuntimeStage('final-text-payload');
        renderInjectionActivity('Context verified in outgoing text request');
    } catch (error) {
        reportNonBlockingInjectionFailure('Tale Fairy could not verify the final text payload', error);
    }
}

function ensureProviderChatRequestGuidance(generateData) {
    try {
        if (containsPlannerMarker(generateData) || !Array.isArray(generateData?.messages)) return;
        const payload = currentGuidancePayload(generateData?.type ?? activeGenerationType);
        const hasGuidance = payload.includes('<tale-fairy-context>');
        ensureGuidanceInChat(generateData.messages, payload, requestInjectionOptions());
        if (!hasGuidance) return;
        if (!chatHasCurrentGuidance(generateData.messages, payload)) throw new Error('Current guidance was absent after provider insertion.');
        rememberVerifiedRequest(extractTaleFairyContext(generateData), {
            provider: generateData.chat_completion_source,
            model: generateData.model,
        });
        recordRuntimeStage('final-provider-payload', { generationType: String(generateData.type || '') });
        renderInjectionActivity('Context verified in outgoing request');
    } catch (error) {
        reportNonBlockingInjectionFailure('Tale Fairy could not verify the final provider payload', error);
    }
}

function confirmReturnedReplyUsedGuidance() {
    const context = currentContext();
    const savedState = loadState(context.chatMetadata);
    const chatId = String(context.getCurrentChatId?.() || '');
    const pending = newestProviderBoundVerification(
        chatId,
        pendingRequestVerification,
        savedState.lastRequestVerification?.status === 'included' ? savedState.lastRequestVerification : null,
        cachedProviderBoundVerification(chatId)?.status === 'included' ? cachedProviderBoundVerification(chatId) : null,
    );
    if (!pending) return false;
    const messages = messagesFromChat(context.chat || []);
    if (!returnedReplyMatchesVerification(pending, messages, chatId)) return false;

    const state = savedState;
    state.lastRequestVerification = {
        ...pending,
        status: 'confirmed',
        confirmedAt: Date.now(),
        responseMessageCount: messages.length,
    };
    context.updateChatMetadata(saveState(context.chatMetadata, state));
    cacheProviderBoundVerification(state.lastRequestVerification);
    pendingRequestVerification = null;
    // Keep host reply completion synchronous. Waiting for a disk save here
    // delays scheduling and lets an older reply clear a newer swipe's packet.
    scheduleVerificationPersistence(context);
    renderBoard(state);
    renderInjectionActivity(pending.injectionDecision === 'skip'
        ? 'No Tale Fairy context was used for the returned reply'
        : pending.reusedContext
            ? 'Reused plot context confirmed · no new planner calls'
        : pending.guidanceBlock?.includes('<plot-anchor>')
            ? 'Plot-specific context confirmed in the story request'
        : pending.preparedContextIncluded
            ? 'Conditional preparation confirmed in returned reply'
        : pending.dynamicContextIncluded === false
            ? 'Context packet confirmed in returned reply; no world facts were included'
            : 'Causal context confirmed in returned reply');
    return true;
}

function commitCampaignPreparation(preparation, { stateFingerprint, evidenceKey, futureDecisions = [], reassessFuture = false } = {}) {
    const context = currentContext();
    const previous = loadState(context.chatMetadata);
    const messages = messagesFromChat(context.chat || []);
    const chatId = String(context.getCurrentChatId?.() || '');
    if (!getSettings().enabled || !validCampaignState(preparation)
        || preparation.revision !== nextPlanRevision(previous.campaignPreparation || emptyCampaign())
        || campaignFingerprint(previous.campaignPreparation || emptyCampaign()) !== stateFingerprint
        || !campaignUsable(preparation, { chatId, messages, fingerprint: campaignFingerprint,
            referenceHash: plotInputKey(chatId, [], generationInputs(context, previous)) })) return false;
    if (evidenceKey && messages.length === preparation.source.messageCount
        && readCampaignSnapshot().evidenceKey !== evidenceKey) return false;
    // Install only preparation. Accepted appends, user notes, pacing and request
    // verification belong to the current host, never the planner's old snapshot.
    const next = { ...previous, plannerContract: 15, campaignPreparation: preparation,
        legacyPreparedWorld: previous.canonBootstrapPending ? null : previous.legacyPreparedWorld || previous.preparedWorld,
        canonBootstrapPending: false,
        sourceChatId: chatId, sourceMessageCount: preparation.source.messageCount,
        lastAnalysisFingerprint: fingerprintMessages(messages.slice(0, preparation.source.messageCount)),
        lastAnalyzedAt: Date.now(), lastReason: 'Campaign preparation updated in one pass.' };
    const metadata = archiveReadyPlannerContexts(context.chatMetadata, [previous, next], context);
    const receipts = futureReceipts(metadata, { chatId, messages,
        referenceHash: preparation.source.referenceHash }, campaignFingerprint, true);
    for (const decision of futureDecisions) receipts.push({ ...decision, source: preparation.source });
    const futurePatch = { [FUTURE_RECEIPTS_KEY]: receipts.slice(-32),
        ...(reassessFuture ? { taleFairyFutureReassessment: { source: preparation.source } } : {}) };
    context.updateChatMetadata({ ...saveState(metadata, next), ...futurePatch });
    // Disk/UI work follows the synchronous compare-and-swap. It cannot change
    // whether the authoritative in-memory metadata was installed successfully.
    try { scheduleVerificationPersistence(context); updatePrompt(next); renderBoard(next); }
    catch (error) { console.warn(`[${EXTENSION_ID}] Campaign saved; display refresh failed.`, error); }
    return true;
}

async function persist(state, guard = {}) {
    const context = currentContext();
    const chat = messagesFromChat(context.chat || []);
    const chatId = String(context.getCurrentChatId?.() || '');
    const previous = loadState(context.chatMetadata);
    const inputsMatch = !guard.inputsKey || guard.inputsKey === plotInputKey(chatId, [], generationInputs(context, previous));
    const sourceCurrent = !guard.fingerprint || isAnalysisSourceCurrent(guard.fingerprint, guard.messageCount, chat, {
        allowOneUserAppend: guard.allowOneUserAppend, allowOneAssistantAppend: guard.allowOneAssistantAppend,
    });
    const appended = !guard.allowOneAssistantAppend && inputsMatch && unchangedSourcePrefix(guard, chat, fingerprintMessages);
    if ((guard.chatId && chatId !== guard.chatId)
        || !inputsMatch || (!sourceCurrent && !appended)
        || chat.length === 0) {
        throw new DOMException('The chat changed before Tale Fairy could save its analysis.', 'AbortError');
    }
    // Detached completion from an older same-source job must not supersede a
    // newer result just because both inspected the same number of messages.
    if (guard.startedAt && previous.preparedWorld?.source?.startedAt > guard.startedAt) return previous;
    if (!sourceCurrent) {
        // A delayed plan may refresh conditional preparation, never roll back
        // factual scene state, audits, scheduling or newer memory corrections.
        const incoming = state.preparedWorld;
        const newer = previous.preparedWorld?.source?.messageCount > guard.messageCount;
        state = !newer && incoming?.source?.fingerprint === guard.fingerprint
            ? { ...previous, preparedWorld: incoming, userNotes: state.userNotes,
                plannerContract: state.plannerContract === 14 ? 14 : previous.plannerContract,
                legacyPreparedWorld: previous.legacyPreparedWorld || state.legacyPreparedWorld }
            : previous;
    }
    if (state.preparedWorld?.compactions?.length) {
        const compacted = await finalizeNotebookCompactions(state.preparedWorld,
            payload => writeNotebookArchive(payload, { headers: getRequestHeaders(), hashFn: sha256 }));
        // Archive I/O can outlive this chat or a newer planner. Recheck every
        // source guard before replacing any active records in metadata.
        return persist({ ...state, preparedWorld: compacted }, guard);
    }
    const metadata = archiveReadyPlannerContexts(context.chatMetadata, [loadState(context.chatMetadata), state], context);
    context.updateChatMetadata(saveState(metadata, state));
    updatePrompt(state);
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
    return state;
}

function analysisModelOptions() {
    const s = getSettings();
    if (s.analysisSource === 'profile') {
        if (!s.analysisProfileId) throw new Error('Tale Fairy connection profile is not selected.');
        return { profileId: s.analysisProfileId };
    }
    if (s.analysisSource === 'openrouter' || s.analysisSource === 'direct') {
        const provider = s.analysisSource === 'openrouter' ? 'openrouter' : 'custom';
        const url = String(s.analysisUrl || (provider === 'openrouter' ? 'https://openrouter.ai/api/v1' : '')).trim();
        const model = String(s.analysisModel || '').trim();
        if (!url) throw new Error('Tale Fairy direct planner API URL is not configured.');
        if (!model) throw new Error('Tale Fairy direct planner model is not configured.');
        return { direct: true, provider, model, url, secretId: s.analysisSecretId };
    }
    return { active: true };
}

function plannerReasoningMode(profile = null) {
    return resolveReasoningMode(
        getSettings().analysisReasoningMode,
        profile,
        openai_setting_names,
        openai_settings,
        oai_settings?.reasoning_effort,
    );
}

function analysisErrorMessage(error) {
    const messages = [];
    let current = error;
    for (let depth = 0; current && depth < 4; depth++) {
        const message = String(current?.message || current).replace(/\s+/g, ' ').trim();
        if (message && !messages.includes(message)) messages.push(message);
        current = current?.cause;
    }
    return (messages.join(' → ') || 'Unknown planner failure').slice(0, 220);
}

function elapsedLabel(milliseconds) {
    const seconds = Math.max(0, Math.floor(Number(milliseconds) / 1000) || 0);
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return minutes ? `${minutes}m ${String(remainder).padStart(2, '0')}s` : `${seconds}s`;
}

function showCampaignPhase(label) {
    const work = campaignHostWork;
    if (!work || work.stopSequence !== analysisStopSequence
        || work.chatId !== String(currentContext().getCurrentChatId?.() || '')) return;
    showAnalysisPhase(label, work.runId, work.startedAt);
}

function renderCampaignAttempt() {
    const status = document.querySelector(`#${EXTENSION_ID}-settings [data-role="attempt-status"]`);
    if (!status) return;
    const context = currentContext();
    const active = campaignHostWork?.chatId === String(context.getCurrentChatId?.() || '')
        && campaignHostWork.stopSequence === analysisStopSequence;
    status.textContent = !active && attemptProblemDismissed(context.chatMetadata?.[PROBLEM_LOG_KEY], 'Current guide', context.chatMetadata?.[CAMPAIGN_ATTEMPT_KEY])
        ? 'Previous problem dismissed · saved preparation retained'
        : campaignAttemptSummary(context.chatMetadata?.[CAMPAIGN_ATTEMPT_KEY], active);
}

function savePlannerProblems(history) {
    const context = currentContext();
    if (!context.getCurrentChatId?.()) return;
    context.updateChatMetadata({ ...context.chatMetadata, [PROBLEM_LOG_KEY]: history });
    scheduleVerificationPersistence(currentContext());
}

function recordPlannerProblem(source, error) {
    const message = problemMessage(error), context = currentContext();
    const history = problemHistory(context.chatMetadata?.[PROBLEM_LOG_KEY]);
    const id = `${source}:${analysisRunId}:${sha256(message)}`;
    if (!history.seen.includes(id)) savePlannerProblems(appendProblem(history, { id, source, message }));
    renderPlannerProblems();
}

function renderPlannerProblems() {
    const metadata = currentContext().chatMetadata;
    let history = problemHistory(metadata?.[PROBLEM_LOG_KEY]);
    let changed = false;
    for (const [source, key] of [['Current guide', CAMPAIGN_ATTEMPT_KEY], ['Future outlook', FUTURE_ATTEMPT_KEY]]) {
        const problem = attemptProblem(source, metadata?.[key]);
        if (problem && !history.seen.includes(problem.id)) {
            history = appendProblem(history, problem);
            changed = true;
        }
    }
    if (changed) savePlannerProblems(history);
    const root = document.querySelector(`#${EXTENSION_ID}-settings`);
    const count = root?.querySelector('[data-role="problem-count"]');
    if (count) count.textContent = `Recent problems (${history.entries.length})`;
    const log = root?.querySelector('[data-role="problem-log"]');
    if (log) log.textContent = history.entries.length ? [...history.entries].reverse()
        .map(entry => `${new Date(entry.at).toLocaleString()} · ${entry.source}\n${entry.message}`).join('\n\n')
        : 'No problems recorded for this chat.';
    root?.querySelector('[data-action="clear-problems"]')?.toggleAttribute('disabled', !history.entries.length);
}

function clearPlannerProblems() {
    // Dismiss the display only. Keep attempt identity/status and live jobs so
    // clearing errors cannot trigger a duplicate request or lose recovery.
    savePlannerProblems(clearProblems(currentContext().chatMetadata?.[PROBLEM_LOG_KEY]));
    const serverRunning = document.querySelector(`#${EXTENSION_ID}-settings [data-action="guide"]`)?.disabled;
    if (!campaignHostWork && !analysisPromise && !serverRunning) renderAnalysisActivity('Problem log cleared · saved preparation retained', false);
    renderPlannerProblems();
    renderCampaignAttempt();
    renderFutureBoard();
}

function clearAnalysisPhase() {
    if (analysisPhaseTimer) clearInterval(analysisPhaseTimer);
    analysisPhaseTimer = null;
}

function renderInjectionActivity(message = injectionStatus) {
    injectionStatus = message;
    const status = document.querySelector(`#${EXTENSION_ID}-settings [data-role="injection-status"]`);
    if (status) status.textContent = message;
    // Never touch the planner timer or its Stop/Guide/Rebuild controls here.
}

function renderAnalysisActivity(message, running = false, preservePhase = false) {
    // A real server status supersedes the browser's elapsed preflight label.
    if (!preservePhase) clearAnalysisPhase();
    const root = document.querySelector(`#${EXTENSION_ID}-settings`);
    if (!root) return;
    const status = root.querySelector('[data-role="analysis-status"]');
    if (status) status.textContent = message;
    root.querySelector('[data-action="stop"]')?.toggleAttribute('disabled', !running && !futureHost?.pending);
    root.querySelector('[data-action="guide"]')?.toggleAttribute('disabled', running);
    root.querySelector('[data-action="rebuild"]')?.toggleAttribute('disabled', running);
}

function showAnalysisPhase(label, runId, startedAt) {
    clearAnalysisPhase();
    const update = () => {
        if (runId !== analysisRunId) {
            clearAnalysisPhase();
            return;
        }
        renderAnalysisActivity(`${label} · ${elapsedLabel(Date.now() - startedAt)}`, true, true);
    };
    update();
    analysisPhaseTimer = setInterval(update, 1000);
}

class PlannerBusyInAnotherTabError extends Error {
    constructor() {
        super('Planner is already active for this chat in another SillyTavern page.');
        this.name = 'PlannerBusyInAnotherTabError';
    }
}

async function withPlannerTabLock(chatId, task) {
    if (!chatId || typeof globalThis.navigator?.locks?.request !== 'function') return task();
    return globalThis.navigator.locks.request(`${EXTENSION_ID}:planner:${chatId}`, { mode: 'exclusive', ifAvailable: true }, lock => {
        if (!lock) throw new PlannerBusyInAnotherTabError();
        return task();
    });
}

function cancelRunningAnalysis(reason, status, options) {
    researchAbort?.abort(new DOMException(reason, 'AbortError'));
    if (!options?.preserveFuture) { futureHost?.stop(reason, options); futureHost = null; }
    campaignSession?.stop(reason, options);
    clearQueuedAnalysis();
    if (!analysisAbortController) return false;
    analysisRunId++;
    analysisAbortController.abort(new DOMException(reason, 'AbortError'));
    analysisAbortController = null;
    // Keep the aborted promise reachable until its request has actually
    // settled and released this page's Web Lock. A replacement analysis can
    // then await the real handoff instead of mistaking our own lock for one
    // held by another page.
    analysisRequestFingerprint = '';
    analysisRequestInputKey = '';
    if (status) renderAnalysisActivity(status, false);
    return true;
}

function clearQueuedAnalysis() {
    queuedAnalysisIntent = null;
}

function clearTranscriptRefresh() {
    if (transcriptRefreshTimer) clearTimeout(transcriptRefreshTimer);
    transcriptRefreshTimer = null;
}

function verificationMatchesTranscript(verification, messages, chatId) {
    if (!verification) return false;
    if (verification.sourceFingerprint) {
        return fingerprintMessages(messages) === verification.sourceFingerprint;
    }
    return isReplacementVerificationCurrent(verification, messages, chatId);
}

function invalidateChangedTranscriptVerification(context, messages) {
    const chatId = String(context.getCurrentChatId?.() || '');
    const state = loadState(context.chatMetadata);
    const verification = state.lastRequestVerification;
    const verificationStillMatches = verificationMatchesTranscript(verification, messages, chatId);
    if (verificationStillMatches && (!pendingRequestVerification || verificationMatchesTranscript(pendingRequestVerification, messages, chatId))) return state;

    pendingRequestVerification = null;
    if (state.lastRequestVerification) {
        state.lastRequestVerification = null;
        context.updateChatMetadata(saveState(context.chatMetadata, state));
    }
    const cached = getSettings().lastProviderBoundVerification;
    if (cached?.chatId === chatId) {
        delete getSettings().lastProviderBoundVerification;
        saveSettingsDebounced();
    }
    return state;
}

function scheduleTranscriptRefresh(reason, status = 'Refreshing…') {
    const context = currentContext();
    if (campaignMode(context)) {
        generationGuideSelection = null;
        updatePrompt(loadState(context.chatMetadata));
        return;
    }
    if (replacementPlanningDeferred(context)) return;
    const messages = messagesFromChat(context.chat || []);
    // Hosts can report the same transcript repeatedly during finalization.
    // Do not abort a useful planner (or discard its queued successor) for a
    // notification that has not changed its source.
    if (activeAnalysisIntent?.chatId === String(context.getCurrentChatId?.() || '')
        && analysisAbortController && !analysisAbortController.signal.aborted
        && isAnalysisSourceCurrent(analysisRequestFingerprint, activeAnalysisMessageCount, messages, { allowOneUserAppend: true })) return;
    if (runningSourceHasOnlyAppends(context)) {
        generationGuideSelection = null;
        void queueLatestAnalysis({ chatId: String(context.getCurrentChatId?.() || '') });
        return;
    }
    const hadRunningAnalysis = Boolean(analysisPromise);
    const chatId = String(context.getCurrentChatId?.() || '');
    generationRevision++;
    cancelRunningAnalysis(reason, status);
    if (hadRunningAnalysis) void cancelDetachedPlannerJobs(chatId);
    generationGuideSelection = null;
    const state = invalidateChangedTranscriptVerification(context, messages);
    updatePrompt(state);
    renderBoard(state);
    const archiveStillMatches = verificationMatchesTranscript(state.lastRequestVerification, messages, chatId);
    const stateStillMatches = isStateAligned(state, messages, chatId);
    if (archiveStillMatches || stateStillMatches) return;
    clearTranscriptRefresh();
    transcriptRefreshTimer = setTimeout(() => {
        transcriptRefreshTimer = null;
        const latestContext = currentContext();
        const chatId = String(latestContext.getCurrentChatId?.() || '');
        const latestMessages = messagesFromChat(latestContext.chat || []);
        if (!getSettings().enabled || !chatId || !latestMessages.length) return;
        renderAnalysisActivity('Checking the changed transcript…', true);
        void queueLatestAnalysis({ chatId });
    }, 0);
}

function drainQueuedAnalysis() {
    if (analysisPromise || !queuedAnalysisIntent) return;
    const intent = queuedAnalysisIntent;
    queuedAnalysisIntent = null;
    const context = currentContext();
    if (replacementPlanningDeferred(context)) return;
    const chatId = String(context.getCurrentChatId?.() || '');
    const messages = messagesFromChat(context.chat || []);
    if (!getSettings().enabled || !chatId || chatId !== intent.chatId || !messages.length) return;
    renderAnalysisActivity('Refreshing planner from latest turn…', true);
    void analyzeNow({
        ...intent,
        force: true,
        messages,
        allowOneUserAppend: true,
        // The retry repair's source allowance must not follow its queued
        // successor into a real continuation with a new accepted transcript.
        allowOneAssistantAppend: false,
    });
}

function queueLatestAnalysis(value = {}) {
    const context = currentContext();
    if (campaignMode(context)) return Promise.resolve(loadState(context.chatMetadata));
    if (replacementPlanningDeferred(context)) return analysisPromise;
    const intent = mergePlannerIntents(activeAnalysisIntent, {
        ...value,
        chatId: value.chatId || String(context.getCurrentChatId?.() || ''),
    });
    if (analysisPromise) {
        queuedAnalysisIntent = queuedAnalysisIntent
            ? mergePlannerIntents(queuedAnalysisIntent, intent)
            : intent;
        renderAnalysisActivity('Planner active · latest turn queued', true);
        return analysisPromise;
    }
    queuedAnalysisIntent = intent;
    drainQueuedAnalysis();
    return analysisPromise;
}

function cancelAnalysisRetry({ resetAttempt = true } = {}) {
    if (analysisRetryTimer) clearTimeout(analysisRetryTimer);
    analysisRetryTimer = null;
    if (resetAttempt) analysisRetryAttempt = 0;
}

function scheduleAnalysisRetry(error, options, chatId) {
    cancelAnalysisRetry({ resetAttempt: false });
    const attempt = ++analysisRetryAttempt;
    const delay = plannerRetryDelay(attempt);
    const stopSequence = analysisStopSequence;
    const seconds = Math.max(1, Math.round(delay / 1000));
    const status = `Connection interrupted · retrying in ${seconds}s (attempt ${attempt})`;
    renderAnalysisActivity(status, false);
    analysisRetryTimer = setTimeout(() => {
        analysisRetryTimer = null;
        const context = currentContext();
        if (!getSettings().enabled
            || analysisStopSequence !== stopSequence
            || String(context.getCurrentChatId?.() || '') !== chatId) return;
        const currentMessages = messagesFromChat(context.chat || []);
        const messages = options.allowOneAssistantAppend
            ? generationRetrySource(currentMessages, true)
            : currentMessages;
        if (!messages.length) return;
        renderAnalysisActivity(`Retrying planner · attempt ${attempt}`, true);
        void analyzeNow({
            ...options,
            force: true,
            messages,
            allowOneUserAppend: true,
            allowStaleContinuity: true,
            retryAttempt: attempt,
        });
    }, delay);
    console.warn(`[${EXTENSION_ID}] planner request failed; ${status.toLowerCase()}`, error);
    return status;
}

function interruptAnalysis(reason, status, options) {
    generationGuideSelection = null;
    clearTranscriptRefresh();
    analysisStopSequence++;
    generationRevision++;
    clearQueuedAnalysis();
    cancelAnalysisRetry();
    if (!cancelRunningAnalysis(reason, status, options)) {
        renderAnalysisActivity(status, false);
    }
}

function stopAnalysis() {
    const context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    clearPlannerPending(plannerStorage(), chatId);
    const attempt = readCampaignSnapshot().attempt;
    const futureAttempt = context.chatMetadata?.[FUTURE_ATTEMPT_KEY];
    if (futureAttempt) {
        const stopped = { ...futureAttempt, status: 'stopped' };
        context.updateChatMetadata({ ...context.chatMetadata, [FUTURE_ATTEMPT_KEY]: stopped });
        try { plannerStorage()?.setItem(`${FUTURE_ATTEMPT_KEY}:${chatId}`, JSON.stringify(stopped)); } catch { /* metadata fallback */ }
        void context.saveMetadata?.();
    }
    if (campaignMode() && attempt?.runKey) void saveCampaignAttempt({ ...attempt, status: 'stopped', finishedAt: Date.now() });
    interruptAnalysis('Tale Fairy analysis stopped by the user.', 'Stopped');
    void cancelDetachedPlannerJobs(chatId);
}

function plannerStorage() {
    try {
        return globalThis.localStorage;
    } catch {
        return null;
    }
}

function parseAnalysisResponse(value, prompt = '') {
    try {
        const rawResult = value && typeof value === 'object' && !Array.isArray(value) && ([2, 8, 9, 10, 11, 12, 13, 14].includes(value.contract_version) || value.scene)
            ? value
            : extractJson(completionText(value));
        const result = normalizeAnalysisActorUpdates(normalizeAnalysisDiagnostics(abstractIncrementalVisibleBranches(rawResult)));
        const validation = validateAnalysisResult(result);
        if (!validation.valid) {
            const validationErrors = validation.errors.slice(0, 16);
            throw new AnalysisValidationError(`Planner violated its strict output contract: ${validationErrors.join('; ')}.`, validationErrors);
        }
        const alignmentErrors = transcriptHeadAlignmentErrors(result, prompt);
        if (alignmentErrors.length) {
            throw new AnalysisValidationError(`Planner analyzed stale transcript state: ${alignmentErrors.join('; ')}.`, alignmentErrors);
        }
        return result;
    } catch (error) {
        if (error instanceof AnalysisValidationError) throw error;
        throw new AnalysisValidationError(`Planner did not return valid JSON: ${error?.message || error}.`);
    }
}

async function acknowledgeDetachedPlannerJob(id) {
    if (!id || !detachedPlannerEnabled) return;
    await plannerServerApi(`/planner-jobs/${encodeURIComponent(id)}/ack`, { method: 'POST', body: '{}' });
}

async function detachedPlannerJobs(chatId = '') {
    if (!await detachedPlannerReady) return [];
    const query = chatId ? `?chatId=${encodeURIComponent(chatId)}` : '';
    const payload = await plannerServerApi(`/planner-jobs${query}`);
    return Array.isArray(payload.jobs) ? payload.jobs : [];
}

async function acknowledgeDetachedPlannerRun(runKey, chatId = '') {
    if (!runKey || !detachedPlannerEnabled) return;
    let ids = [...(detachedPlannerJobIds.get(runKey) || [])];
    try {
        const jobs = await detachedPlannerJobs(chatId);
        ids.push(...jobs.filter(job => job.runKey === runKey).map(job => job.id));
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Could not list completed planner jobs for acknowledgement`, error);
    }
    ids = [...new Set(ids)];
    await Promise.allSettled(ids.map(acknowledgeDetachedPlannerJob));
    detachedPlannerJobIds.delete(runKey);
}

async function cancelDetachedPlannerJobs(chatId, { preserveFuture = false } = {}) {
    if (!chatId || !detachedPlannerEnabled) return;
    const runId = analysisRunId;
    const stopSequence = analysisStopSequence;
    const futureRunKey = currentContext().chatMetadata?.[FUTURE_ATTEMPT_KEY]?.runKey;
    try {
        const jobs = await detachedPlannerJobs(chatId);
        // A slow listing from a previous swipe must not cancel the planner
        // that has since resumed for a new turn (or a newer stop request).
        if (runId !== analysisRunId || stopSequence !== analysisStopSequence) return;
        const latestFutureRunKey = currentContext().chatMetadata?.[FUTURE_ATTEMPT_KEY]?.runKey;
        await Promise.allSettled(jobs.filter(job => !preserveFuture || job.meta?.campaign?.kind !== 'future')
            // Manual future work does not advance the current planner's run id.
            // A slow Stop must not cancel a future reservation started later.
            .filter(job => job.meta?.campaign?.kind !== 'future' || !latestFutureRunKey
                || latestFutureRunKey === futureRunKey || job.runKey !== latestFutureRunKey)
            .filter(job => ['queued', 'processing', 'retry_wait'].includes(job.status) || job.meta?.campaign && job.status === 'complete')
            .map(job => plannerServerApi(`/planner-jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE', body: '{}' })));
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Could not cancel detached planner jobs`, error);
    }
}

function recoverDetachedCampaignJobs(options = {}) {
    // A Guide click must await an in-flight collector's actual result, not
    // mistake the collector itself for a live provider job and drop the click.
    if (detachedCampaignRecovery) return detachedCampaignRecovery;
    const work = collectDetachedCampaignJobs(options);
    detachedCampaignRecovery = work;
    return work.finally(() => {
        if (detachedCampaignRecovery === work) detachedCampaignRecovery = null;
    });
}

async function collectDetachedCampaignJobs({ duringPreflight = false } = {}) {
    if (detachedPlannerRecovering) return { active: true, recovered: false };
    if (!getSettings().enabled) return { active: false, recovered: false };
    if (campaignSession?.pending || campaignHostWork && !duringPreflight) return { active: true, recovered: false };
    await detachedPlannerReady;
    if (!detachedCampaignEnabled) return { active: false, recovered: false };
    if (detachedPlannerRecovering || campaignSession?.pending || campaignHostWork && !duringPreflight) return { active: true, recovered: false };
    const chatId = String(currentContext().getCurrentChatId?.() || '');
    if (!chatId) return { active: false, recovered: false };
    const stopSequence = analysisStopSequence;
    const stillHere = () => stopSequence === analysisStopSequence && getSettings().enabled
        && chatId === String(currentContext().getCurrentChatId?.() || '');
    detachedPlannerRecovering = true;
    try {
        const jobs = await detachedPlannerJobs(chatId);
        for (const job of jobs.filter(item => item.meta?.campaign && item.meta.campaign.kind !== 'future')) {
            if (!stillHere()) return { active: false, recovered: false };
            const latest = readCampaignSnapshot();
            if (!campaignJobMatches(job, latest, campaignFingerprint)) {
                if (['queued', 'processing', 'retry_wait'].includes(job.status)) {
                    await plannerServerApi(`/planner-jobs/${encodeURIComponent(job.id)}`, { method: 'DELETE', body: '{}' });
                }
                await acknowledgeDetachedPlannerJob(job.id);
                continue;
            }
            if (['queued', 'processing', 'retry_wait'].includes(job.status)) {
                renderAnalysisActivity(serverPlannerProgress(job), true);
                return { active: true, recovered: false };
            }
            const result = job.status === 'complete' ? await recoverCampaignJob(job, {
                read: () => ({ ...readCampaignSnapshot(), enabled: stillHere() }), fingerprint: campaignFingerprint,
                runPass: ownedPass, commit: commitCampaignPreparation,
            }) : { accepted: false, error: job.error || 'Server planning did not complete.' };
            if (!stillHere()) return { active: false, recovered: false };
            const attempt = readCampaignSnapshot().attempt;
            if (attempt?.runKey === job.runKey && attempt.status !== 'stopped') {
                await saveCampaignAttempt({ ...attempt, status: result.accepted ? 'complete' : job.status === 'cancelled' ? 'stopped' : 'failed',
                    serverAttempts: job.attempts, finishedAt: Date.now(), durationMs: Date.now() - attempt.at,
                    error: result.error || '', skipped: result.skipped || '' });
            }
            await acknowledgeDetachedPlannerJob(job.id);
            if (stillHere()) renderAnalysisActivity(result.accepted ? 'Server preparation recovered and saved'
                : `Previous preparation retained · ${result.error || result.skipped}`, false);
            return { active: false, recovered: true, state: loadState(currentContext().chatMetadata) };
        }
        return { active: false, recovered: false };
    } catch (error) {
        // An unavailable status endpoint is not permission to duplicate an
        // uncertain server request. Retry collection on the next browser poll.
        if (stillHere()) {
            recordPlannerProblem('Server recovery', error);
            renderAnalysisActivity(`Server recovery unavailable · ${error.message}`, false);
        }
        return { active: true, recovered: false };
    } finally {
        detachedPlannerRecovering = false;
    }
}

async function recoverDetachedPlannerJobs() {
    if (campaignMode()) {
        if (getSettings().futureEnabled === true) void getFutureHost().recover();
        return recoverDetachedCampaignJobs();
    }
    if (detachedPlannerRecovering || analysisPromise || !getSettings().enabled) return { active: false, recovered: false };
    const context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    if (!chatId) return { active: false, recovered: false };
    const stopSequence = analysisStopSequence;
    detachedPlannerRecovering = true;
    try {
        const chat = messagesFromChat(context.chat || []);
        const jobs = await detachedPlannerJobs(chatId);
        let active = false;
        let invalid = null;
        for (const job of jobs) {
            if (analysisStopSequence !== stopSequence) return { active: false, recovered: false };
            const meta = job.meta || {};
            // Deferred retries may recover only their pre-reply repair, never
            // an ahead plan whose source includes the discarded response.
            if (replacementPlanningDeferred(currentContext()) && !retryPlannerSourceMatches(currentContext(), meta)) continue;
            const detachedInputsMatch = meta.analysisSelection?.plotInputsKey === plotInputKey(chatId, [], generationInputs(currentContext(), loadState(currentContext().chatMetadata)));
            const sourceAppended = !meta.allowOneAssistantAppend && detachedInputsMatch && unchangedSourcePrefix(meta, chat, fingerprintMessages);
            const sourceCurrent = isAnalysisSourceCurrent(meta.fingerprint, meta.messageCount, chat, {
                allowOneUserAppend: Boolean(meta.allowOneUserAppend),
                allowOneAssistantAppend: Boolean(meta.allowOneAssistantAppend),
            });
            if (job.status === 'queued' || job.status === 'processing') {
                if (sourceCurrent || sourceAppended) active = true;
                continue;
            }
            if (job.status === 'error' || job.status === 'cancelled' || (!sourceCurrent && !sourceAppended) || (meta.analysisSelection?.plotInputsKey && !detachedInputsMatch)) {
                await acknowledgeDetachedPlannerJob(job.id).catch(() => {});
                continue;
            }
            if (job.status !== 'complete' || !job.text) continue;
            let result;
            try {
                result = parseAnalysisResponse(job.text, alignmentPromptFromMeta(meta));
            } catch (error) {
                await acknowledgeDetachedPlannerJob(job.id).catch(() => {});
                console.warn(`[${EXTENSION_ID}] A retained planner result was invalid`, error);
                // A different attempt may already be valid or still running.
                // Never let an earlier invalid response overwrite its result.
                invalid ||= { job, meta, error };
                continue;
            }
            const current = meta.rebuild ? rebuildState(loadState(currentContext().chatMetadata)) : alignRetainedStateToTranscript(loadState(currentContext().chatMetadata), chat.slice(0, Number(meta.messageCount) || chat.length));
            current.mode = meta.mode || getSettings().mode;
            if (!preparedReady(current, chat.slice(0, meta.messageCount), currentContext(), true)) current.preparedWorld = defaultPreparedWorld();
            let next = applyAnalysis(current, result, chat.slice(0, Number(meta.messageCount) || chat.length));
            next = applyPlannerAuthorLayer(next, {
                turnCount: assistantTurnNumber(chat.slice(0, Number(meta.messageCount) || chat.length)),
                fingerprint: String(meta.fingerprint || ''),
                seedRequiredDevelopment: !meta.rebuild,
                fullReview: meta.fullContextPass === true && [8, 9, 12, 14].includes(result.contract_version),
                manualCompleted: true,
                messages: chat.slice(0, Number(meta.messageCount) || chat.length),
            });
            next.summaryEvidence = { ...(meta.summaryEvidence || {}), scannedAt: Date.now() };
            next.continuityRevisionUsed = Number(meta.continuityRevision || 0);
            next.continuityMessageSignature = String(meta.continuityMessageSignature || '');
            next.continuityCoverageThrough = Number(meta.continuityCoverageThrough ?? -1);
            if (!meta.allowOneAssistantAppend) next = reconcileStateWithContinuity(next, optionalContinuityContext(context, true)).state;
            next.plannerSeed = Number(meta.plannerSeed) || 0;
            next.sourceChatId = chatId;
            next.analysisModel = meta.analysisSelection || {};
            const submittedNote = normalizeUserNote(meta.userNote);
            const resolvedNote = resolveUserNote(result, submittedNote);
            if (resolvedNote) {
                next.userNotes = [...next.userNotes, { ...resolvedNote, at: Date.now() }];
                bindResolvedNoteInputProof(next, current);
            }
            next.noteNeedsClarification = Boolean(submittedNote && !resolvedNote);
            if (result.prepared) next.preparedWorld = stampPreparedWorld(next.preparedWorld, {
                startedAt: meta.startedAt,
                chatId, fingerprint: meta.fingerprint, messageCount: meta.messageCount, inputsKey: next.analysisModel.plotInputsKey,
            });
            next = await persist(next, {
                inputsKey: meta.analysisSelection?.plotInputsKey,
                startedAt: meta.startedAt,
                chatId,
                fingerprint: meta.fingerprint,
                messageCount: meta.messageCount,
                allowOneUserAppend: Boolean(meta.allowOneUserAppend),
                allowOneAssistantAppend: Boolean(meta.allowOneAssistantAppend),
            });
            await acknowledgeDetachedPlannerRun(job.runKey, chatId);
            clearPlannerPending(plannerStorage(), chatId);
            lastAnalysisError = '';
            renderBoard(next);
            renderAnalysisActivity(result._taleFairyRecovery
                ? 'Guidance ready · incomplete or oversized parts omitted'
                : 'Recovered planner result completed while this page was unavailable', false);
            return { active: false, recovered: true, state: next };
        }
        if (active) {
            renderAnalysisActivity('Planner continuing on the SillyTavern server', true);
            return { active: true, recovered: false };
        }
        if (invalid) {
            const latestContext = currentContext();
            const latestChat = messagesFromChat(latestContext.chat || []);
            const { job, meta, error } = invalid;
            const repairSource = meta.allowOneAssistantAppend ? chat.slice(0, meta.messageCount) : chat;
            const fingerprint = fingerprintMessages(repairSource);
            const sourceMatches = messages => isAnalysisSourceCurrent(fingerprint, repairSource.length, messages, { allowOneAssistantAppend: Boolean(meta.allowOneAssistantAppend) });
            if (!getSettings().enabled || analysisStopSequence !== stopSequence || analysisPromise
                || String(latestContext.getCurrentChatId?.() || '') !== chatId
                || !sourceMatches(latestChat)) return { active: false, recovered: false };
            await acknowledgeDetachedPlannerRun(job.runKey, chatId);
            if (!getSettings().enabled || analysisStopSequence !== stopSequence || analysisPromise
                || String(currentContext().getCurrentChatId?.() || '') !== chatId
                || !sourceMatches(messagesFromChat(currentContext().chat || []))) return { active: false, recovered: false };
            const retained = loadState(latestContext.chatMetadata);
            if (!meta.userNote && !meta.rebuild && canRetainSuccessfulPlan(retained, {
                chatId, fingerprint, messageCount: repairSource.length,
                inputsKey: plotInputKey(chatId, [], generationInputs(latestContext, retained)),
            })) {
                clearPlannerFailed(plannerStorage(), chatId);
                clearPlannerPending(plannerStorage(), chatId);
                lastAnalysisError = analysisErrorMessage(error);
                renderBoard(retained);
                renderAnalysisActivity('Current good plan retained · recovered refresh failed', false);
                return { active: false, recovered: true, retained: true, state: retained };
            }
            const fallback = createSafetyFallbackState(alignRetainedStateToTranscript(retained, repairSource), {
                transcriptHead: repairSource.length === Number(meta.messageCount) ? meta.transcriptHead : null,
                messages: repairSource, chatId, fingerprint, turnCount: assistantTurnNumber(repairSource),
                seed: Number(meta.plannerSeed) || randomVariationNonce(), reason: analysisErrorMessage(error),
            });
            await persist(fallback, { chatId, fingerprint, messageCount: repairSource.length, allowOneAssistantAppend: Boolean(meta.allowOneAssistantAppend) });
            clearPlannerFailed(plannerStorage(), chatId);
            clearPlannerPending(plannerStorage(), chatId);
            renderBoard(fallback);
            renderAnalysisActivity('Safety fallback ready · retained planner result was unusable', false);
            return { active: false, recovered: true, fallback: true, state: fallback };
        }
        return { active, recovered: false };
    } catch (error) {
        console.warn(`[${EXTENSION_ID}] Detached planner recovery check failed`, error);
        return { active: false, recovered: false };
    } finally {
        detachedPlannerRecovering = false;
    }
}

async function negotiatePlannerOutput(run, modes, label, signal, cacheKey = '', { retryInvalidOutput = false } = {}) {
    return negotiateOutputModes({
        run,
        modes,
        signal,
        cache: plannerOutputModeCache,
        cacheKey,
        canFallback: error => (retryInvalidOutput && error instanceof AnalysisValidationError) || isUnsupportedStructuredOutputError(error),
        onFallback: (error, mode, nextMode) => {
            console.warn(`[${EXTENSION_ID}] ${label} returned unusable ${mode} output; retrying with ${nextMode} compatibility`, error);
        },
    });
}

function waitForAbortable(promise, signal) {
    if (!signal) return promise;
    if (signal.aborted) return Promise.reject(signal.reason);
    let onAbort;
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            onAbort = () => reject(signal.reason);
            signal.addEventListener('abort', onAbort, { once: true });
        }),
    ]).finally(() => signal.removeEventListener('abort', onAbort));
}

function isUnsupportedTemperatureError(error) {
    let serialized = '';
    try { serialized = JSON.stringify(error); } catch { /* best effort */ }
    const text = [error?.message, error?.error?.message, error?.cause?.message, serialized, String(error || '')]
        .filter(Boolean)
        .join('\n');
    return /(?:unsupported parameter.{0,160}temperature|temperature.{0,160}(?:not supported|unsupported|out of range|must be|less than|greater than|between|maximum|at most|invalid))/is.test(text);
}

async function retryWithoutUnsupportedTemperature(run, disableSampling) {
    try {
        return await run();
    } catch (error) {
        if (!isUnsupportedTemperatureError(error)) throw error;
        disableSampling();
        console.warn(`[${EXTENSION_ID}] planner model rejected temperature; retrying with provider-default sampling`);
        return await run();
    }
}

function plannerTemperaturePayload(temperature, samplingEnabled) {
    return samplingEnabled ? { temperature: normalizePlannerTemperature(temperature) } : {};
}

function isolatePlannerGenerationData(generateData, reasoningMode, temperature = plannerTemperature(), samplingEnabled = true, outputMode = PLANNER_OUTPUT_MODE.JSON_SCHEMA, responseTokens = INCREMENTAL_RESPONSE_TOKENS, capacity = null) {
    if (!generateData || typeof generateData !== 'object') return;
    const reasoning = buildReasoningRequest({
        mode: reasoningMode,
        source: generateData.chat_completion_source,
        model: generateData.model,
        url: generateData.custom_url || generateData.reverse_proxy,
    });
    const visibleOutput = responseTokens;
    responseTokens = plannerOutputTokenBudget(responseTokens, reasoning.payload.reasoning_effort || reasoningMode);
    if (capacity) responseTokens = plannerOutputCapacity(responseTokens, capacity.inputTokens, visibleOutput, capacity.contextLimit);
    generateData.stream = false;
    generateData.n = 1;
    if (samplingEnabled) {
        generateData.temperature = normalizePlannerTemperature(temperature);
        generateData.top_p = 1;
        generateData.frequency_penalty = 0;
        generateData.presence_penalty = 0;
        generateData.repetition_penalty = 1;
    } else {
        for (const key of ['temperature', 'top_p', 'topP', 'frequency_penalty', 'frequencyPenalty', 'presence_penalty', 'presencePenalty', 'repetition_penalty']) delete generateData[key];
    }
    generateData.custom_prompt_post_processing = '';
    const responseLengthKeys = ['max_tokens', 'max_completion_tokens', 'max_length', 'max_new_tokens', 'max_output_tokens', 'maxOutputTokens', 'n_predict'];
    let responseLengthSet = false;
    for (const key of responseLengthKeys) {
        if (!Object.hasOwn(generateData, key)) continue;
        generateData[key] = responseTokens;
        responseLengthSet = true;
    }
    if (!responseLengthSet && Array.isArray(generateData.messages)) generateData.max_tokens = responseTokens;
    Object.assign(generateData, reasoning.payload);
    // SDK-backed forks have already converted the active preset before this
    // hook. Rebuild provider controls from this planner's explicit settings.
    if (Object.hasOwn(generateData, 'providerOptions')) generateData.providerOptions = {};
    // generateRaw starts from the active SillyTavern preset. A provider-level
    // response_format can therefore survive even when Tale Fairy retries in
    // prompt-only mode unless it is removed from the final request object.
    if (outputMode === PLANNER_OUTPUT_MODE.PROMPT_ONLY) stripStructuredOutputControls(generateData);
    for (const key of ['stop', 'stopSequences', 'toolChoice', 'stopping_strings', 'logit_bias', 'tools', 'tool_choice', 'enable_web_search', 'request_images', 'request_image_resolution', 'request_image_aspect_ratio']) {
        delete generateData[key];
    }
}

function normalizeUserNote(note) {
    if (!note) return null;
    if (typeof note === 'string') {
        const match = note.match(/^\[(suggest|correct|establish|forbid)\]\s*(.*)$/is);
        const text = String(match?.[2] || note).trim();
        return text ? { ...(match ? { kind: match[1].toLowerCase() } : {}), text } : null;
    }
    const kind = ['suggest', 'correct', 'establish', 'forbid'].includes(note.kind) ? note.kind : null;
    const text = String(note.text || '').trim();
    return text ? { ...(kind ? { kind } : {}), text } : null;
}

function noteInstruction(note) {
    if (!note) return '';
    return note.kind
        ? `[LEGACY USER NOTE - apply as ${note.kind}] ${note.text}`
        : `[AI-ASSISTED USER NOTE - classify and apply appropriately] ${note.text}`;
}

function resolveUserNote(result, submittedNote) {
    if (!submittedNote) return null;
    if (submittedNote.kind) return submittedNote;
    const resolution = result?.note_resolution;
    if (!resolution || !['suggest', 'correct', 'establish', 'forbid'].includes(resolution.kind)) return null;
    return { kind: resolution.kind, text: submittedNote.text };
}

async function persistClarifiedNote(text, kind) {
    const context = currentContext();
    const state = loadState(context.chatMetadata);
    const note = normalizeUserNote({ kind, text });
    if (!note) return state;
    state.userNotes = [...state.userNotes, { ...note, at: Date.now() }];
    state.noteNeedsClarification = false;
    const chat = messagesFromChat(context.chat || []);
    await persist(state, {
        chatId: String(context.getCurrentChatId?.() || ''),
        fingerprint: fingerprintMessages(chat),
        messageCount: chat.length,
    });
    renderBoard(state);
    renderAnalysisActivity('Instruction saved', false);
    return state;
}

function rebuildState(previous = loadState(currentContext().chatMetadata)) {
    return { ...defaultState(), pacing: previous.pacing, userNotes: previous.userNotes,
        campaignInstructions: previous.campaignInstructions };
}

function rebuildPendingState(context = currentContext()) {
    const pending = rebuildState(loadState(context.chatMetadata));
    pending.canonBootstrapPending = true;
    pending.sourceChatId = String(context.getCurrentChatId?.() || '');
    pending.lastReason = 'Full Rebuild requested; no replacement planner result has been saved yet.';
    return pending;
}

async function persistRebuildPending(context = currentContext()) {
    const pending = rebuildPendingState(context);
    // This replaces only Tale Fairy's state, retaining user notes and pacing,
    // not generated guide content, while making the requested fresh preparation
    // durable across reloads, navigation, and an interrupted model request.
    context.updateChatMetadata(saveState(clearState(context.chatMetadata), pending), true);
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
    return pending;
}

async function preparePlannerContext(prompt, system, schema, options) {
    if (!/tale_fairy_(?:story_director|future_chapters)_/.test(schema.name)) return prompt;
    const model = analysisModelOptions();
    const profile = model.profileId ? ConnectionManagerRequestService.getProfile(model.profileId) : null;
    const preset = profile?.preset ? openai_settings?.[openai_setting_names?.[profile.preset]] : null;
    const context = currentContext();
    const providerContext = model.active
        ? context.chatCompletionSettings?.openai_max_context || context.maxContext
        : profile?.openai_max_context || preset?.openai_max_context;
    const counter = model.active && typeof context.getTokenCountAsync === 'function' ? context.getTokenCountAsync.bind(context) : null;
    const contextLimit = plannerContextLimit(getSettings().plannerContextTokens, providerContext);
    return chunkPlannerContext({ ...options, prompt, system, schema,
        contextLimit,
        plannerMarker: INTERNAL_PLANNER_MARKER,
        // Keep a useful reading input even at High reasoning in a small
        // window; the transport clamps its shared thinking/answer allowance
        // to the remaining space, just as for the final planning call.
        readingOutputTokens: tokens => Math.max(tokens, Math.min(plannerOutputTokenBudget(tokens, plannerReasoningMode(profile)), Math.floor((contextLimit - 512) / 2))),
        measure: (body, instructions, contract) => waitForAbortable(measureStoryInput(body, instructions, contract, counter), options.signal) });
}

async function requestAnalysisOnce(prompt, externalSignal, detachedMeta = null, requestSpec = {}) {
    const controller = new AbortController();
    const forwardAbort = () => controller.abort(externalSignal?.reason || new DOMException('Tale Fairy analysis stopped.', 'AbortError'));
    if (externalSignal?.aborted) forwardAbort();
    else externalSignal?.addEventListener('abort', forwardAbort, { once: true });
    try {
        controller.signal.throwIfAborted();
        requestSpec.onProgress?.('Checking planner connection and input');
        await waitForAbortable(detachedPlannerReady, controller.signal);
        controller.signal.throwIfAborted();
        const systemPrompt = requestSpec.systemPrompt || PLANNER_SYSTEM_PROMPT;
        const schema = requestSpec.schema || ANALYSIS_SCHEMA;
        const responseTokens = Math.max(128, Number(requestSpec.responseTokens) || INCREMENTAL_RESPONSE_TOKENS);
        const responseParser = requestSpec.parseResponse || (value => parseAnalysisResponse(value, prompt));
        let plannerInputTokens;
        const parseResponse = value => {
            const parsed = responseParser(value);
            return requestSpec.singleShot === true ? { ...parsed, plannerPrompt: prompt, plannerInputTokens } : parsed;
        };
        const requestedReasoningMode = requestSpec.reasoningMode || '';
        const requestLabel = requestSpec.label || 'planner';
        const cacheNamespace = requestSpec.cacheNamespace || 'analysis';
        // Each send uses one transport request. The bounded campaign recovery
        // may explicitly correct invalid output, but never negotiates transports.
        // Prompt-only output works without provider schema support. Unsupported
        // sampling/reasoning controls fail this pass; the caller retains its
        // previous preparation and exposes the error instead of repairing it.
        const singleShot = requestSpec.singleShot === true;
        const compactModes = requestSpec.compactOutput || schema.outputFormat === 'text' ? [PLANNER_OUTPUT_MODE.PROMPT_ONLY] : null;
        const detachedMarker = detachedPlannerEnabled && detachedMeta && (!detachedMeta.campaign || detachedCampaignEnabled)
            && (detachedMeta.campaign?.kind !== 'future' || detachedFutureEnabled)
            ? { _taleFairyPlanner: detachedMeta } : {};
        // Research can follow the planner or name its own selection.
        const model = requestSpec.selection || analysisModelOptions();
        const selectedProfile = model.profileId ? ConnectionManagerRequestService.getProfile(model.profileId) : null;
        const selectedPreset = selectedProfile?.preset ? openai_settings?.[openai_setting_names?.[selectedProfile.preset]] : null;
        const hostContext = currentContext();
        const providerContext = model.active
            ? hostContext.chatCompletionSettings?.openai_max_context || hostContext.maxContext
            : selectedProfile?.openai_max_context || selectedPreset?.openai_max_context;
        const contextLimit = plannerContextLimit(getSettings().plannerContextTokens, providerContext);
        const softOutputTarget = singleShot && /tale_fairy_(?:story_director|future_chapters)_/.test(schema.name);
        const outputReserve = softOutputTarget ? 128 : responseTokens;
        const outputBudget = (reasoningMode, outputMode) => plannerOutputCapacity(softOutputTarget ? contextLimit : plannerOutputTokenBudget(responseTokens, reasoningMode),
            plannerModeInputTokens(plannerInputTokens, schema, outputMode), outputReserve, contextLimit);
        {
            const context = currentContext();
            // The active tokenizer is not authoritative for a different direct
            // model or connection profile. Those routes use the local reserve.
            const counter = model.active && typeof context.getTokenCountAsync === 'function'
                ? context.getTokenCountAsync.bind(context) : null;
            // The snapshot that built this prompt sets its sizing target; callers
            // without one use the automatic size.
            const inputBudget = Number(requestSpec.inputBudget) > 0 ? Number(requestSpec.inputBudget)
                : resolvePlannerBudgets(getSettings(), { providerContext }).input;
            const inputLimit = plannerInputCapacity(plannerInputLimit(inputBudget), outputReserve, contextLimit);
            const fitted = await waitForAbortable(fitStoryInputBudget(prompt, systemPrompt, schema, inputLimit, counter, { softTarget: true }), controller.signal);
            // Required reference and fresh play may exceed the sizing target,
            // but the complete input and visible output must fit the window.
            plannerOutputCapacity(outputReserve, fitted.tokens, outputReserve, contextLimit);
            prompt = fitted.prompt;
            plannerInputTokens = fitted.tokens;
            controller.signal.throwIfAborted();
        }
        const temperature = requestSpec.temperature === undefined ? plannerTemperature() : normalizePlannerTemperature(requestSpec.temperature);
        if (model.profileId) {
            const profile = selectedProfile;
            const apiMap = ConnectionManagerRequestService.validateProfile(profile);
            const reasoningMode = requestedReasoningMode || plannerReasoningMode(profile);
            const reasoning = buildReasoningRequest({
                mode: reasoningMode,
                source: apiMap.source,
                model: profile.model,
                url: profile['api-url'],
                profileName: profile.name,
            });
            let reasoningPayload = reasoning.payload;
            let reasoningBudgetMode = reasoningMode;
            let samplingEnabled = !plannerModelRejectsTemperature(profile.model);
            const sendProfileRaw = mode => ConnectionManagerRequestService.sendRequest(
                model.profileId,
                plannerMessages(systemPrompt, prompt, schema, mode),
                outputBudget(reasoningPayload.reasoning_effort || reasoningBudgetMode, mode),
                { stream: false, extractData: false, includePreset: false, includeInstruct: false, signal: controller.signal },
                {
                    ...(mode === PLANNER_OUTPUT_MODE.JSON_SCHEMA ? { json_schema: schema } : {}),
                    custom_prompt_post_processing: '',
                    ...plannerTemperaturePayload(temperature, samplingEnabled),
                    ...reasoningPayload,
                    ...detachedMarker,
                },
            );
            if (singleShot) {
                requestSpec.onProgress?.('Waiting for planner response · no live token updates');
                const response = await sendProfileRaw(PLANNER_OUTPUT_MODE.PROMPT_ONLY);
                controller.signal.throwIfAborted();
                return parseResponse(response);
            }
            const sendProfile = mode => retryWithoutUnsupportedTemperature(
                () => sendProfileRaw(mode),
                () => { samplingEnabled = false; },
            );
            const runProfileAttempt = async mode => {
                try {
                    const response = await sendProfile(mode);
                    controller.signal.throwIfAborted();
                    return parseResponse(response);
                } catch (error) {
                    controller.signal.throwIfAborted();
                    if (error instanceof AnalysisValidationError) throw error;
                    if (!isReasoningControlError(error) || (!reasoning.controlled && !isMandatoryReasoningError(error))) throw error;
                    reasoningPayload = reasoningFallbackPayload(error, reasoningPayload);
                    reasoningBudgetMode = 'default';
                    const response = await sendProfile(mode);
                    controller.signal.throwIfAborted();
                    return parseResponse(response);
                }
            };
            const runProfileMode = mode => runProfileAttempt(mode);
            return negotiatePlannerOutput(
                runProfileMode,
                compactModes || [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.PROMPT_ONLY],
                `${requestLabel} connection profile`,
                controller.signal,
                `${cacheNamespace}:profile:${model.profileId}:${apiMap.source}:${profile.model || ''}:${profile['api-url'] || ''}`,
            );
        }
        if (model.active) {
            let activeReasoningMode = requestedReasoningMode || plannerReasoningMode();
            let samplingEnabled = true;
            const activeContext = currentContext();
            const activeSource = String(activeContext.chatCompletionSettings?.chat_completion_source || activeContext.mainApi || 'active');
            const runActive = mode => {
                const mainApi = currentContext().mainApi;
                const seedEvent = mainApi === 'openai' ? event_types.CHAT_COMPLETION_SETTINGS_READY : event_types.GENERATE_AFTER_DATA;
                const configurePlanner = generateData => {
                    if (!containsPlannerMarker(generateData)) return;
                    const requestSamplingEnabled = samplingEnabled
                        && Object.hasOwn(generateData, 'temperature')
                        && !plannerModelRejectsTemperature(generateData.model);
                    isolatePlannerGenerationData(generateData, activeReasoningMode, temperature, requestSamplingEnabled, mode, responseTokens, { inputTokens: plannerModeInputTokens(plannerInputTokens, schema, mode), contextLimit });
                    Object.assign(generateData, detachedMarker);
                };
                const gate = requestSpec.gatedActive ? task => task() : serializeActivePlanner;
                return gate(async () => {
                    controller.signal.throwIfAborted();
                    eventSource.on(seedEvent, configurePlanner);
                    return waitForAbortable(generateRaw({
                        prompt: schema.instructionsRole === 'user'
                            ? plannerMessages(systemPrompt, prompt, schema, mode)[0].content
                            : plannerPrompt(prompt, schema, mode),
                        // The planner must not inherit the user's text-completion
                        // instruct template or preset formatting.
                        instructOverride: true,
                        systemPrompt: schema.instructionsRole === 'user' ? '' : systemPrompt,
                        suppressErrorToasts: true,
                        ...(mode === PLANNER_OUTPUT_MODE.JSON_SCHEMA ? { jsonSchema: schema } : {}),
                        trimNames: false,
                    }), controller.signal).finally(() => eventSource.removeListener(seedEvent, configurePlanner));
                });
            };
            const runActiveCompatible = mode => retryWithoutUnsupportedTemperature(
                () => runActive(mode),
                () => { samplingEnabled = false; },
            );
            if (singleShot) {
                requestSpec.onProgress?.('Waiting for planner response · no live token updates');
                const response = await runActive(PLANNER_OUTPUT_MODE.PROMPT_ONLY);
                controller.signal.throwIfAborted();
                return parseResponse(response);
            }
            const runActiveAttempt = async mode => {
                try {
                    const raw = await runActiveCompatible(mode);
                    controller.signal.throwIfAborted();
                    return parseResponse(raw);
                } catch (error) {
                    controller.signal.throwIfAborted();
                    if (error instanceof AnalysisValidationError || !isReasoningControlError(error)) throw error;
                    activeReasoningMode = isMandatoryReasoningError(error) ? 'minimum' : 'default';
                    const raw = await runActiveCompatible(mode);
                    controller.signal.throwIfAborted();
                    return parseResponse(raw);
                }
            };
            const runActiveMode = mode => runActiveAttempt(mode);
            return negotiatePlannerOutput(
                runActiveMode,
                compactModes || [PLANNER_OUTPUT_MODE.JSON_SCHEMA, PLANNER_OUTPUT_MODE.PROMPT_ONLY],
                `${requestLabel} active model`,
                controller.signal,
                `${cacheNamespace}:active:${activeContext.mainApi || ''}:${activeSource}`,
            );
        }
        const reasoningMode = requestedReasoningMode || plannerReasoningMode();
        const reasoning = buildReasoningRequest({
            mode: reasoningMode,
            source: model.provider === 'openrouter' ? 'openrouter' : 'custom',
            model: model.model,
            url: model.url,
        });
        let reasoningPayload = reasoning.payload;
        let reasoningBudgetMode = reasoningMode;
        let samplingEnabled = !plannerModelRejectsTemperature(model.model);
        const sendRaw = async mode => {
            const modePayload = model.provider === 'custom' ? customOutputPayload(reasoningPayload, mode) : reasoningPayload;
            const body = { chat_completion_source: model.provider, model: model.model, messages: plannerMessages(systemPrompt, prompt, schema, mode), max_tokens: outputBudget(reasoningPayload.reasoning_effort || reasoningBudgetMode, mode), stream: false, ...plannerTemperaturePayload(temperature, samplingEnabled), ...modePayload, ...(mode === PLANNER_OUTPUT_MODE.JSON_SCHEMA ? { json_schema: schema } : {}), ...(model.provider === 'openrouter' ? { api_url: model.url.replace(/\/$/, '') } : { custom_url: model.url.replace(/\/$/, '') }), ...detachedMarker };
            if (model.secretId) body.secret_id = model.secretId;
            requestSpec.onProgress?.('Waiting for planner response · no live token updates');
            const response = await fetch('/api/backends/chat-completions/generate', { method: 'POST', headers: currentContext().getRequestHeaders?.() || getRequestHeaders?.() || { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal });
            controller.signal.throwIfAborted();
            requestSpec.onProgress?.('Reading planner response');
            const payload = await response.json();
            if (!response.ok || payload?.error) throw new Error(payload?.error?.message || payload?.error || `Analysis request failed (${response.status}).`);
            controller.signal.throwIfAborted();
            return parseResponse(payload);
        };
        const send = mode => retryWithoutUnsupportedTemperature(
            () => sendRaw(mode),
            () => { samplingEnabled = false; },
        );
        if (singleShot) return await sendRaw(PLANNER_OUTPUT_MODE.PROMPT_ONLY);
        const runDirectAttempt = async mode => {
            try {
                return await send(mode);
            } catch (error) {
                controller.signal.throwIfAborted();
                if (error instanceof AnalysisValidationError) throw error;
                if (!isReasoningControlError(error) || (!reasoning.controlled && !isMandatoryReasoningError(error))) throw error;
                reasoningPayload = reasoningFallbackPayload(error, reasoningPayload);
                reasoningBudgetMode = 'default';
                return send(mode);
            }
        };
        const runDirectMode = mode => runDirectAttempt(mode);
        const modes = compactModes || plannerOutputModes(model);
        return negotiatePlannerOutput(
            runDirectMode,
            modes,
            `${requestLabel} direct model`,
            controller.signal,
            `${cacheNamespace}:direct:${model.provider}:${model.model}:${model.url}`,
        );
    } finally {
        externalSignal?.removeEventListener('abort', forwardAbort);
    }
}

async function requestAnalysis(prompt, externalSignal, detachedMeta, recovery = null) {
    const fullContextPass = detachedMeta?.fullContextPass === true;
    const bootstrapScan = detachedMeta?.bootstrapScan === true || detachedMeta?.rebuild === true;
    // Same lean contract on every pass; wider review changes the evidence
    // window, not the number of mandatory reporting boards or thinking depth.
    return requestAnalysisOnce(prompt, externalSignal, detachedMeta, {
        responseTokens: fullContextPass ? (bootstrapScan ? REBUILD_RESPONSE_TOKENS : REVIEW_RESPONSE_TOKENS) : INCREMENTAL_RESPONSE_TOKENS,
        inputBudget: detachedMeta?.plannerInputBudget,
        systemPrompt: WORLD_PLANNER_SYSTEM,
        reasoningMode: 'off',
        compactOutput: true,
        schema: WORLD_PLANNER_SCHEMA,
        allowValidationRepair: false,
        label: fullContextPass ? 'world notebook review' : 'world notebook update',
        cacheNamespace: 'analysis-world-v14',
    });
}

export async function analyzeNow({ note = null, force = false, messages = null, rebuild = false, allowOneUserAppend = false, allowOneAssistantAppend = false, allowStaleContinuity = false, waitForContinuity = false, retryAttempt = 0, recovery = null } = {}) {
    const context = currentContext();
    if (campaignMode(context)) {
        if (note) return applyCampaignInstruction(note);
        if (rebuild) return startCampaignPlanning({ rebuild: true });
        return analyzeCampaignNow({ manual: force });
    }
    const s = getSettings();
    if (!s.enabled) return loadState(context.chatMetadata);
    if (!retryAttempt) cancelAnalysisRetry();
    const chat = messages || messagesFromChat(context.chat || []);
    const savedState = loadState(context.chatMetadata);
    const state = rebuild ? rebuildState(savedState) : savedState;
    const userNote = normalizeUserNote(note);
    const fingerprint = fingerprintMessages(chat);
    const chatId = String(context.getCurrentChatId?.() || '');
    if (!force && !userNote && !rebuild && !state.canonBootstrapPending
        && (state.plannerContract === 14 ? isDirectionCurrent(state, chat, chatId) : isGuidanceUsable(state, chat, chatId))) { updatePrompt(state); return state; }
    const pass = plannerPassDecision({ state, messages: chat, rebuild,
        manual: Boolean(userNote) || recovery?.fullContextPass === true,
        sceneRefresh: allowOneAssistantAppend || (!userNote && state.plannerSchedule.manualRequested),
        refreshInterval: s.fullReviewInterval });
    const requestInputKey = plotInputKey(chatId, chat, {
        inputs: generationInputs(context, state), note: userNote, rebuild, recovery,
        allowOneUserAppend, allowOneAssistantAppend, allowStaleContinuity, waitForContinuity,
        fullContextPass: pass.fullContextPass, bootstrapScan: pass.bootstrapScan,
        // UI changes do not restart a request; actual provider/budget changes do.
        settings: Object.fromEntries(['analysisSource', 'analysisProvider', 'analysisProfileId', 'analysisModel', 'analysisUrl',
            'analysisSecretId', 'analysisReasoningMode', 'analysisTemperature', 'planningDepth', 'plannerContextTokens', 'plannerInputTokens',
            'memoryContextTokens', 'plannerResponseTokens', 'continuityIntegration']
            .map(key => [key, s[key]])),
    });
    let previousAnalysisPromise = null;
    if (analysisPromise) {
        // Force bypasses a completed cache, not identical work already running.
        // Repeated clicks must not throw away the provider's progress.
        if (!analysisAbortController?.signal.aborted && analysisRequestInputKey === requestInputKey) return analysisPromise;
        previousAnalysisPromise = analysisPromise;
        clearQueuedAnalysis();
        cancelRunningAnalysis('A newer Tale Fairy analysis replaced this request.', 'Restarting…');
    }
    if (!recovery && !retryAttempt) clearPlannerRecoveryRepair(plannerStorage(), chatId);
    const revision = ++generationRevision;
    const runId = ++analysisRunId;
    const detachedRunKey = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${runId}-${randomVariationNonce()}`;
    const variationNonce = randomVariationNonce();
    const startedAt = Date.now();
    const controller = new AbortController();
    analysisAbortController = controller;
    analysisRequestFingerprint = fingerprint;
    analysisRequestInputKey = requestInputKey;
    activeAnalysisIntent = normalizePlannerIntent({
        chatId,
        note,
        rebuild,
        waitForContinuity,
        allowStaleContinuity,
        allowOneAssistantAppend,
    });
    activeAnalysisMessageCount = chat.length;
    markPlannerPending(plannerStorage(), chatId, fingerprint);
    showAnalysisPhase('Waiting for planner slot', runId, startedAt);
    let finalStatus = 'Updated';
    let plannerTranscriptHead = null;
    const runAnalysis = async () => {
        const latestSaved = loadState(currentContext().chatMetadata);
        const current = rebuild ? rebuildState(latestSaved) : latestSaved;
        current.mode = s.mode;
        // Changed author inputs require revision, not loss of the whole brief.
        // Edited/discarded source branches and foreign chats still cannot carry it.
        if (!preparedReady(current, chat, context, true)) current.preparedWorld = defaultPreparedWorld();
        current.plannerSchedule = normalizePlannerSchedule({ ...current.plannerSchedule, refreshInterval: s.fullReviewInterval });
        const { fullContextPass, bootstrapScan } = pass;
        const budgets = plannerBudgets(s, { bootstrapScan, fullContextPass });
        const { input: plannerMaxPromptTokens, recent: plannerRecentContextTokens, summary: plannerSummaryContextTokens } = budgets;
        const bootstrap = bootstrapContext(context, { broad: fullContextPass });
        const storyEvidence = fullContextPass ? buildStoryEvidence(chat) : null;
        const referenceSources = [];
        if (fullContextPass) {
            await warmPlotWorldInputs(context);
            controller.signal.throwIfAborted();
            await ensureCanonResearch();
            controller.signal.throwIfAborted();
            const canonResearch = formatResearch(readResearch(currentContext().chatMetadata));
            if (canonResearch) referenceSources.push({ label: 'Canon research', kind: 'web-reference', priority: 1, text: canonResearch });
            for (const [name, text] of Object.entries(bootstrap)) {
                referenceSources.push({ label: name, kind: 'character-reference', priority: 0, text });
            }
            for (const name of plotWorldNames(context, world_info, selected_world_info)) {
                for (const entry of Object.values(worldInfoCache.get(name)?.entries || {})) {
                    if (entry.disable || !entry.content) continue;
                    referenceSources.push({ label: `World Info: ${name} · ${entry.comment || entry.uid}`,
                        kind: 'world-info-reference', priority: 1, text: String(entry.content) });
                }
            }
        }
        const analysisSelection = {
            source: s.analysisSource,
            profileId: s.analysisProfileId,
            model: s.analysisModel,
            url: s.analysisUrl,
        };
        if (waitForContinuity) showAnalysisPhase('Waiting for Continuity Memory', runId, startedAt);
        // Continuity Memory may already summarize the discarded response.
        // A pre-reply repair must not import that future into its source.
        const continuityState = allowOneAssistantAppend ? null : waitForContinuity
            ? await optionalContinuityContextWhenReady(context, allowStaleContinuity, controller.signal)
            : optionalContinuityContext(context, allowStaleContinuity);
        const continuityContext = continuityState?.text ?? continuityState;
        controller.signal.throwIfAborted();
        showAnalysisPhase('Reading summaries and World Info', runId, startedAt);
        // Global summaries, extension prompts, and mutable message extras can
        // include the discarded reply. Use accepted transcript recaps and lore.
        const summaryContext = allowOneAssistantAppend
            ? { ...context, chat, chatMetadata: {}, extensionPrompts: {} }
            : context;
        const summarySources = await collectSummarySources(summaryContext, chat, {
            continuityContext,
            continuityEvidence: continuityState?.planningEvidence,
            continuitySummary: continuityState?.summaryText,
            includeContinuity: s.continuityIntegration && !allowOneAssistantAppend,
            ownPromptKey: PROMPT_KEY,
            broad: fullContextPass, referenceSources,
            tokenBudget: plannerSummaryContextTokens,
            query: storyEvidence ? storyEvidenceQuery(storyEvidence, bootstrap) : [...chat.slice(-4).map(message => message?.mes || ''), ...relevantActors(current.entities, chat.slice(-4).map(message => message?.mes || '').join('\n')).map(item => item.name)].join('\n'),
            worldInfoActivationTokens: plannerMaxPromptTokens,
            onWarning: (message, error) => console.warn(`[${EXTENSION_ID}] ${message}`, error),
        });
        controller.signal.throwIfAborted();
        showAnalysisPhase(`Building ${Number(plannerMaxPromptTokens).toLocaleString()}-token ${fullContextPass ? 'full' : 'incremental'} planner input`, runId, startedAt);
        // Kept with run metadata so detached recovery retains the same proof.
        analysisSelection.plotInputsKey = plotInputKey(chatId, [], generationInputs(context, current));
        const plannerPrompt = await buildTokenBudgetedAnalysisPrompt(chat, current, noteInstruction(userNote), bootstrap, { storyEvidence, recentContextTokens: plannerRecentContextTokens, summaryContextTokens: plannerSummaryContextTokens, summarySources, bootstrapScan, fullRebuild: rebuild, incremental: !fullContextPass, maxPromptTokens: plannerMaxPromptTokens, variationNonce });
        plannerTranscriptHead = transcriptHeadFromPrompt(plannerPrompt);
        lastSummaryAudit = plannerEvidenceAudit(plannerPrompt, summarySources, {
            fixedEnvelope: analysisBudgetEnvelope(!fullContextPass),
            tokenBudget: plannerMaxPromptTokens, tier: budgets.tier,
        });
        showAnalysisPhase('Waiting for planner model', runId, startedAt);
        const result = await requestAnalysis(plannerPrompt, controller.signal, {
            chatId,
            runKey: detachedRunKey,
            fingerprint,
            messageCount: chat.length,
            startedAt,
            allowOneUserAppend,
            allowOneAssistantAppend,
            rebuild,
            fullContextPass,
            bootstrapScan,
            plannerInputBudget: plannerMaxPromptTokens,
            mode: current.mode,
            plannerSeed: variationNonce,
            analysisSelection,
            userNote,
            summaryEvidence: lastSummaryAudit,
            continuityRevision: Number(continuityState?.revision || 0),
            continuityMessageSignature: String(continuityState?.messageSignature || ''),
            continuityCoverageThrough: Number(continuityState?.coverageThrough ?? -1),
            transcriptHead: plannerTranscriptHead,
        }, recovery);
        controller.signal.throwIfAborted();
        showAnalysisPhase('Validating and saving planner result', runId, startedAt);
        const resolvedNote = resolveUserNote(result, userNote);
        if (revision !== generationRevision) {
            await acknowledgeDetachedPlannerRun(detachedRunKey, chatId);
            finalStatus = 'Skipped · chat changed';
            return current;
        }
        let next = applyAnalysis(alignRetainedStateToTranscript(current, chat), result, chat);
        next = applyPlannerAuthorLayer(next, { turnCount: assistantTurnNumber(chat), fingerprint, seedRequiredDevelopment: !rebuild, fullReview: fullContextPass && [8, 9, 12, 14].includes(result.contract_version), manualCompleted: true, messages: chat });
        // A bridge notification can arrive while the planner is running. The
        // direction still records the snapshot it actually used, while linked
        // factual entries immediately accept the latest canonical correction.
        if (!allowOneAssistantAppend) next = reconcileStateWithContinuity(next, optionalContinuityContext(context, true)).state;
        next.summaryEvidence = { ...lastSummaryAudit, scannedAt: Date.now() };
        next.continuityRevisionUsed = Number(continuityState?.revision || 0);
        next.continuityMessageSignature = String(continuityState?.messageSignature || '');
        next.continuityCoverageThrough = Number(continuityState?.coverageThrough ?? -1);
        next.plannerSeed = variationNonce;
        next.sourceChatId = chatId;
        next.analysisModel = analysisSelection;
        if (resolvedNote) {
            next.userNotes = [...next.userNotes, { ...resolvedNote, at: Date.now() }];
            bindResolvedNoteInputProof(next, current);
        }
        next.noteNeedsClarification = Boolean(userNote && !resolvedNote);
        if (result.prepared) next.preparedWorld = stampPreparedWorld(next.preparedWorld, {
            startedAt,
            chatId, fingerprint, messageCount: chat.length, inputsKey: next.analysisModel.plotInputsKey,
        });
        next = await persist(next, { chatId, fingerprint, messageCount: chat.length, startedAt, allowOneUserAppend, allowOneAssistantAppend,
            inputsKey: analysisSelection.plotInputsKey });
        await acknowledgeDetachedPlannerRun(detachedRunKey, chatId);
        clearPlannerFailed(plannerStorage(), chatId);
        cancelAnalysisRetry();
        lastAnalysisError = '';
        finalStatus = userNote && !resolvedNote
            ? 'Note not applied · try again'
            : result._taleFairyRecovery ? `Guidance ready · incomplete or oversized parts omitted · ${elapsedLabel(Date.now() - startedAt)}`
            : `Active world context ready · ${elapsedLabel(Date.now() - startedAt)}`;
        renderBoard(next);
        return next;
    };
    const promise = waitForPlannerHandoff(previousAnalysisPromise, controller.signal)
        .then(() => withPlannerTabLock(chatId, runAnalysis))
        .catch(async error => {
            const stopped = controller.signal.aborted;
            if (!stopped) lastAnalysisError = analysisErrorMessage(error);
            const retryable = !(error instanceof AnalysisValidationError) && shouldRetryPlannerError(error, stopped);
            const willRetry = !recovery && !stopped && retryable && analysisRetryAttempt < PLANNER_MAX_AUTO_RETRIES;
            if (!stopped && !willRetry && error?.name !== 'PlannerBusyInAnotherTabError') {
                // These attempts were handled live. They must not be recovered
                // again as if they completed while the page was unavailable.
                await acknowledgeDetachedPlannerRun(detachedRunKey, chatId);
                console.warn(`[${EXTENSION_ID}] Planner result was unusable; preparing a transcript-bound safety fallback`, error);
                try {
                    const latestContext = currentContext();
                    const latestChat = messagesFromChat(latestContext.chat || []);
                    const latestChatId = String(latestContext.getCurrentChatId?.() || '');
                    const sourceCurrent = latestChatId === chatId && isAnalysisSourceCurrent(fingerprint, chat.length, latestChat, { allowOneUserAppend, allowOneAssistantAppend });
                    if (sourceCurrent && latestChat.length) {
                        const fallbackSource = allowOneAssistantAppend ? chat : latestChat;
                        const fallbackFingerprint = fingerprintMessages(fallbackSource);
                        const retained = loadState(latestContext.chatMetadata);
                        if (!userNote && !rebuild && canRetainSuccessfulPlan(retained, {
                            chatId, fingerprint: fallbackFingerprint, messageCount: fallbackSource.length,
                            inputsKey: plotInputKey(chatId, [], generationInputs(latestContext, retained)),
                        })) {
                            clearPlannerFailed(plannerStorage(), chatId);
                            cancelAnalysisRetry();
                            finalStatus = 'Current good plan retained · planner refresh failed';
                            renderBoard(retained);
                            return retained;
                        }
                        const fallback = createSafetyFallbackState(alignRetainedStateToTranscript(retained, fallbackSource), {
                            transcriptHead: fallbackSource.length === chat.length ? plannerTranscriptHead : null,
                            messages: fallbackSource,
                            chatId,
                            fingerprint: fallbackFingerprint,
                            turnCount: assistantTurnNumber(fallbackSource),
                            seed: variationNonce,
                            reason: lastAnalysisError,
                        });
                        await persist(fallback, { chatId, fingerprint: fallbackFingerprint, messageCount: fallbackSource.length, allowOneAssistantAppend });
                        clearPlannerFailed(plannerStorage(), chatId);
                        cancelAnalysisRetry();
                        finalStatus = `Safety fallback ready · ${isPlannerTimeoutError(error) ? 'planner timed out' : analysisErrorMessage(error).replace(/^Planner violated its strict output contract: /u, '').slice(0, 160)}`;
                        renderBoard(fallback);
                        return fallback;
                    }
                } catch (fallbackError) {
                    console.warn(`[${EXTENSION_ID}] Could not persist the safety fallback`, fallbackError);
                }
                markPlannerFailed(plannerStorage(), chatId, fingerprint);
            }
            finalStatus = stopped
                ? 'Stopped'
                : error?.name === 'PlannerBusyInAnotherTabError'
                    ? 'Planner active in another page'
                    : isPlannerTimeoutError(error)
                        ? `Planner timed out after ${elapsedLabel(Date.now() - startedAt)} · automatic retry stopped`
                        : willRetry
                            ? scheduleAnalysisRetry(error, { note, rebuild, waitForContinuity, allowOneAssistantAppend }, chatId)
                            : `Analysis failed · ${lastAnalysisError}`;
            if (!stopped && (!retryable || analysisRetryAttempt >= PLANNER_MAX_AUTO_RETRIES)) console.warn(`[${EXTENSION_ID}] analysis skipped`, error);
            renderBoard(loadState(context.chatMetadata));
            return loadState(context.chatMetadata);
        }).finally(() => {
            if (analysisPromise === promise) {
                analysisPromise = null;
                activeAnalysisIntent = null;
                activeAnalysisMessageCount = 0;
                queueMicrotask(drainQueuedAnalysis);
            }
            if (runId !== analysisRunId) return;
            analysisAbortController = null;
            analysisRequestFingerprint = '';
            analysisRequestInputKey = '';
            clearPlannerPending(plannerStorage(), chatId);
            renderAnalysisActivity(finalStatus, false);
        });
    analysisPromise = promise;
    return promise;
}

function scratchpadText(board, role, value, fallback) {
    const element = board.querySelector(`[data-role="${role}"]`);
    if (element) element.textContent = value || fallback;
}

function scratchpadOptionalText(board, sectionRole, contentRole, value) {
    const section = board.querySelector(`[data-role="${sectionRole}"]`);
    const element = board.querySelector(`[data-role="${contentRole}"]`);
    const content = String(value || '').trim();
    if (element) element.textContent = content;
    if (section) section.hidden = !content;
}

function scratchpadList(items, formatter, fallback) {
    const lines = (items || []).map(formatter).filter(Boolean);
    return lines.length ? lines.map(line => `• ${line}`).join('\n') : fallback;
}

function campaignSelectionSummary(preparation) {
    if (preparation.workingPlan?.storyStructure) return '';
    if (preparation.selectedMaterial === undefined) return '';
    return `SELECTED STORY HORIZONS\n${preparation.selectedMaterial.map(entry =>
        [`Available circumstances: ${entry.available}`,
            entry.initiative && `Selected NPC/world initiative (proposed): ${entry.initiative.prerequisite}\n${entry.initiative.action}`,
            entry.developing && `Mid-term possibilities: ${entry.developing}`,
            entry.lasting && `Long-term possibilities: ${entry.lasting}`].filter(Boolean).join('\n')
    ).join('\n\n') || 'No additional development selected; the working plan remains private.'}`;
}

function campaignBackgroundSummary(entry) {
    if (!entry) return '';
    return `Private background (provisional): ${entry.unfolding}\nGrounding / time: ${entry.basis}\nAccess · ${entry.access.route}: ${entry.access.basis}`;
}

function workingPlanSummary(preparation, targets = {}) {
    const plan = preparation.workingPlan;
    if (!plan) return '';
    if (plan.storyStructure) {
        const map = plan.storyStructure, rows = new Map(map.nodes.map(node => [node.id, node]));
        const budgets = resolvePlannerBudgets(targets);
        return [
            `STORY DIRECTION\n${plan.direction}`,
            ...(map.foundation ? [
                `RP ORIENTATION (public · stable across ordinary scenes)\n${map.foundation.reminder}`,
                ...(map.foundation.changeReason ? [`ORIENTATION CHANGE BASIS (private)\n${map.foundation.changeReason}`] : []),
                ...(map.foundation.scratchpad ? [`DIVERGENCE / PROGRESSION NOTES (private · provisional, not history)\n${map.foundation.scratchpad}`] : []),
            ] : []),
            'PRIVATE STORY MAP · Creative preparation, not accepted history.',
            ...map.nodes.map(node => `[${node.kind} · ${node.status} · ${node.id}] ${node.title}`
                + `${node.parentId ? `\nWithin: ${rows.get(node.parentId)?.title}` : ''}`
                + `\n${node.interpretation}`
                + (node.effects || []).map(effect => `\n${effect.label}: ${effect.pressure}`).join('')
                + `${node.endsWhen ? `\nCan end when: ${node.endsWhen}` : ''}`
                + `${node.links.length ? `\nRelated: ${node.links.map(id => rows.get(id)?.title).join('; ')}` : ''}`),
            `PUBLIC CONTEXT · ${map.selection.length} selected story concern(s). The outgoing preview shows the actual writer packet.`,
            `REVIEW INTERVAL · ${targets.fullReviewInterval || 12} accepted AI replies. Model suggestion ${map.reviewAfter} is advisory; early signals are opt-in. Last completed guidance remains available while preparation updates; current play takes precedence.`,
            `SOFT TARGETS · ${budgets.depth} depth · Input ${budgets.input} (${budgets.rebuildInput} for a Full rebuild); memory ${budgets.memory}; setup response ${budgets.response.setup}; review response ${budgets.response.review}; writer ${budgets.writer} tokens. Complete valid content is retained above targets. Archives remain local.`,
        ].join('\n\n');
    }
    return [
        plan.rpUnderstanding ? [
            'RP UNDERSTANDING (private · provisional, not verified canon)',
            `Basis: ${plan.rpUnderstanding.basis} · ${plan.rpUnderstanding.setting}`,
            `Canon preference: ${plan.rpUnderstanding.canonIntent} · Established divergence: ${plan.rpUnderstanding.divergence}`,
            `Still applies: ${plan.rpUnderstanding.anchors}`,
            `Changes / effects: ${plan.rpUnderstanding.departures}`,
            ...(plan.rpUnderstanding.storyScope ? [`Story scope: ${plan.rpUnderstanding.storyScope}`] : []),
            `Fitting experiences: ${plan.rpUnderstanding.experiences}`,
            ...(plan.rpUnderstanding.independentSource ? [`Independent activity: ${plan.rpUnderstanding.independentSource}`] : []),
            `Uncertainty: ${plan.rpUnderstanding.uncertainty}`,
        ].join('\n') : 'RP UNDERSTANDING · Not yet analyzed; added on the next planning pass.',
        ...(plan.storyLife ? [`STORY LIFE (private · ${plan.storyLife.scope})\nPremise: ${plan.storyLife.premise}\nCurrent episode: ${plan.storyLife.currentEpisode}\nContinuing life: ${plan.storyLife.continuingLife}\nPrepared futures: ${plan.storyLife.horizonIds.join(', ')}`] : []),
        ...(plan.throughline || []).map(t => `STORY THROUGHLINE (private)\n${t.focus}\nBasis: ${t.basis}\nPrepared futures: ${t.trajectoryIds.join(', ')}`),
        plan.trajectories?.length ? `PRIVATE PROGRESSION (not sent to the writer)\n${plan.trajectories.map(t =>
            `[${t.id}] ${t.focus}\n${t.owner}: ${t.drive}\nBasis: ${t.basis}${t.experience ? `\nPlayable experience: ${t.experience}` : ''}\nIntermediate: ${t.next.change}\nDepends on: ${t.next.when}\nLonger range: ${t.later.change}\nDepends on: ${t.later.when}`).join('\n\n')}`
            : plan.trajectories ? 'PRIVATE PROGRESSION · No continuing trajectory prepared.' : 'PRIVATE PROGRESSION · Added on the next planning pass.',
        ...(plan.openings || []).map(o => `PREPARED OPENING · ${o.trajectoryId}\n${o.circumstance}\nAccess · ${o.access.route}: ${o.access.basis}`),
        ...(plan.initiative || []).map(i => `SELECTED INITIATIVE (not enacted) · ${i.id}\n${i.owner}\n${i.prerequisite}\n${i.action}`),
        ...(plan.initiativeReceipt || []).map(i => `INITIATIVE REVIEW (private) · ${i.id} · ${i.disposition}\n${i.reason}`),
        plan.goal?.length ? `PRIVATE STORY GOALS (not sent to the writer)\n${plan.goal.map(goal =>
            `[${goal.scope || 'legacy goal'} · ${preparation.selectedMaterial?.some(entry => entry.subjectIds.includes(goal.subjectId)) ? 'selected' : 'held for later'}] ${goal.aim}\nReached when: ${goal.reachedWhen}`).join('\n\n')}`
            : plan.goal ? 'STORY GOALS · Unsteered play; no goals selected.' : 'STORY GOALS · Chosen on the next planning pass.',
        `LONG-RUNNING THREADS (private)\n${plan.threads}`,
        ...plan.consequences.map(fact => `Cited consequence: ${fact.text}`),
        ...plan.developments.map(d => `[${d.kind} · ${d.id}] ${d.question}\n${d.owner}: ${d.initiative}\nCan settle when: ${d.resolution}\nBeyond: ${d.beyond}\nAccess · ${d.access.route}: ${d.access.basis}`),
        'TARGETS · 10,000 input per stage / 1,400 wider preparation / 900 local plan / 600 selected packet. Both stages save together. Token estimates alone do not invalidate preparation. Archived history is not resent.',
        ...preparation.archive.filter(entry => entry.migration?.omittedDrafts).map(entry =>
            `Migration retained ${entry.migration.omittedDrafts} oversized old drafts only in the local archive; they were not sent or declared completed.`),
    ].join('\n\n');
}

function campaignBudgetSummary(preparation, instructions, writerTarget) {
    const budget = campaignPayloadBudget(preparation, instructions, { writerTarget });
    return `WRITER TOKEN TARGET · estimated ${budget.tokens}/${budget.target} including framing and saved instructions.`
        + (budget.overTarget ? ' Above the soft target; complete content retained.' : '');
}

function emptyGuidancePreview(state, options, context = currentContext()) {
    if (!getSettings().enabled || !isStoryGeneration(activeGenerationType)) return 'Injection inactive for this request.';
    if (analysisPromise || campaignHostWork || campaignSession?.pending) return 'Preparing context in the background.';
    const chatId = String(context.getCurrentChatId?.() || '');
    if (state.plannerContract === 15) {
        if (options.writerBudgetBlocked) return 'Writer output exceeds its quota. No partial packet is sent; saved cards are intact. Use Guide now to fit public descriptions, or explicitly revise protected instructions, orientation and effects.';
        if (options.preparedUsable) return 'Planning complete. No additional story development selected for this request.';
        const messages = generationRetrySource(messagesFromChat(context.chat || []), activeGenerationType === 'swipe' || activeGenerationType === 'regenerate');
        const preparation = state.campaignPreparation;
        const reason = validCampaignState(preparation)
            ? preparedReady(state, messages, context, true)
                ? `Saved writer guidance needs a refresh after ${messages.slice(preparation.source.messageCount).filter(message => !message.is_user).length} assistant replies.`
                : 'Saved preparation does not match the current story context.'
            : 'No completed preparation is available.';
        const attempt = context.chatMetadata?.[CAMPAIGN_ATTEMPT_KEY];
        const failure = attempt?.chatId === chatId && attempt.status === 'failed' && attempt.at >= (state.lastAnalyzedAt || 0)
            ? `Latest planning attempt failed: ${attempt.error || 'No valid preparation was returned.'}` : '';
        return ['No writer guidance selected for this request.', reason, failure, 'Use Guide now to refresh planning.'].filter(Boolean).join('\n');
    }
    return isDirectionCurrent(state, messagesFromChat(context.chat || []), chatId) && !state.lastInject
        ? 'Context awaiting refresh.' : 'Awaiting current context.';
}

function renderBoard(state = loadState(currentContext().chatMetadata)) {
    // Settings-panel painting must not hold up a roleplay request. The
    // selected payload stays frozen; the board catches up after the reply.
    if (storyGenerationInProgress) {
        boardRenderPending = true;
        return;
    }
    renderFutureBoard();
    renderCampaignAttempt();
    const board = document.querySelector(`#${EXTENSION_ID}-board`);
    if (!board) return;
    const campaign = state.plannerContract === 15;
    const analyzed = !campaign && state.scene.status !== 'uninitialized';
    for (const role of ['scratchpad-scene', 'scratchpad-frame', 'scratchpad-lore', 'scratchpad-next-guides', 'scratchpad-ledger']) {
        const section = board.querySelector(`[data-role="${role}"]`)?.closest?.('section');
        if (section) section.hidden = campaign;
    }
    const settingsRoot = document.querySelector(`#${EXTENSION_ID}-settings`);
    const reasoningControl = settingsRoot?.querySelector('[data-setting="reasoning"]');
    if (reasoningControl) {
        reasoningControl.disabled = !campaign;
        reasoningControl.value = campaign ? getSettings().analysisReasoningMode : 'off';
    }
    const reasoningHelp = settingsRoot?.querySelector('[data-role="reasoning-help"]');
    if (reasoningHelp) reasoningHelp.textContent = campaign
        ? 'Planning uses the selected reasoning setting. Unsupported controls fail the pass; no compatibility retry is sent.'
        : 'Planner reasoning is off, with a Low retry for providers that require it. Your roleplay model keeps its own settings.';
    const instructionHelp = settingsRoot?.querySelector('[data-role="instruction-help"]');
    if (instructionHelp) instructionHelp.textContent = campaign
        ? 'Your instruction is saved verbatim for planning and writing. Its stated intent applies directly; no extra classifier or automatic canon declaration.'
        : 'Add a suggestion, correction, canon detail, or exclusion. Tale Fairy applies it to the notebook and asks if clarification is needed.';
    const pacingControl = settingsRoot?.querySelector('[data-setting="pacing"]');
    if (pacingControl) pacingControl.value = state.pacing.mode;
    const notebook = state.preparedWorld;
    scratchpadText(board, 'scratchpad-prepared', [
        notebook.items.length || notebook.overview || notebook.approach || notebook.summary ? (preparedReady(state, messagesFromChat(currentContext().chat || []))
            ? 'Preparation ready.'
            : 'Preparation awaiting refresh after context changes.') : '',
        notebook.archives?.length && `STORAGE: ${notebook.items.length} active records; ${notebook.archives.reduce((sum, item) => sum + item.count, 0)} original records in verified archives.`,
        notebook.compactionError && `Compaction deferred: ${notebook.compactionError}`,
        notebook.approach && `APPROACH\n${notebook.approach}`,
        notebook.summary && `ROLLING PLANNER SUMMARY (private)\n${notebook.summary}`,
        state.summaryEvidence?.inputBudget && `LAST PLANNER VIEW: ${state.summaryEvidence.notebookLocalCount || 0} local, ${state.summaryEvidence.notebookWiderCount || 0} wider records. Review changes attention, not fictional time.`,
        notebook.writer !== undefined && `WRITER MATERIAL\n${notebook.writer.map(item => [item.material, item.knowledge].filter(Boolean).join('\n')).join('\n\n') || 'No additional development selected.'}`,
        notebook.overview && `DIRECTIONS\n${notebook.overview}`,
        ...notebook.items.map(item => [`[${item.status} · ${item.origin}${notebook.focus.includes(item.id) ? ' · selected' : ''}] ${item.premise}`,
            ...Object.entries({ Family: item.family, Dependency: item.dependency, Process: item.engine, Middle: item.middle, Beyond: item.future, Entry: item.entry,
                Hold: item.hold, 'Invalidated by': item.invalidates, Intervention: item.intervention, Knowledge: item.knowledge })
                .filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`)].join('\n')),
    ].filter(Boolean).join('\n\n'), 'No prepared material yet.');
    if (campaign) {
        const preparation = state.campaignPreparation;
        scratchpadText(board, 'scratchpad-prepared', validCampaignState(preparation) ? [
            `CAMPAIGN PREPARATION · revision ${preparation.revision} · ${preparedReady(state, messagesFromChat(currentContext().chat || [])) ? 'compatible with current play'
                : preparedReady(state, messagesFromChat(currentContext().chat || []), currentContext(), false, false, true) ? 'card, lorebook or notes changed since planning · cards still sent · review due'
                : 'source changed; not injected'}`,
            preparation.campaign,
            workingPlanSummary(preparation, getSettings()),
            !preparation.workingPlan && preparation.rpBrief && `RP OPERATING BRIEF (private)\n${preparation.rpBrief}`,
            !preparation.workingPlan && `EPISODE · ${preparation.episode.status}: ${preparation.episode.subject}\n${preparation.episode.boundary}`,
            campaignSelectionSummary(preparation),
            campaignBudgetSummary(preparation, campaignAuthorInstructions(state), getSettings().writerContextTokens),
            ...(preparation.workingPlan ? [] : preparation.developments).map(item => [
                `[${item.id}] ${preparation.realization?.[item.id] ? '' : preparation.preparationFormat === EVENT_POINTS_FORMAT
                    ? eventPointWire(item).plot_points.map(point => `Event opportunity: ${point.event}\nOpens: ${point.opens}`).join('\n\n') : item.premise}`,
                preparation.realization?.[item.id] && `Accepted progress (cited interpretation): ${Object.entries(preparation.realization[item.id].episodes).map(([id, e]) => `${id}: ${e.status}`).join('; ') || 'No witnessed enactment yet'}`,
                preparation.realization?.[item.id]?.needsPlayableReview && 'Selection review pending: stale or unreviewed material withheld.',
                preparation.selectedMaterial !== undefined
                    ? (preparation.selectedMaterial.some(entry => entry.subjectIds.includes(item.id))
                        ? 'Contributes to the selected story horizons above.' : 'Retained privately; not currently selected.')
                    : preparation.realization?.[item.id] && `Selected story material: ${preparation.realization[item.id].playable.map(p => p.direction
                    ? `${p.when} — ${p.direction}\nDeveloping conditions: ${p.middle}\nPossible consequences: ${p.future}`
                    : 'Legacy scene retained privately; durable material supplied until review.').join('\n') || 'None; subject retained privately'}`,
                item.initiative && `Proposed ${item.initiative.control} aim · ${item.initiative.owner}: ${item.initiative.aim}`,
                campaignBackgroundSummary(preparation.background?.find(entry => entry.subjectId === item.id)),
                `Development: ${item.progression}`, `${['plot-points-v1', 'event-opportunities-v1'].includes(state.campaignPreparation.preparationFormat) ? 'Stakes' : 'Outcomes'}: ${item.outcomes}`, `Participation: ${item.access}`,
            ].filter(Boolean).join('\n')),
            `${preparation.archive.length} prior designs/boundaries retained in chat metadata. Proposals are not established story facts.`,
        ].filter(Boolean).join('\n\n') : `No valid campaign preparation yet. Previous material is retained in metadata; no legacy scene plan is injected.\n\n${campaignBudgetSummary(null, campaignAuthorInstructions(state))}`, '');
    }
    const cardPlan = campaign && validCampaignState(state.campaignPreparation)
        ? state.campaignPreparation.workingPlan : null;
    const cardView = Boolean(cardPlan?.storyStructure);
    const cardBudget = cardView ? campaignPayloadBudget(state.campaignPreparation, campaignAuthorInstructions(state)) : {};
    renderStoryCards(board.querySelector('[data-role="story-cards"]'), cardPlan, {
        fresh: cardView && preparedReady(state, messagesFromChat(currentContext().chat || [])),
        omitted: cardBudget.omitted, orientationOmitted: cardBudget.orientationOmitted,
    });
    const preparedText = board.querySelector('[data-role="scratchpad-prepared"]');
    if (preparedText) preparedText.hidden = cardView;
    const cardDiagnostics = board.querySelector('[data-role="story-card-diagnostics"]');
    if (cardDiagnostics) cardDiagnostics.hidden = !cardView;
    scratchpadText(board, 'story-card-diagnostics-text', cardView ? preparedText?.textContent : '', '');
    const archives = board.querySelector('[data-role="scratchpad-archives"]');
    if (archives) {
        archives.replaceChildren();
        for (const entry of notebook.archives || []) {
            const link = document.createElement('a');
            link.href = `/user/files/${entry.file}`;
            link.download = entry.file;
            link.textContent = `Download ${entry.count} original plans (${entry.replacementId})`;
            archives.append(link, document.createElement('br'));
        }
    }
    const guideButton = settingsRoot?.querySelector('[data-action="guide"]');
    const guideLabel = guideButton?.querySelector('[data-role="guide-label"]');
    if (guideLabel) guideLabel.textContent = analyzed ? 'Re-evaluate' : 'Guide now';
    if (guideButton) guideButton.title = analyzed ? 'Refresh context and plans' : 'Prepare plans for this chat';

    const analyzedAt = state.lastAnalyzedAt ? new Date(state.lastAnalyzedAt).toLocaleString() : '';
    const meta = state.canonBootstrapPending
        ? 'Full rebuild pending'
        : campaign ? `Campaign preparation · ${validCampaignState(state.campaignPreparation) ? `revision ${state.campaignPreparation.revision}` : 'not ready'} · ${analyzedAt || 'no completed pass'}`
        : analyzed ? `Tale Fairy v${RUNTIME_VERSION} · ${state.mode} mode · world context updated ${analyzedAt || 'recently'}` : '';
    scratchpadText(board, 'scratchpad-meta', meta, 'No world analysis yet. Run Guide now or Full rebuild.');
    const campaignRecall = campaign ? readCampaignSnapshot().evidence : null;
    const continuityStatus = campaign ? campaignRecall.map(e => `${e.provider}: ${e.status}${e.reason ? ` (${e.reason})` : ''}${e.status === 'current' ? ` · ${e.confidence} · ${e.summary?.length || 0} context characters` : ''}`).join('; ') || 'off'
        : analyzed ? continuityContextState(currentContext()).status : 'unavailable';
    const summaryAudit = state.summaryEvidence?.scannedAt ? state.summaryEvidence : lastSummaryAudit;
    const summaryStatus = !campaign && (summaryAudit.scannedAt || summaryAudit.count)
        ? ` · final summaries: ${summaryAudit.count} sources / ${summaryAudit.includedTokens.toLocaleString()} text tokens${summaryAudit.inputBudget ? ` · ${summaryAudit.tier}: ~${summaryAudit.inputTokens.toLocaleString()}/${summaryAudit.inputBudget.toLocaleString()} input tokens · raw excerpts: ${summaryAudit.recentTokens} tokens · historical witnesses: ${summaryAudit.historyCount}${summaryAudit.timelineEpochCount ? ` · story map: ${summaryAudit.timelineEpochCount} periods / ${summaryAudit.storyMessageCount} messages · older thread candidates: ${summaryAudit.openThreadCount}` : ''} · actors: ${summaryAudit.actorCount} · candidate pool: ${summaryAudit.candidateCount} sources / ${summaryAudit.candidateTokens} text tokens${summaryAudit.droppedLabels?.length ? ` · omitted sources: ${summaryAudit.droppedLabels.join(', ')}` : ''}` : ' (legacy evidence count)'}`
        : '';
    scratchpadText(board, 'scratchpad-continuity', campaign
        ? `Evidence availability for next planning pass: ${continuityStatus} (subject to input budget)`
        : `Direct Continuity connector: ${continuityStatus}${summaryStatus}`, 'Direct Continuity connector: unavailable');

    const profile = state.sceneProfile || {};
    const scene = [
        profile.promise && `Promise: ${profile.promise}`,
        `Read: ${profile.phase || 'developing'} · ${profile.emotionalDirection || 'preserve'} · pressure ${profile.pressure || 'none'} · intrusion ${profile.intrusion || 'closed'} · novelty ${profile.noveltyCeiling || 'incidental'}`,
        state.scene.activity && `Activity: ${state.scene.activity}`,
        state.scene.intent && `Intent: ${state.scene.intent}`,
        state.scene.location && `Location: ${state.scene.location}`,
        state.scene.time && `Time: ${state.scene.time}`,
        profile.basis && `Basis: ${profile.basis}`,
    ].filter(Boolean).join('\n');
    scratchpadText(board, 'scratchpad-scene', analyzed ? scene : '', 'No generated scene read yet.');

    const causal = state.causalContext || {};
    const conditionText = [
        causal.inject ? `Provider causal context: ${causal.injectReason || 'current relevant conditions'}` : 'Provider causal context: unavailable',
        ...(causal.conditions || []).map(item => `${item.confidence === 'tentative' ? '[Scratchpad only · tentative]' : `[${item.confidence} · ${item.disclosure} · ${item.kind}]`} ${item.subject} — ${item.condition}${item.relevance ? `\n  Relevance: ${item.relevance}` : ''}`),
        causal.basis && `Selection basis: ${causal.basis}`,
    ].filter(Boolean).join('\n');
    scratchpadText(board, 'scratchpad-next-guides', analyzed ? conditionText : '', 'No generated causal context yet.');

    const audit = state.responseAudit || {};
    const auditFlags = [
        audit.unjustifiedEscalation && 'unjustified escalation',
        audit.playerControl && 'player control',
        audit.continuityDrift && 'continuity drift',
    ].filter(Boolean);
    const auditText = audit.applicable ? [
        `Movement fit: ${audit.movementFit || 'not-applicable'} · repetition: ${audit.repetition || 'none'}`,
        auditFlags.length ? `Flags: ${auditFlags.join(' · ')}` : 'Flags: none',
        audit.patterns?.length ? `Observed patterns: ${audit.patterns.join('; ')}` : '',
        audit.stateChange ? `State change: ${audit.stateChange}` : '',
        audit.summary,
    ].filter(Boolean).join('\n') : '';
    scratchpadOptionalText(board, 'scratchpad-response-audit-section', 'scratchpad-response-audit', auditText);

    const frame = state.storyFrame.frame && state.storyFrame.frame !== 'unknown'
        ? `${state.storyFrame.frame}${state.storyFrame.confidence ? ` · ${state.storyFrame.confidence} confidence` : ''}${state.storyFrame.basis ? `\nBasis: ${state.storyFrame.basis}` : ''}`
        : '';
    const missingAnalysis = state.canonBootstrapPending
        ? `Full rebuild has not completed. ${state.lastReason || 'Waiting for a valid planner result.'}`
        : analyzed && /planner fallback/iu.test(state.lastReason)
            ? `Planner analysis failed. ${state.lastReason}`
            : '';
    scratchpadText(board, 'scratchpad-frame', analyzed ? frame : '', missingAnalysis || 'No generated story frame yet.');

    const lore = state.loreModel || {};
    const loreText = [
        lore.worldIdentity && `World: ${lore.worldIdentity}`,
        lore.baseline && `Baseline: ${lore.baseline}`,
        lore.variantRules?.length && `Supplied rules: ${lore.variantRules.join('; ')}`,
        lore.continuitySignatures?.length && `RP-specific canon: ${lore.continuitySignatures.join('; ')}`,
        lore.baselineDepartures?.length && `Departures: ${lore.baselineDepartures.join('; ')}`,
        lore.activeForces?.length && `Relevant forces: ${lore.activeForces.join('; ')}`,
    ].filter(Boolean).join('\n');
    scratchpadText(board, 'scratchpad-lore', analyzed ? loreText : '', missingAnalysis || 'No generated lore model yet.');

    const motiveText = formatHiddenMotives(state.hiddenMotives, analyzed);
    scratchpadOptionalText(board, 'scratchpad-hidden-motives-section', 'scratchpad-hidden-motives', motiveText);

    const previewContext = currentContext();
    const chatId = String(previewContext.getCurrentChatId?.() || '');
    const preparedSelection = generationGuideSelection?.chatId === chatId ? generationGuideSelection : null;
    const previewOptions = guideSelectionOptions(state, previewContext);
    const previewPayload = buildPromptPayload(state, { enabled: getSettings().enabled, generationType: activeGenerationType, ...previewOptions });
    const previewDynamic = guidanceSnapshot(state, previewOptions).dynamicContextIncluded
        && hasPlannerConditions(previewOptions.causalContext || state.causalContext);
    const nextPacket = preparedSelection && cachedGenerationContext(previewContext.chatMetadata?.[GENERATION_CONTEXT_KEY], preparedSelection.inputKey, chatId);
    const previewKind = preparedSelection
        ? preparedSelection.replacement ? 'CURRENT REGENERATION REQUEST' : 'CURRENT GENERATION REQUEST'
        : 'NEXT NORMAL GENERATION';
    const previewSettings = getSettings();
    const previewPlacement = previewSettings.injectionPosition === 'at-depth'
        ? `at-depth · ${previewSettings.injectionRole} · depth ${previewSettings.injectionDepth}`
        : `${previewSettings.injectionPosition} · ${previewSettings.injectionRole}`;
    const previewText = previewPayload
        ? `${previewKind} — ${generationPreviewDescription({ reused: preparedSelection?.reused, dynamic: previewDynamic, future: guidanceSnapshot(state, previewOptions).preparedContextIncluded,
            prepared: Boolean(preparedSelection), nextReady: Boolean(nextPacket?.selection.preparedUsable || nextPacket?.selection.usable && hasPlannerConditions(nextPacket.selection.causalContext)),
            deferred: !preparedSelection && replacementPlanningDeferred(previewContext), planning: Boolean(analysisPromise || campaignHostWork || campaignSession?.pending) })}.\nPlacement: ${previewPlacement}\n\n${previewPayload}`
        : emptyGuidancePreview(state, previewOptions, previewContext);
    scratchpadText(board, 'scratchpad-request-verification', previewText, 'No fresh Tale Fairy causal context is ready.');

    scratchpadOptionalText(board, 'scratchpad-continuity-section', 'scratchpad-continuity-processes', analyzed ? scratchpadList(state.continuityThreads, item => item?.thread ? `${item.thread} — ${item.state}` : '', '') : '');
    scratchpadOptionalText(board, 'scratchpad-entities-section', 'scratchpad-entities', analyzed ? scratchpadList(state.entities, item => item?.name ? `${item.name}${item.state ? ` — ${item.state}` : ''}${item.agenda ? ` · Agenda: ${item.agenda}` : ''}` : '', '') : '');
    scratchpadText(board, 'scratchpad-ledger', analyzed ? (state.plannerContract === 14 ? state.plannerMemory : state.contextLedger) : '', 'No current continuity memory yet.');
    scratchpadText(board, 'scratchpad-notes', campaign ? campaignAuthorInstructions(state).join('\n\n')
        : scratchpadList(state.userNotes, item => item?.text ? `[${String(item.kind || 'note').toUpperCase()}] ${item.text}` : '', ''), 'No user notes.');
    // Legacy data remains stored for migration, never displayed as freshly
    // generated by the replacement planner.
    for (const role of ['scratchpad-scene', 'scratchpad-frame', 'scratchpad-lore', 'scratchpad-hidden-motives',
        'scratchpad-response-audit', 'scratchpad-continuity-processes', 'scratchpad-entities', 'scratchpad-ledger']) {
        const section = board.querySelector(`[data-role="${role}"]`)?.closest('section');
        if (section) section.hidden = campaign || state.plannerContract === 14 || !board.querySelector(`[data-role="${role}"]`)?.textContent.trim();
    }
}
async function resetState({ rebuilding = false } = {}) {
    activatedStoryContext.clear();
    generationGuideSelection = null;
    let context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    try { plannerStorage()?.removeItem(`${CAMPAIGN_ATTEMPT_KEY}:${chatId}`); }
    catch { /* Chat metadata remains authoritative when shared storage is unavailable. */ }
    try { plannerStorage()?.removeItem(`${FUTURE_ATTEMPT_KEY}:${chatId}`); } catch { /* metadata fallback */ }
    context.updateChatMetadata({ ...context.chatMetadata, [FUTURE_KEY]: null, [FUTURE_ATTEMPT_KEY]: null,
        [FUTURE_RECEIPTS_KEY]: [], taleFairyFutureReassessment: null,
        [PLANNING_EPOCH_KEY]: `${Date.now()}-${Math.random()}`, [GENERATION_CONTEXT_KEY]: null, [REPLACEMENT_PENDING_KEY]: null,
        [CAMPAIGN_ATTEMPT_KEY]: null });
    context = currentContext();
    if (rebuilding) {
        interruptAnalysis('A Full Rebuild replaced the previous Tale Fairy analysis.', 'Clearing old guide…');
    } else {
        stopAnalysis();
    }
    pendingRequestVerification = null;
    const cachedVerification = getSettings().lastProviderBoundVerification;
    if (cachedVerification?.chatId === String(context.getCurrentChatId?.() || '')) {
        delete getSettings().lastProviderBoundVerification;
        saveSettingsDebounced();
    }
    // SillyTavern merges chat metadata by default. Omitting STATE_KEY from a
    // normal update therefore leaves the previous Tale Fairy state intact.
    // Replacement mode removes only our key from the complete current
    // metadata snapshot while preserving every other chat/extension field.
    const visibleState = rebuilding
        ? await persistRebuildPending(context)
        : defaultState();
    if (!rebuilding) context.updateChatMetadata(clearState(context.chatMetadata), true);
    clearPromptManagerInjection(promptManager);
    setExtensionPrompt(PROMPT_KEY, '', 0, 0);
    renderBoard(visibleState);
    renderAnalysisActivity(rebuilding ? 'Old guide deleted · Full Rebuild saved as pending' : 'Guide state deleted', rebuilding);
    await context.saveMetadata?.();
}

async function rebuildGuideState() {
    if (campaignMode()) return startCampaignPlanning({ rebuild: true });
    // Delete the old guide first, but retain a content-free pending marker so a
    // failed or interrupted request resumes as a Full Rebuild after a reload.
    await resetState({ rebuilding: true });
    renderAnalysisActivity('Old guide deleted · starting Full Rebuild…', true);
    return analyzeNow({ force: true, rebuild: true, waitForContinuity: true });
}

async function reevaluateGuideState() {
    let context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    await warmPlotWorldInputs(context);
    context = currentContext();
    if (String(context.getCurrentChatId?.() || '') !== chatId) return loadState(context.chatMetadata);
    const replacement = replacementPlanningDeferred(context);
    const messages = replacement ? messagesFromChat(context.chat || []).slice(0, context.chatMetadata[REPLACEMENT_PENDING_KEY].messageCount) : null;
    if (replacement) {
        deferReplacementPlanning(context, messages, { preserveSelection: true });
        context = currentContext();
    }
    const state = loadState(context.chatMetadata);
    state.plannerSchedule.manualRequested = true;
    const metadata = saveState(context.chatMetadata, state);
    if (replacement) metadata[REPLACEMENT_PENDING_KEY] = { ...metadata[REPLACEMENT_PENDING_KEY],
        repairAttemptedKey: plotInputKey(chatId, messages, generationInputs(context, state)), repairPolicyVersion: 6 };
    context.updateChatMetadata(metadata);
    scheduleVerificationPersistence(context);
    return analyzeNow({ force: true, messages, allowOneAssistantAppend: replacement });
}

function resetSettingsToDefaults(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    if (typeof globalThis.confirm === 'function' && !globalThis.confirm('Reset all Tale Fairy settings to their defaults? Guide state in the current chat will be kept.')) return;
    stopAnalysis();
    pendingRequestVerification = null;
    directModelCache.clear();
    directModelDiscovery.clear();
    const s = getSettings();
    for (const key of Object.keys(s)) delete s[key];
    Object.assign(s, { ...DEFAULT_SETTINGS, fullReviewInterval: DEFAULT_REFRESH_INTERVAL });
    getSettings();
    saveSettingsDebounced();
    refreshConnectionProfiles(root);
    refreshControls(root);
    root?.classList.toggle('is-expanded', Boolean(s.showDirectorNotes));
    updatePrompt(loadState(currentContext().chatMetadata));
    renderBoard();
    renderAnalysisActivity('Settings reset to defaults', false);
}

async function upgradeLegacyPlanIfNeeded() {
    const context = currentContext();
    const rawState = context.chatMetadata?.[STATE_KEY];
    const rawVersion = Math.max(0, Number(rawState?.version) || 0);
    // An interceptor can normalize and save the new version before this startup
    // audit runs. The bootstrap flag must therefore remain an independent
    // migration marker until a fresh planner pass clears it.
    const upgradePending = rawVersion < STATE_VERSION || rawState?.canonBootstrapPending === true;
    const chatId = String(context.getCurrentChatId?.() || '');
    const messages = messagesFromChat(context.chat || []);
    const fingerprint = fingerprintMessages(messages);
    const attemptKey = `${chatId}:${rawVersion}:${Number(rawState?.canonBootstrapPending === true)}:${messages.length}`;
    if (!getSettings().enabled || !chatId || !messages.length || !rawState || !upgradePending || legacyUpgradeAttempts.has(attemptKey)) return;
    legacyUpgradeAttempts.add(attemptKey);
    const stopSequence = analysisStopSequence;
    let upgraded = loadState(context.chatMetadata);
    let completed = false;
    try {
        for (let attempt = 1; attempt <= LEGACY_UPGRADE_MAX_ATTEMPTS; attempt++) {
            const activeContext = currentContext();
            const activeMessages = messagesFromChat(activeContext.chat || []);
            if (!getSettings().enabled
                || analysisStopSequence !== stopSequence
                || String(activeContext.getCurrentChatId?.() || '') !== chatId
                || fingerprintMessages(activeMessages) !== fingerprint) return;
            const activity = rawState?.canonBootstrapPending === true && rawVersion >= STATE_VERSION
                ? `Resuming pending Full Rebuild · attempt ${attempt}/${LEGACY_UPGRADE_MAX_ATTEMPTS}…`
                : `Upgrading legacy Tale Fairy plan v${rawVersion} · attempt ${attempt}/${LEGACY_UPGRADE_MAX_ATTEMPTS}…`;
            renderAnalysisActivity(activity, true);
            upgraded = await analyzeNow({ messages, force: true, rebuild: true });
            const persistedState = currentContext().chatMetadata?.[STATE_KEY];
            const persistedVersion = Math.max(0, Number(persistedState?.version) || 0);
            // Version normalization can happen before a planner pass. A rebuild
            // is only complete once that pass has actually replaced the pending
            // bootstrap state and preserved its extracted canon.
            if (persistedVersion >= STATE_VERSION && persistedState?.canonBootstrapPending !== true) {
                completed = true;
                renderBoard(upgraded);
                renderAnalysisActivity(rawState?.canonBootstrapPending === true ? 'Full Rebuild completed' : 'Legacy plan upgraded', false);
                return;
            }
            if (attempt < LEGACY_UPGRADE_MAX_ATTEMPTS && analysisStopSequence === stopSequence) {
                const delay = 1500 * (2 ** (attempt - 1));
                renderAnalysisActivity(`Upgrade retrying in ${Math.round(delay / 1000)}s · ${lastAnalysisError || 'planner returned no saved plan'}`, true);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
        renderBoard(upgraded);
        renderAnalysisActivity(`Upgrade pending · ${lastAnalysisError || 'planner returned no saved plan'}`, false);
    } finally {
        if (!completed) legacyUpgradeAttempts.delete(attemptKey);
    }
}

async function refreshCurrentPlanIfNeeded() {
    // Opening a card, restoring a page or browsing /random never buys planning.
    // Collect existing work and render saved guidance; actual play and explicit
    // Guide/Rebuild actions own new provider requests.
    let context = currentContext();
    const chatId = String(context.getCurrentChatId?.() || '');
    if (getSettings().enabled && chatId && context.chat?.length) {
        // Rehydrate reference caches for saved guidance. This is a source read,
        // not a model call or a missing-plan repair.
        await warmPlotWorldInputs(context);
        context = currentContext();
        if (chatId !== String(context.getCurrentChatId?.() || '')) return loadState(context.chatMetadata);
    }
    if (getSettings().enabled && migrateCampaignReferences(context)) context = currentContext();
    if (getSettings().enabled) await recoverDetachedPlannerJobs();
    const state = loadState(currentContext().chatMetadata);
    updatePrompt(state);
    renderBoard(state);
    return state;
}

async function mountUI() {
    const s = getSettings();
    const target = document.querySelector('#extensions_settings2')
        || document.querySelector('#extensions_settings');
    if (!target || document.querySelector(`#${EXTENSION_ID}-settings`)) return Boolean(target);
    if (uiMountPromise) return uiMountPromise;

    uiMountPromise = (async () => {
    // Load the template relative to this module so the extension works from
    // third-party/Tale-Fairy as well as any legacy installation directory.
    const response = await fetch(new URL(`./settings.html?v=${RUNTIME_VERSION}&progress=1&working-plan=1&soft-targets=1&story-map=1&story-goal=2&full-rebuild=1&concise-arcs=1&ensemble-pressure=1&story-cards=1&fresh-summary=1&future-cards=1&future-controls=1&causal-futures=1&continuous-guidance=2&chat-maintenance=1&canon-research=4&retry-wait=1`, import.meta.url));
    if (!response.ok) {
        throw new Error(`Could not load Tale Fairy settings: ${response.status} ${response.statusText}`);
    }
    const html = await response.text();
    const mountTarget = document.querySelector('#extensions_settings2')
        || document.querySelector('#extensions_settings');
    if (!mountTarget || document.querySelector(`#${EXTENSION_ID}-settings`)) return Boolean(mountTarget);
    mountTarget.insertAdjacentHTML('beforeend', html);
    const root = document.querySelector(`#${EXTENSION_ID}-settings`);
    root.querySelector('[data-setting="enabled"]').checked = s.enabled;
    root.querySelector('[data-setting="reasoning"]').value = campaignMode() ? s.analysisReasoningMode : 'off';
    root.querySelector('[data-setting="temperature-slider"]').value = s.analysisTemperature;
    root.querySelector('[data-setting="temperature"]').value = s.analysisTemperature;
    root.querySelector('[data-setting="model"]').value = s.analysisModel;
    root.querySelector('[data-setting="url"]').value = s.analysisUrl;
    root.querySelector('[data-setting="continuity"]').checked = Boolean(s.continuityIntegration);
    for (const [control, key] of [['writer-target', 'writerContextTokens'], ['planner-input', 'plannerInputTokens'], ['memory-context', 'memoryContextTokens'], ['planner-response', 'plannerResponseTokens'], ['planner-retry-wait', 'plannerRetryWaitMinutes']]) {
        const field = root.querySelector(`[data-setting="${control}"]`);
        if (field) field.value = s[key];
    }
    const planningDepth = root.querySelector('[data-setting="planning-depth"]');
    if (planningDepth) planningDepth.value = s.planningDepth;
    for (const [control, key] of [['automatic-planning', 'automaticPlanning'], ['early-reviews', 'earlyReviews']]) {
        const field = root.querySelector(`[data-setting="${control}"]`);
        if (field) field.checked = s[key] === true;
    }

    root.querySelector('[data-setting="planner-context"]').value = s.plannerContextTokens;
    root.querySelector('[data-setting="injection-position"]').value = s.injectionPosition;
    root.querySelector('[data-setting="injection-depth"]').value = s.injectionDepth;
    root.querySelector('[data-setting="injection-role"]').value = s.injectionRole;
    root.querySelector('[data-setting="note"]').value = '';
    const save = () => { saveSettingsDebounced(); updatePrompt(loadState(currentContext().chatMetadata)); refreshControls(root); };
    const invalidatePlanner = () => {
        generationRevision++;
        cancelRunningAnalysis('Planner settings changed during analysis.', 'Settings changed');
    };
    root.querySelector('[data-setting="enabled"]').addEventListener('change', e => {
        s.enabled = e.target.checked;
        if (!s.enabled) stopAnalysis();
        save();
    });
    root.querySelector('[data-setting="pacing"]').addEventListener('change', e => {
        invalidatePlanner();
        const context = currentContext();
        const state = loadState(context.chatMetadata);
        const keepPreparation = preparedReady(state, messagesFromChat(context.chat || []), context);
        state.pacing = { ...state.pacing, mode: e.target.value };
        if (keepPreparation) state.preparedWorld = stampPreparedWorld(state.preparedWorld, {
            ...state.preparedWorld.source,
            inputsKey: plotInputKey(String(context.getCurrentChatId?.() || ''), [], generationInputs(context, state)),
        });
        generationGuideSelection = null;
        context.updateChatMetadata(saveState(context.chatMetadata, state));
        updatePrompt(state);
        renderBoard(state);
        scheduleVerificationPersistence(context);
        void queueLatestAnalysis({ chatId: String(context.getCurrentChatId?.() || '') });
    });
    root.querySelector('[data-setting="connection"]').addEventListener('change', e => { invalidatePlanner(); applyAnalysisConnectionChoice(e.target.value, s); save(); });
    root.querySelector('[data-setting="reasoning"]').addEventListener('change', e => { invalidatePlanner(); s.analysisReasoningMode = normalizeReasoningMode(e.target.value); save(); });
    const updateTemperature = value => {
        s.analysisTemperature = normalizePlannerTemperature(value);
        root.querySelector('[data-setting="temperature-slider"]').value = s.analysisTemperature;
        root.querySelector('[data-setting="temperature"]').value = s.analysisTemperature;
        invalidatePlanner();
        save();
    };
    root.querySelector('[data-setting="temperature-slider"]').addEventListener('input', e => updateTemperature(e.target.value));
    root.querySelector('[data-setting="temperature"]').addEventListener('change', e => updateTemperature(e.target.value));
    root.querySelector('[data-setting="model"]').addEventListener('change', e => { invalidatePlanner(); s.analysisModel = e.target.value.trim(); rememberDirectSettings(s); save(); });
    root.querySelector('[data-setting="model-list"]').addEventListener('change', e => {
        const model = String(e.target.value || '').trim();
        if (!model) return;
        invalidatePlanner();
        s.analysisModel = model;
        rememberDirectSettings(s);
        save();
    });
    root.querySelector('[data-setting="url"]').addEventListener('change', e => {
        invalidatePlanner();
        directModelCache.delete(directModelCacheKey(s));
        s.analysisUrl = e.target.value.trim();
        rememberDirectSettings(s);
        save();
    });
    root.querySelector('[data-setting="continuity"]').addEventListener('change', e => { invalidatePlanner(); s.continuityIntegration = e.target.checked; save(); });
    for (const [control, key] of [['automatic-planning', 'automaticPlanning'], ['early-reviews', 'earlyReviews']]) {
        root.querySelector(`[data-setting="${control}"]`)?.addEventListener('change', e => { s[key] = e.target.checked; save(); });
    }
    root.querySelector('[data-setting="writer-target"]').addEventListener('change', e => {
        s.writerContextTokens = Math.max(1, Math.floor(Number(e.target.value) || DEFAULT_SETTINGS.writerContextTokens)); e.target.value = s.writerContextTokens; save(); renderBoard();
    });
    root.querySelector('[data-setting="future-enabled"]').addEventListener('change', e => {
        s.futureEnabled = e.target.checked; save();
        if (!s.futureEnabled) void disableFuturePlanning();
        renderFutureBoard();
    });
    root.querySelector('[data-setting="future-interval"]').addEventListener('change', e => {
        s.futureInterval = futureInterval(e.target.value); e.target.value = s.futureInterval; save();
    });
    root.querySelector('[data-setting="future-canon"]').addEventListener('change', e => {
        s.futureCanon = e.target.checked; save(); renderFutureBoard();
    });
    root.querySelector('[data-setting="future-background"]').addEventListener('change', e => {
        s.futureBackground = e.target.checked;
        generationGuideSelection = null;
        save(); renderBoard();
    });
    root.querySelector('[data-setting="future-capacity"]').addEventListener('change', e => {
        s.futureCapacity = futureCapacity(e.target.value); e.target.value = s.futureCapacity; save(); renderFutureBoard();
    });
    root.querySelector('[data-setting="full-review-interval"]').addEventListener('change', e => { s.fullReviewInterval = campaignMode()
        ? Math.max(1, Math.floor(Number(e.target.value) || DEFAULT_REFRESH_INTERVAL))
        : normalizePlannerSchedule({ refreshInterval: e.target.value }).refreshInterval; e.target.value = s.fullReviewInterval; save(); });
    // Input, window and depth size planner requests, so they restart in-flight
    // work. Memory and response targets are soft: a paid response still finishes.
    root.querySelector('[data-setting="planning-depth"]').addEventListener('change', e => { invalidatePlanner(); s.planningDepth = normalizePlanningDepth(e.target.value); e.target.value = s.planningDepth; save(); });
    root.querySelector('[data-setting="planner-context"]').addEventListener('change', e => { invalidatePlanner(); s.plannerContextTokens = normalizePlannerContext(e.target.value); e.target.value = s.plannerContextTokens; save(); });
    root.querySelector('[data-setting="planner-input"]').addEventListener('change', e => { invalidatePlanner(); s.plannerInputTokens = Math.max(0, Math.floor(Number(e.target.value) || 0)); e.target.value = s.plannerInputTokens; save(); });
    for (const [control, key] of [['memory-context', 'memoryContextTokens'], ['planner-response', 'plannerResponseTokens']]) {
        root.querySelector(`[data-setting="${control}"]`).addEventListener('change', e => { s[key] = Math.max(0, Math.floor(Number(e.target.value) || 0)); e.target.value = s[key]; save(); });
    }
    // Read when a planner request is submitted, so it never restarts in-flight work.
    root.querySelector('[data-setting="planner-retry-wait"]').addEventListener('change', e => { s.plannerRetryWaitMinutes = normalizePlannerRetryWait(e.target.value); e.target.value = s.plannerRetryWaitMinutes; save(); });
    root.querySelector('[data-setting="injection-position"]').addEventListener('change', e => { s.injectionPosition = e.target.value; save(); });
    root.querySelector('[data-setting="injection-depth"]').addEventListener('change', e => { s.injectionDepth = Math.min(100, Math.max(0, Number(e.target.value) || 0)); e.target.value = s.injectionDepth; save(); });
    root.querySelector('[data-setting="injection-role"]').addEventListener('change', e => { s.injectionRole = e.target.value; save(); });
    root.querySelector('[data-action="save-key"]')?.addEventListener('click', async () => {
        const value = root.querySelector('[data-setting="key"]').value.trim();
        if (!value) return;
        invalidatePlanner();
        const slot = s.analysisProvider === 'openrouter' ? SECRET_KEYS.OPENROUTER : SECRET_KEYS.CUSTOM;
        s.analysisSecretId = await writeSecret(slot, value, 'Tale Fairy analysis key');
        root.querySelector('[data-setting="key"]').value = '';
        save();
    });
    root.querySelector('[data-action="fetch-models"]').addEventListener('click', () => void fetchDirectModels(root));
    refreshConnectionProfiles(root);
    root.querySelector('[data-action="guide"]').addEventListener('click', async () => {
        await reevaluateGuideState();
        renderBoard();
    });
    root.querySelector('[data-action="rebuild"]').addEventListener('click', async () => {
        await rebuildGuideState();
        renderBoard();
    });
    root.querySelector('[data-action="plan-future"]').addEventListener('click', async () => {
        try { await planFutureNow(); }
        catch (error) { recordPlannerProblem('Future outlook', error); root.querySelector('[data-role="future-status"]').textContent = `Future planning failed: ${error.message}`; }
    });
    root.querySelector('[data-action="reroll-future"]').addEventListener('click', async () => {
        try { await planFutureNow('reroll'); }
        catch (error) { recordPlannerProblem('Future outlook', error); root.querySelector('[data-role="future-status"]').textContent = `Future reroll failed: ${error.message}`; }
    });
    root.querySelector('[data-action="stop"]').addEventListener('click', stopAnalysis);
    root.querySelector('[data-action="clear-problems"]')?.addEventListener('click', clearPlannerProblems);
    root.querySelector('[data-action="check-storage"]')?.addEventListener('click', () => void runChatMaintenance());
    mountResearchControls(root);
    root.querySelector('[data-action="reset-settings"]').addEventListener('click', () => resetSettingsToDefaults(root));
    root.querySelector('[data-action="reset"]').addEventListener('click', resetState);
    root.querySelector('[data-action="note"]').addEventListener('click', async () => {
        const text = root.querySelector('[data-setting="note"]').value.trim();
        if (!text) return;
        const submittedAt = Date.now();
        let finalResult = await analyzeNow({ note: text, force: true });
        if (finalResult.noteNeedsClarification) {
            const answer = globalThis.prompt?.('Tale Fairy is unsure how to apply this instruction. Enter: suggest, correct, establish, or forbid.', 'suggest')?.trim().toLowerCase();
            const kind = ['suggest', 'correct', 'establish', 'forbid'].includes(answer) ? answer : '';
            if (kind) finalResult = await persistClarifiedNote(text, kind);
            else renderAnalysisActivity('Instruction not applied', false);
        }
        const saved = [...finalResult.userNotes, ...(finalResult.campaignInstructions || [])].some(item => item.at >= submittedAt);
        if (saved) root.querySelector('[data-setting="note"]').value = '';
        renderBoard();
    });
    root.querySelector('[data-action="board"]').addEventListener('click', () => { s.showDirectorNotes = !s.showDirectorNotes; root.classList.toggle('is-expanded', s.showDirectorNotes); saveSettingsDebounced(); });
    root.classList.toggle('is-expanded', Boolean(s.showDirectorNotes));
    refreshControls(root);
    const planning = Boolean(analysisPromise || campaignHostWork || campaignSession?.pending);
    renderAnalysisActivity(planning ? 'Planning…' : 'Ready', planning);
    renderInjectionActivity();
    renderStorageMigration();
    renderBoard();
    return true;
    })().finally(() => { uiMountPromise = null; });
    return uiMountPromise;
}

function stopUIMountObserver() {
    uiMountObserver?.disconnect();
    uiMountObserver = null;
    if (uiMountTimeout) clearTimeout(uiMountTimeout);
    uiMountTimeout = null;
}

function startUIMounting() {
    if (document.querySelector(`#${EXTENSION_ID}-settings`)) {
        stopUIMountObserver();
        return;
    }
    const attemptMount = () => {
        void mountUI().then(mounted => {
            if (mounted && document.querySelector(`#${EXTENSION_ID}-settings`)) stopUIMountObserver();
        }).catch(error => console.warn(`[${EXTENSION_ID}] settings UI was not mounted`, error));
    };
    if (!uiMountObserver && document.documentElement) {
        uiMountObserver = new MutationObserver(attemptMount);
        uiMountObserver.observe(document.documentElement, { childList: true, subtree: true });
        uiMountTimeout = setTimeout(stopUIMountObserver, UI_MOUNT_TIMEOUT_MS);
    }
    attemptMount();
}

// The panel states the sizes the window and depth produce, overrides included.
// A provider limit is not looked up here; the request path applies a smaller one.
function plannerBudgetSummary(settings) {
    const budgets = resolvePlannerBudgets(settings);
    const count = value => Number(value).toLocaleString();
    return `Planner sizes at ${budgets.depth} depth: about ${count(budgets.input)} input tokens per pass (${count(budgets.rebuildInput)} for a Full rebuild), of which up to ${count(budgets.memory)} are memory. Responses aim for ${count(budgets.response.review)} tokens (${count(budgets.response.setup)} for a fresh plan).`;
}

function refreshControls(root = document.querySelector(`#${EXTENSION_ID}-settings`)) {
    if (!root) return;
    const s = getSettings();
    root.querySelector('[data-setting="pacing"]').value = loadState(currentContext().chatMetadata).pacing.mode;
    const source = s.analysisSource;
    const direct = source === 'direct' || source === 'openrouter';
    root.querySelector('[data-setting="enabled"]').checked = Boolean(s.enabled);
    root.querySelector('[data-setting="temperature-slider"]').value = s.analysisTemperature;
    root.querySelector('[data-setting="temperature"]').value = s.analysisTemperature;
    root.querySelector('[data-setting="connection"]').value = analysisConnectionChoice(s);
    root.querySelector('[data-source-panel="direct"]').hidden = !direct;
    root.querySelector('[data-setting="model"]').value = s.analysisModel;
    root.querySelector('[data-setting="url"]').value = s.analysisUrl;
    root.querySelector('[data-setting="continuity"]').checked = Boolean(s.continuityIntegration);
    const campaign = campaignMode();
    const reviewInterval = root.querySelector('[data-setting="full-review-interval"]');
    const futureEnabled = root.querySelector('[data-setting="future-enabled"]');
    if (futureEnabled) futureEnabled.checked = s.futureEnabled !== false;
    const futureCanon = root.querySelector('[data-setting="future-canon"]');
    if (futureCanon) futureCanon.checked = s.futureCanon !== false;
    const futureBackground = root.querySelector('[data-setting="future-background"]');
    if (futureBackground) futureBackground.checked = s.futureBackground === true;
    const futureCount = root.querySelector('[data-setting="future-capacity"]');
    if (futureCount) futureCount.value = futureCapacity(s.futureCapacity);
    const futureCadence = root.querySelector('[data-setting="future-interval"]');
    if (futureCadence) futureCadence.value = futureInterval(s.futureInterval);
    reviewInterval.min = campaign ? '1' : '3';
    reviewInterval.max = campaign ? '' : '20';
    reviewInterval.value = s.fullReviewInterval;
    const campaignHelp = root.querySelector('[data-role="campaign-budget-help"]');
    if (campaignHelp) campaignHelp.hidden = !campaign;
    for (const [control, key] of [['writer-target', 'writerContextTokens'], ['planner-input', 'plannerInputTokens'], ['memory-context', 'memoryContextTokens'], ['planner-response', 'plannerResponseTokens'], ['planner-retry-wait', 'plannerRetryWaitMinutes']]) {
        const field = root.querySelector(`[data-setting="${control}"]`);
        if (field) field.value = s[key];
    }
    const planningDepth = root.querySelector('[data-setting="planning-depth"]');
    if (planningDepth) planningDepth.value = s.planningDepth;
    // Derived sizes are opaque unless the panel states them.
    const budgetSummary = root.querySelector('[data-role="planner-budgets"]');
    if (budgetSummary) budgetSummary.textContent = plannerBudgetSummary(s);
    for (const [control, key] of [['automatic-planning', 'automaticPlanning'], ['early-reviews', 'earlyReviews']]) {
        const field = root.querySelector(`[data-setting="${control}"]`);
        if (field) field.checked = s[key] === true;
    }

    root.querySelector('[data-setting="planner-context"]').value = s.plannerContextTokens;
    root.querySelector('[data-setting="injection-position"]').value = s.injectionPosition;
    root.querySelector('[data-setting="injection-depth"]').value = s.injectionDepth;
    root.querySelector('[data-setting="injection-role"]').value = s.injectionRole;
    root.querySelector('[data-placement-depth]').hidden = s.injectionPosition !== 'at-depth';
    const directTitle = root.querySelector('[data-role="direct-title"]');
    if (directTitle) directTitle.textContent = source === 'openrouter' ? 'Direct OpenRouter planner API' : 'Direct planner API · OpenAI-compatible or Anthropic-format';
    const saved = Boolean(s.analysisSecretId) && Object.values(secret_state || {}).some(list => Array.isArray(list) && list.some(item => item?.id === s.analysisSecretId));
    const keyStatus = root.querySelector('[data-role="key-status"]');
    if (keyStatus) keyStatus.textContent = saved ? 'A password/key is saved in SillyTavern.'
        : source === 'openrouter' ? 'No planner key saved. The public model catalog needs no key; generation requires an OpenRouter key.'
            : 'No password/key saved; keyless endpoints are supported.';
    renderDirectModelOptions(root);
    refreshResearchControls(root);
}

export async function livingWorldGuideGenerateInterceptor(_chat, _contextSize, _abort, type) {
    activeGenerationType = String(type || '');
    renderInjectionActivity(!getSettings().enabled ? 'Disabled'
        : isStoryGeneration(type) ? 'Preparing plot context' : 'Not used for this request type');
    const context = currentContext();
    if (!isStoryGeneration(activeGenerationType) || !getSettings().enabled) {
        updatePrompt(loadState(context.chatMetadata));
        return;
    }
    const state = prepareAuthorContract(loadState(context.chatMetadata), type);
    // Normal planning never blocks generation. The completed-turn guide is
    // already in metadata and the latest user action has absolute priority.
    prepareGenerationGuide(state, type);
    // Planning is strictly ahead-of-time. Never spend roleplay-generation
    // latency on a planner request. A local plot anchor is always available;
    // unverified world facts are withheld and replacements reuse their packet.
    updatePrompt(state);
    renderBoard(state);
}

// SillyTavern resolves manifest.generate_interceptor through globalThis.
// Keep the named export for module consumers while also supporting the host
// interceptor registry used by current and older builds.
globalThis.livingWorldGuideGenerateInterceptor = livingWorldGuideGenerateInterceptor;

function bindContinuityBridge() {
    const bridge = getSettings().continuityIntegration ? globalThis.continuityMemoryBridge : null;
    if (bridge && bridge === continuityBoundBridge) return;
    continuityUnsubscribe?.();
    continuityUnsubscribe = null;
    continuityBoundBridge = null;
    continuityReplacementRevision = 0;
    if (typeof bridge?.subscribe !== 'function') return;
    continuityBoundBridge = bridge;
    continuityUnsubscribe = bridge.subscribe(snapshot => {
        const context = currentContext();
        if (!getSettings().continuityIntegration) return;
        if (replacementPlanningDeferred(context)) return;
        const chatId = String(context.getCurrentChatId?.() || '');
        if (!chatId || String(snapshot?.chatId || '') !== chatId || snapshot?.status !== 'current') return;
        const revision = Number(snapshot.revision || 0);
        if (!revision || revision <= continuityReplacementRevision) return;
        continuityReplacementRevision = revision;
        if (campaignMode(context)) {
            readCampaignContinuity(context, bridge);
            renderBoard();
            // Creative cards read available memory on their next scheduled
            // review. A memory publication is not a planning trigger.
            if (OWNED_SCHEMA.name.startsWith('tale_fairy_story_director_')) return;
            // CM publications may arrive after the reply. Let the existing
            // interval/attempt policy decide; never reconcile legacy notebooks
            // or start an extra pass for every memory publication.
            void analyzeCampaignNow();
            return;
        }
        let state = loadState(context.chatMetadata);
        const reconciled = reconcileStateWithContinuity(state, {
            planningEvidence: Array.isArray(snapshot.planningEvidence) ? snapshot.planningEvidence : [],
        });
        if (reconciled.changed) {
            state = reconciled.state;
            context.updateChatMetadata(saveState(context.chatMetadata, state));
            updatePrompt(state);
            renderBoard(state);
            if (typeof context.saveMetadata === 'function') {
                void context.saveMetadata().catch(error => console.warn(`[${EXTENSION_ID}] Could not persist Continuity reconciliation`, error));
            }
        }
        // lastInject means the direction is eligible, not that it reached a
        // generation request. Only the request-selection lifecycle marks use.
        const planAlreadyUsed = Boolean(pendingRequestVerification || generationGuideSelection);
        if (planAlreadyUsed && !analysisPromise) return;
        if (analysisPromise) {
            if (Number(state.continuityRevisionUsed || 0) >= revision) return;
            void queueLatestAnalysis({ chatId, note: null, allowStaleContinuity: false });
            return;
        }
        if (Number(state.continuityRevisionUsed || 0) >= revision) return;
        void queueLatestAnalysis({ chatId, allowStaleContinuity: false });
    });
}

// The generation interceptor runs before SillyTavern assembles the provider
// payload. Verify the finished request too and insert the current dynamic guide
// if another prompt path omitted it.
eventSource.on(event_types.CHAT_COMPLETION_PROMPT_READY, ensureChatCompletionRequestGuidance);
eventSource.on(event_types.CHAT_COMPLETION_SETTINGS_READY, ensureProviderChatRequestGuidance);
eventSource.on(event_types.GENERATE_AFTER_COMBINE_PROMPTS, ensureTextCompletionRequestGuidance);
if (event_types.WORLD_INFO_ACTIVATED) eventSource.on(event_types.WORLD_INFO_ACTIVATED, entries => {
    if (getSettings().enabled && isStoryGeneration(activeGenerationType)) activatedStoryContext.capture(currentContext(), entries);
});
eventSource.on(event_types.GENERATION_STARTED, (type, _options, dryRun) => {
    if (dryRun) return;
    storyGenerationInProgress = isStoryGeneration(type);
    if (isStoryGeneration(type)) activatedStoryContext.clear();
    clearAutomaticReplyRepair();
    activeGenerationType = String(type || '');
    if (type === 'swipe' || type === 'regenerate') {
        deferReplacementPlanning();
        // Reusing a packet with only fallback text is not a completed plan.
        // Start its bounded repair without making story generation wait.
        const repairChatId = String(currentContext().getCurrentChatId?.() || '');
        const stopSequence = analysisStopSequence;
        setTimeout(() => {
            if (stopSequence !== analysisStopSequence || repairChatId !== String(currentContext().getCurrentChatId?.() || '')) return;
            void repairDeferredReplacementPlan();
        }, 0);
    } else if (isStoryGeneration(type)) {
        const context = currentContext();
        // Continue is a real continuation, unlike a replacement. Release the
        // deferred selected reply even when no new user message was appended.
        if (context.chatMetadata?.[REPLACEMENT_PENDING_KEY] && (type === 'continue' || !replacementPlanningDeferred(context))) {
            context.updateChatMetadata({ ...context.chatMetadata, [REPLACEMENT_PENDING_KEY]: null });
            void queueLatestAnalysis({ chatId: String(context.getCurrentChatId?.() || ''), allowStaleContinuity: true });
        }
    }
    if (!isStoryGeneration(type)) updatePrompt(loadState(currentContext().chatMetadata));
    recordRuntimeStage('generation-started', { generationType: activeGenerationType });
});
eventSource.on(event_types.GENERATION_ENDED, () => {
    activeGenerationType = '';
    storyGenerationInProgress = false;
    if (boardRenderPending) {
        boardRenderPending = false;
        setTimeout(() => renderBoard(), 0);
    }
    recordRuntimeStage('generation-ended');
    // MESSAGE_RECEIVED is the primary successor trigger, but some stopped or
    // empty generations do not emit it consistently. Recheck after the host
    // finishes committing the result so Tale Fairy cannot remain stranded
    // with only a used/stale direction.
    const scheduledChatId = String(currentContext().getCurrentChatId?.() || '');
    const stopSequence = analysisStopSequence;
    setTimeout(() => {
        const context = currentContext();
        const chatId = String(context.getCurrentChatId?.() || '');
        const messages = messagesFromChat(context.chat || []);
        const state = loadState(context.chatMetadata);
        if (stopSequence !== analysisStopSequence || chatId !== scheduledChatId
            || !getSettings().enabled || !chatId || !messages.length) return;
        if (replacementPlanningDeferred(context)) {
            void repairDeferredReplacementPlan();
            return;
        }
        if (isDirectionCurrent(state, messages, chatId)) return;
        void queueLatestAnalysis({ chatId, allowStaleContinuity: true });
    }, 0);
});

if (event_types.GENERATION_STOPPED) eventSource.on(event_types.GENERATION_STOPPED, () => {
    storyGenerationInProgress = false;
    clearAutomaticReplyRepair();
    activeGenerationType = '';
    recordRuntimeStage('generation-stopped');
    clearTranscriptRefresh();
    if (pendingRequestVerification) renderInjectionActivity('Generation stopped · reply not confirmed');
    pendingRequestVerification = null;
    generationGuideSelection = null;
    renderBoard();
    // Some host paths emit GENERATION_STOPPED without MESSAGE_RECEIVED or a
    // reliable trailing GENERATION_ENDED. Recover the successor directly so
    // the board cannot remain stranded on a consumed direction.
    const scheduledChatId = String(currentContext().getCurrentChatId?.() || '');
    const stopSequence = analysisStopSequence;
    setTimeout(() => {
        const context = currentContext();
        const chatId = String(context.getCurrentChatId?.() || '');
        const messages = messagesFromChat(context.chat || []);
        const state = loadState(context.chatMetadata);
        if (stopSequence !== analysisStopSequence || chatId !== scheduledChatId
            || !getSettings().enabled || !chatId || !messages.length) return;
        if (replacementPlanningDeferred(context)) {
            void repairDeferredReplacementPlan();
            return;
        }
        if (isDirectionCurrent(state, messages, chatId)) return;
        void queueLatestAnalysis({ chatId, allowStaleContinuity: true });
    }, 0);
});
eventSource.on(event_types.MESSAGE_RECEIVED, (_messageId, type) => {
    if (type === 'first_message') {
        generationGuideSelection = null;
        updatePrompt(loadState(currentContext().chatMetadata));
        renderBoard();
        return;
    }
    if (campaignMode()) {
        confirmReturnedReplyUsedGuidance();
        generationGuideSelection = null;
        const state = loadState(currentContext().chatMetadata);
        updatePrompt(state);
        renderBoard(state);
        void analyzeCampaignNow({ acceptedPlay: true });
        return;
    }
    const receivedChatId = String(currentContext().getCurrentChatId?.() || '');
    const supersededIntent = analysisPromise ? activeAnalysisIntent : null;
    if (!retryPlannerActive() && !runningSourceHasOnlyAppends()) generationRevision++;
    confirmReturnedReplyUsedGuidance();
    generationGuideSelection = null;
    const context = currentContext();
    if (String(context.getCurrentChatId?.() || '') !== receivedChatId) return;
    const messages = messagesFromChat(context.chat || []);
    const state = loadState(context.chatMetadata);
    const turn = assistantTurnNumber(messages);
    const responseKey = `${String(context.getCurrentChatId?.() || '')}:${turn}`;
    const replacement = replacementPlanningDeferred(context) || state.plannerSchedule.lastCountedResponseKey === responseKey;
    if (!replacement) state.plannerSchedule = markAssistantTurn(state.plannerSchedule, responseKey);
    const decision = plannerRefreshDecision({ state, messages, event: replacement ? 'replacement' : 'turn', swipe: replacement });
    state.plannerSchedule = withRefreshReason(state.plannerSchedule, decision);
    context.updateChatMetadata(saveState(context.chatMetadata, state));
    updatePrompt(state);
    renderBoard(state);
    const unusableReply = classifyAssistantReply(messages);
    if (getSettings().enabled
        && unusableReply.unusable
        && !replyRepairInFlight
        && state.replyRepair.attemptedResponseKey !== responseKey) {
        state.replyRepair = {
            attemptedResponseKey: responseKey,
            reason: unusableReply.reason,
            attemptedAt: Date.now(),
        };
        context.updateChatMetadata(saveState(context.chatMetadata, state));
        scheduleAutomaticReplyRepair({
            chatId: String(context.getCurrentChatId?.() || ''),
            responseKey,
            reason: unusableReply.reason,
        });
    }
    // Replacement replies defer their successor until a real continuation.
    // All automatic scheduling paths share the same persisted deferral guard.
    const freshDirectionNeeded = !isDirectionCurrent(state, messages, String(context.getCurrentChatId?.() || ''));
    if (!replacement && getSettings().enabled && (decision.shouldRun || supersededIntent || freshDirectionNeeded)) {
        void queueLatestAnalysis({
            ...supersededIntent,
            chatId: String(context.getCurrentChatId?.() || ''),
            allowStaleContinuity: true,
        });
    }
});
if (event_types.MESSAGE_SENT) eventSource.on(event_types.MESSAGE_SENT, () => {
    // analyzeNow allows exactly one appended user turn. Keep that completed-
    // response plan alive while the next reply generates instead of cancelling
    // the only planner call before it can ever persist in a fast conversation.
    generationGuideSelection = null;
    const context = currentContext();
    const messages = messagesFromChat(context.chat || []);
    if (context.chatMetadata?.[REPLACEMENT_PENDING_KEY] && !replacementPlanningDeferred(context)) {
        context.updateChatMetadata({ ...context.chatMetadata, [REPLACEMENT_PENDING_KEY]: null });
        void queueLatestAnalysis({ chatId: String(context.getCurrentChatId?.() || ''), allowStaleContinuity: true });
    }
    if (analysisPromise && activeAnalysisMessageCount && exceedsAppendAllowance(activeAnalysisMessageCount, messages.length)) {
        if (!runningSourceHasOnlyAppends(context)) generationRevision++;
        void queueLatestAnalysis({ chatId: String(context.getCurrentChatId?.() || '') });
    }
    // The generation interceptor prepares the packet after the user message
    // has been appended. Do not build it once here and then repeat the work.
    if (!storyGenerationInProgress) {
        const state = prepareAuthorContract(loadState(context.chatMetadata));
        updatePrompt(state);
        renderBoard(state);
    }
});
for (const event of [event_types.MESSAGE_EDITED, event_types.MESSAGE_UPDATED, event_types.MESSAGE_DELETED]) {
    if (event) eventSource.on(event, () => {
        if (event === event_types.MESSAGE_DELETED || event === event_types.MESSAGE_EDITED) {
            const context = currentContext();
            const messages = generationRetrySource(messagesFromChat(context.chat || []), event === event_types.MESSAGE_EDITED);
            const chatId = String(context.getCurrentChatId?.() || '');
            const key = plotInputKey(chatId, messages, generationInputs(context, loadState(context.chatMetadata)));
            if (cachedGenerationContext(context.chatMetadata?.[GENERATION_CONTEXT_KEY], key, chatId)) {
                deferReplacementPlanning(context, messages);
                updatePrompt(loadState(currentContext().chatMetadata));
                renderBoard();
                return;
            }
        }
        scheduleTranscriptRefresh('The chat changed while Tale Fairy was analyzing.');
    });
}
eventSource.on(event_types.MESSAGE_SWIPED, messageId => {
    clearAutomaticReplyRepair();
    clearTranscriptRefresh();
    const context = currentContext();
    deferReplacementPlanning(context);
    const state = loadState(currentContext().chatMetadata);
    updatePrompt(state);
    renderBoard(state);
    // A discarded wording never advances clocks or spends a planner call.
    // Newly generated replacements reuse the archived response contract.
});
for (const event of [event_types.WORLDINFO_UPDATED, event_types.WORLDINFO_SETTINGS_UPDATED, event_types.CHARACTER_EDITED, event_types.PERSONA_CHANGED, event_types.PERSONA_UPDATED]) {
    if (event) eventSource.on(event, () => {
        if (event !== event_types.WORLDINFO_SETTINGS_UPDATED) activatedStoryContext.clear();
        if (!generationGuideSelection) return;
        const context = currentContext();
        const chatId = String(context.getCurrentChatId?.() || '');
        const messages = generationRetrySource(messagesFromChat(context.chat || []), generationGuideSelection.replacement);
        const key = plotInputKey(chatId, messages, generationInputs(context, loadState(context.chatMetadata)));
        if (generationGuideSelection.inputKey !== key) generationGuideSelection = null;
    });
}
eventSource.on(event_types.CHAT_CHANGED, () => {
    activatedStoryContext.clear();
    clearAutomaticReplyRepair();
    activeGenerationType = '';
    renderInjectionActivity('No request verified in this chat on this page');
    clearTranscriptRefresh();
    pendingRequestVerification = null;
    generationGuideSelection = null;
    generationRevision++;
    cancelRunningAnalysis('The active chat changed while Tale Fairy was analyzing.', 'Ready');
    updatePrompt(loadState(currentContext().chatMetadata));
    // Card browsing only restores saved guidance and collects existing jobs.
    setTimeout(() => {
        renderBoard();
        renderResearch();
        void refreshCurrentPlanIfNeeded();
    }, 0);
});
for (const event of [event_types.CONNECTION_PROFILE_CREATED, event_types.CONNECTION_PROFILE_UPDATED, event_types.CONNECTION_PROFILE_DELETED]) {
    if (event) eventSource.on(event, () => refreshConnectionProfiles());
}
// The Prompt Manager slot holds the current guide between requests for
// SillyTavern's token preview. Nothing that saves or exports prompts may
// carry it out of the page.
// SillyTavern restores the slot from settings.json before extensions load and
// emits nothing afterwards, so empty it here: it belongs to whichever chat was
// open when settings were last saved.
blankSavedPromptMemory(oai_settings?.prompts);
const refillPromptManagerSlot = () => updatePrompt(loadState(currentContext().chatMetadata));
if (event_types.OAI_PRESET_CHANGED_BEFORE) eventSource.on(event_types.OAI_PRESET_CHANGED_BEFORE, event => {
    if (!blankSavedPromptMemory(event?.preset?.prompts) || !event.presetName) return;
    // "New preset" writes its file before announcing the change, and presets
    // saved earlier stay dirty until they are selected.
    Promise.resolve(event.savePreset?.(event.presetName, event.preset, false))
        .catch(error => console.warn(`[${EXTENSION_ID}] Could not remove the guide from preset ${event.presetName}`, error));
});
if (event_types.OAI_PRESET_CHANGED_AFTER) eventSource.on(event_types.OAI_PRESET_CHANGED_AFTER, refillPromptManagerSlot);
if (event_types.OAI_PRESET_IMPORT_READY) eventSource.on(event_types.OAI_PRESET_IMPORT_READY, event => blankSavedPromptMemory(event?.data?.prompts));
if (event_types.OAI_PRESET_EXPORT_READY) eventSource.on(event_types.OAI_PRESET_EXPORT_READY, preset => blankSavedPromptMemory(preset?.prompts));
if (event_types.PRESET_RENAMED) eventSource.on(event_types.PRESET_RENAMED, event => {
    // Renaming ends with a scripted Update. jQuery runs SillyTavern's handler
    // before any listener can see that click, so blank the slot first; the
    // click guard refills it once the file has been built.
    if (event?.apiId === 'openai') clearPromptManagerInjection(promptManager);
});
// "Update preset" and the Prompt Manager export read the live slot without an
// event. The capture phase runs before SillyTavern's own handler builds the file.
globalThis.document?.addEventListener?.('click', event => {
    if (!isUnsavedPromptExport(event.target)) return;
    clearPromptManagerInjection(promptManager);
    setTimeout(refillPromptManagerSlot, 0);
}, true);
// Third-party modules can load before the Extensions settings drawer exists.
// Observe briefly instead of assuming one startup event is late enough.
eventSource.on(event_types.EXTENSIONS_FIRST_LOAD, startUIMounting);
startUIMounting();
bindContinuityBridge();
setTimeout(bindContinuityBridge, 0);
recordRuntimeStage('runtime-loaded');
// Startup and page restoration collect existing work without generating plans.
setTimeout(() => void refreshCurrentPlanIfNeeded(), 0);
const refreshContinuityAvailability = createContinuityAvailabilityMonitor({
    read: () => ({ chatId: String(currentContext().getCurrentChatId?.() || ''),
        enabled: getSettings().continuityIntegration !== false, bridge: globalThis.continuityMemoryBridge }),
    onChange: () => renderBoard(),
});
setInterval(() => {
    // CM may load after our two startup binding attempts. This cached check
    // repairs the subscription and display, never refreshes memory or plans.
    bindContinuityBridge();
    refreshContinuityAvailability();
    void recoverDetachedPlannerJobs();
}, 3000);

// Android may discard or freeze the page while SillyTavern itself remains
// available. Release only this page's wait and Web Lock: the SillyTavern server
// continues the detached model request. A restored or newly loaded page polls
// the retained job and saves its result into chat metadata.
globalThis.addEventListener?.('pagehide', () => {
    interruptAnalysis('Tale Fairy page is shutting down.', '', { detach: true });
});
globalThis.addEventListener?.('pageshow', () => {
    setTimeout(() => void refreshCurrentPlanIfNeeded(), 0);
});
globalThis.addEventListener?.('focus', () => void recoverDetachedPlannerJobs());
globalThis.document?.addEventListener?.('visibilitychange', () => {
    if (globalThis.document.visibilityState === 'visible') void recoverDetachedPlannerJobs();
});
