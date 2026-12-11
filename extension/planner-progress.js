// Allow slower providers and reasoning models to finish a complete plan.
export const PLANNER_RESPONSE_TIMEOUT_MS = 5 * 60 * 1000;
// Whole minutes the server lets one planner attempt stay silent before it
// gives up on that attempt. Content and reasoning count as progress.
export const PLANNER_RETRY_WAIT_MINUTES = Object.freeze({ default: 4, min: 1, max: 30 });

// A blank, malformed or non-positive choice means the default, not zero.
export function normalizePlannerRetryWait(value) {
    const minutes = Math.round(Number(value));
    return minutes >= PLANNER_RETRY_WAIT_MINUTES.min ? Math.min(PLANNER_RETRY_WAIT_MINUTES.max, minutes) : PLANNER_RETRY_WAIT_MINUTES.default;
}

export function plannerRetryWaitMs(settings) {
    return normalizePlannerRetryWait(settings?.plannerRetryWaitMinutes) * 60 * 1000;
}

// The tab waits at least as long as the server gives one silent attempt, so a
// longer retry wait is never cut short by the browser releasing first.
export function plannerBrowserWaitMs(retryWaitMs) {
    return Math.max(PLANNER_RESPONSE_TIMEOUT_MS, (Number(retryWaitMs) || 0) + 60 * 1000);
}

export function plannerElapsed(milliseconds) {
    const seconds = Math.max(0, Math.floor(Number(milliseconds) / 1000) || 0);
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
}

export function serverPlannerProgress(job, now = Date.now()) {
    const attempt = `attempt ${job.attempts || 1}${job.maxAttempts ? `/${job.maxAttempts}` : ''}`;
    if (job.status === 'retry_wait') {
        const seconds = Math.max(0, Math.ceil((Date.parse(job.retryAt) - now) / 1000) || 0);
        return `Server planner retrying in ${seconds}s · ${attempt}${job.error ? ` · ${job.error}` : ''}`;
    }
    const deadline = Date.parse(job.attemptDeadlineAt);
    const remaining = Number.isFinite(deadline) ? ` · time limit in ${plannerElapsed(Math.max(0, deadline - now))}`
        : job.inactivityTimeoutMs ? ` · retries after ${plannerElapsed(job.inactivityTimeoutMs)} without progress` : '';
    return `Server planner running · ${attempt}${remaining} · safe to close this page`;
}

export function campaignAttemptSummary(attempt, active = false) {
    if (!attempt) return 'No recorded planner request';
    if (attempt.requestCount === 0) {
        const reason = attempt.error || attempt.skipped;
        return `${active && attempt.status === 'started' ? 'Building planner context' : 'Last attempt: no provider request sent'}${reason ? ` · ${reason}` : ''}`;
    }
    if (attempt.status === 'started') return active
        ? 'Request in progress · completion not yet confirmed'
        : 'Previous request has no completion record · it may still be running in another page; Guide now can retry';
    if (attempt.status === 'pending') return 'Browser wait released · checking for pending server work';
    const duration = Number.isFinite(attempt.durationMs) ? ` · ${plannerElapsed(attempt.durationMs)}` : '';
    const labels = { complete: 'Last request: preparation saved', failed: 'Last request failed', stopped: 'Last request stopped' };
    const reason = attempt.error || attempt.skipped;
    const count = attempt.requestCount > 1 || attempt.stages?.length
        ? ` · ${attempt.requestCount} request${attempt.requestCount === 1 ? '' : 's'}` : '';
    const stages = attempt.stages?.length
        ? ` · ${attempt.stages.includes('director') ? 'story planning' : attempt.stages.includes('scene') ? 'wider preparation + scene selection' : 'wider preparation'}` : '';
    const correction = attempt.recoveryReason
        ? ` · automatic correction ${attempt.status === 'complete' ? 'succeeded' : 'attempted'}` : '';
    const memory = attempt.evidenceRestarts
        ? ` · memory refresh ${attempt.status === 'complete' ? 'incorporated' : 'attempted'}` : '';
    const server = attempt.serverAttempts > 1 ? ` · ${attempt.serverAttempts} server attempts` : '';
    const recovery = `${count}${stages}${memory}${correction}${server}`;
    return `${labels[attempt.status] || 'Last request: unknown status'}${duration}${recovery}${reason ? ` · ${reason}` : ''}`;
}

// Race cancellation as well as forwarding it: some host adapters ignore an
// AbortSignal. Their late result must never install a plan or hold the tab lock.
export async function boundedPlannerResponse(generate, controller, timeoutMs = PLANNER_RESPONSE_TIMEOUT_MS) {
    const { signal } = controller;
    signal.throwIfAborted();
    let onAbort, timer;
    const cancelled = new Promise((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener('abort', onAbort, { once: true });
        timer = setTimeout(() => controller.abort(new DOMException(
            `Browser wait timed out after ${plannerElapsed(timeoutMs)}; pending server work can still finish.`, 'TimeoutError')), timeoutMs);
    });
    try {
        return await Promise.race([Promise.resolve().then(() => { signal.throwIfAborted(); return generate(); }), cancelled]);
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
    }
}
