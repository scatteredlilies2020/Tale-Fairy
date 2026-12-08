import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkPlannerContext, readingSources, readPlannerNotes, READING_SCHEMA, READING_SYSTEM } from '../extension/planner-chunks.js';
import { storyInputTokens } from '../extension/story-budget.js';
import { DIRECTOR_SCHEMA, DIRECTOR_SYSTEM } from '../extension/story-director.js';
import { FUTURE_SCHEMA, FUTURE_SYSTEM } from '../extension/future-planner.js';

const source = () => ({
    source_reference: { character: { description: 'Royal history. '.repeat(14000) + 'LAST CHARACTER DETAIL' },
        worldBooks: [{ lore: 'Trade rules. '.repeat(4000) + 'LAST LORE DETAIL' }],
        authorInstructions: ['Keep every signed value from -10 through +10 available.'] },
    story_summary: { provider: 'continuity-memory', text: 'Accepted history. '.repeat(10000) + 'LAST HISTORY DETAIL' },
    explicit_instruction: 'Keep the princess in the capital.',
    accepted_messages: [{ index: 7, role: 'user', spans: [{ id: '7:0', text: 'I decline the coronation.' }] }],
    previous_preparation: { nodes: [{ id: 'r1-accession', effects: ['Royal pressure +2'] }] },
});
const schema = { name: 'test_planner', value: { type: 'object' } };
const notes = text => ({ text, finishReason: 'stop' });
const settings = { system: 'Plan from the supplied context.', schema, contextLimit: 4096, outputTokens: 1000 };

test('fitting context keeps identical bytes and buys no reading request', async () => {
    const prompt = JSON.stringify({ accepted_messages: ['Hello'], story_summary: { text: 'Short history' } });
    assert.equal(await chunkPlannerContext({ ...settings, prompt, generate: () => assert.fail('Unexpected paid reading') }), prompt);
});

test('source selection keeps all protected fields and never mutates stored inputs', () => {
    const input = source(), before = structuredClone(input);
    const { fixed, sources } = readingSources(input);
    assert.deepEqual(input, before);
    assert.deepEqual(fixed.source_reference, { authorInstructions: input.source_reference.authorInstructions });
    assert.deepEqual(fixed.accepted_messages, input.accepted_messages);
    assert.deepEqual(fixed.previous_preparation, input.previous_preparation);
    assert.equal(fixed.explicit_instruction, input.explicit_instruction);
    assert.equal(sources.length, 3);
});

for (const [name, contract, system] of [['current', DIRECTOR_SCHEMA, DIRECTOR_SYSTEM], ['future', FUTURE_SCHEMA, FUTURE_SYSTEM]]) {
    test(`${name} planner reads every oversized source byte in bounded, maximally filled calls`, async () => {
        const input = source(), original = JSON.stringify(input), fragments = [], calls = [];
        assert.ok(storyInputTokens(original, system, contract) > 64225);
        const result = JSON.parse(await chunkPlannerContext({ prompt: original, system, schema: contract, contextLimit: 32768, outputTokens: 3000,
            generate: async (prompt, readingSystem, readingSchema, options) => {
                assert.equal(readingSystem, READING_SYSTEM);
                assert.equal(readingSchema.name, READING_SCHEMA.name);
                const tokens = storyInputTokens(prompt, readingSystem, readingSchema);
                assert.ok(tokens + options.responseTokens + 512 <= 32768);
                calls.push(tokens);
                fragments.push(...JSON.parse(prompt).fragments);
                return notes('Source-labelled history and lore; proposals are not accepted events.');
            } }));
        assert.ok(calls.length >= 3);
        // All but the final reading fill the usable window, not small fixed chunks.
        for (const tokens of calls.slice(0, -1)) assert.ok(tokens > 32768 - 2048 - 512 - 32, String(tokens));
        for (const document of readingSources(input).sources) {
            let offset = 0, reconstructed = '';
            for (const fragment of fragments.filter(f => f.source === document.source)) {
                assert.equal(fragment.offset, offset);
                reconstructed += fragment.text; offset += fragment.text.length;
            }
            assert.equal(reconstructed, document.text);
        }
        assert.ok(storyInputTokens(JSON.stringify(result), system, contract) + 3000 + 512 <= 32768);
        assert.deepEqual(result.accepted_messages, input.accepted_messages);
        assert.deepEqual(result.previous_preparation, input.previous_preparation);
        assert.deepEqual(result.source_reference.authorInstructions, input.source_reference.authorInstructions);
        assert.equal(result.explicit_instruction, input.explicit_instruction);
        assert.match(result.context_reading.provenance, /lossy/);
        assert.equal(JSON.stringify(input), original);
    });
}

test('reading notes consolidate recursively when all first-pass notes cannot fit the final call', async () => {
    let consolidations = 0, calls = 0;
    const result = await chunkPlannerContext({ ...settings, prompt: JSON.stringify({ story_summary: { text: 'History. '.repeat(16000) } }),
        generate: async (prompt, system, contract, { responseTokens }) => {
            calls++;
            assert.ok(storyInputTokens(prompt, system, contract) + responseTokens + 512 <= settings.contextLimit);
            if (JSON.parse(prompt).fragments.some(f => f.source.startsWith('Background reading'))) consolidations++;
            return notes('History remains separate from provisional proposals. '.repeat(15));
        } });
    assert.ok(consolidations > 0);
    assert.ok(calls > consolidations);
    assert.ok(storyInputTokens(result, settings.system, schema) + 1000 + 512 <= settings.contextLimit);
});

test('oversized protected instructions/messages/saved plans stop before any reading request', async () => {
    for (const field of ['explicit_instruction', 'accepted_messages', 'previous_preparation']) {
        await assert.rejects(chunkPlannerContext({ ...settings,
            prompt: JSON.stringify({ [field]: 'Protected. '.repeat(3000), story_summary: { text: 'Background. '.repeat(3000) } }),
            generate: () => assert.fail('Protected context must be checked before paying for readings') }), /protected context.*No context-reading request sent/);
    }
});

test('reads multiline notes and tolerates presentation wrappers without admitting extra response fields', () => {
    const prose = '[Continuity Memory] The queen refused.\n[World book] Trade resumes in March.';
    for (const text of [prose, `\`\`\`text\n${prose}\n\`\`\``, JSON.stringify(prose),
        JSON.stringify({ notes: prose, plan: 'Do not pass this through.' }), `\`\`\`json\n${JSON.stringify({ notes: prose })}\n\`\`\``]) {
        assert.equal(readPlannerNotes(notes(text)), prose);
    }
    assert.equal(readPlannerNotes(notes('"No trade," the queen said.')), '"No trade," the queen said.');
});

for (const result of [notes(''), notes('{bad JSON'), notes('```text\nUnclosed fence'),
    { text: 'Complete-looking notes.', finishReason: 'MAX_OUTPUT_TOKENS' },
    notes('{"notes":[],"plan":{}}'), notes('null'), notes('["Not a prose response"]')]) {
    test(`invalid/truncated intermediate notes stop immediately (${result.text.slice(0, 24)})`, async () => {
        let calls = 0;
        await assert.rejects(chunkPlannerContext({ ...settings, prompt: JSON.stringify({ story_summary: { text: 'History. '.repeat(5000) } }),
            generate: async () => { calls++; return result; } }), /context-reading (?:notes|response); saved preparation is intact/);
        assert.equal(calls, 1);
    });
}

test('Stop during a reading prevents every later reading and final plan', async () => {
    const controller = new AbortController();
    let calls = 0;
    await assert.rejects(chunkPlannerContext({ ...settings, signal: controller.signal,
        prompt: JSON.stringify({ story_summary: { text: 'History. '.repeat(5000) } }),
        generate: async () => { calls++; controller.abort(); return notes('Late notes'); } }), { name: 'AbortError' });
    assert.equal(calls, 1);
});

test('non-shrinking consolidation fails instead of buying an infinite loop', async () => {
    let calls = 0;
    await assert.rejects(chunkPlannerContext({ ...settings, prompt: JSON.stringify({ story_summary: { text: 'History. '.repeat(5000) } }),
        generate: async () => { calls++; return notes('Never shrinks. '.repeat(1000)); } }), /did not shrink/);
    assert.ok(calls < 100);
});

test('astral characters are never split between source fragments', async () => {
    const fragments = [];
    const prompt = JSON.stringify({ story_summary: { text: '👸🏽 '.repeat(2500) } });
    await chunkPlannerContext({ ...settings, prompt, generate: async body => {
        fragments.push(...JSON.parse(body).fragments); return notes('A princess.');
    } });
    assert.ok(fragments.length > 1);
    for (const f of fragments) {
        assert.doesNotMatch(f.text, /^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/u);
    }
    assert.equal(fragments.map(f => f.text).join(''), JSON.stringify(JSON.parse(prompt).story_summary));
});

test('a review carrying more messages than the window holds keeps the newest exchange exact and reads every older message in full', async () => {
    const message = (index, role, content) => ({ index, role, name: role === 'user' ? 'Player' : '', content });
    const accepted = [message(0, 'assistant', 'Opening scene. '.repeat(300)),
        ...Array.from({ length: 8 }, (_, n) => message(n + 1, n % 2 ? 'assistant' : 'user', `Earlier turn ${n + 1}. I chose door ${n + 1}. `.repeat(120))),
        message(9, 'user', 'I open the last door.'), message(10, 'assistant', 'The last door opens.')];
    const input = { coverage: { reviewed_before: 0, supplied_messages: accepted.length, omitted_context: 'Only supplied accepted spans prove new outcomes.' },
        accepted_messages: accepted, previous_preparation: { nodes: [{ id: 'r1-door', title: 'Doors' }] } };
    const original = JSON.stringify(input), fragments = [], calls = [];
    const result = JSON.parse(await chunkPlannerContext({ ...settings, prompt: original,
        generate: async (body, readingSystem, readingSchema, options) => {
            calls.push(storyInputTokens(body, readingSystem, readingSchema) + options.responseTokens);
            fragments.push(...JSON.parse(body).fragments);
            return notes('The player chose doors 1 to 8 in order.');
        } }));
    // Every older message reached a reading request, whole and in order.
    const older = fragments.filter(f => f.source === 'Older accepted play and player contributions (exact messages)');
    assert.ok(calls.length >= 3, 'the backlog needs several bounded readings');
    // Each reading stays inside the window together with its own note allowance.
    for (const tokens of calls) assert.ok(tokens + 512 <= settings.contextLimit, String(tokens));
    assert.equal(older.map(f => f.text).join(''), JSON.stringify(accepted.slice(0, accepted.length - result.accepted_messages.length)));
    assert.deepEqual(older.map(f => f.offset), older.map((_, position) => position ? older[position - 1].offset + older[position - 1].text.length : 0));
    // The newest exchange is supplied exactly as stored; nothing else changed.
    const kept = result.accepted_messages;
    assert.equal(kept.length, 2);
    assert.deepEqual(kept, accepted.slice(-2));
    assert.deepEqual(result.previous_preparation, input.previous_preparation);
    assert.deepEqual(result.coverage, { ...input.coverage, supplied_messages: 2, older_play_read_in_full: 9 });
    assert.match(result.context_reading.older_play, /9 earlier accepted messages.*read them in full.*player's own words and direction/s);
    assert.match(result.context_reading.notes.join('\n'), /doors 1 to 8/);
    assert.ok(storyInputTokens(JSON.stringify(result), settings.system, schema) + 1000 + 512 <= settings.contextLimit);
    assert.equal(JSON.stringify(input), original, 'the stored input is never edited');
});

test('older play is only read when the protected context cannot fit, and then as few newest messages as needed stay exact', async () => {
    const message = (index, role, content) => ({ index, role, content });
    // Three large older messages and four small recent ones: keeping the newest
    // four is enough, so exactly those stay and the three others are read.
    const input = { accepted_messages: [message(0, 'user', 'Old. '.repeat(600)), message(1, 'assistant', 'Old. '.repeat(600)),
        message(2, 'user', 'Old. '.repeat(600)), message(3, 'assistant', 'Recent.'), message(4, 'user', 'Now.'),
        message(5, 'assistant', 'Now.'), message(6, 'user', 'Now.')] };
    const original = JSON.stringify(input);
    assert.ok(storyInputTokens(original, settings.system, settings.schema) > settings.contextLimit - 512 - settings.outputTokens);
    const fragments = [];
    let calls = 0;
    const result = JSON.parse(await chunkPlannerContext({ ...settings, prompt: original,
        generate: async body => { calls++; fragments.push(...JSON.parse(body).fragments); return notes('Older play.'); } }));
    assert.ok(calls >= 1);
    assert.equal(fragments.map(f => f.text).join(''), JSON.stringify(input.accepted_messages.slice(0, 3)));
    assert.deepEqual(result.accepted_messages, input.accepted_messages.slice(-4));
    assert.match(result.context_reading.older_play, /^3 earlier accepted messages/);
    assert.equal(result.coverage, undefined, 'a payload without coverage gains none');
    assert.equal(JSON.stringify(input), original);
});

test('a newest exchange that cannot fit by itself still stops before any reading request', async () => {
    for (const count of [3, 1]) {
        const accepted = Array.from({ length: count }, (_, index) => ({ index, role: index % 2 ? 'assistant' : 'user', content: 'Protected. '.repeat(1500) }));
        await assert.rejects(chunkPlannerContext({ ...settings,
            prompt: JSON.stringify({ accepted_messages: accepted, story_summary: { text: 'Background. '.repeat(3000) } }),
            generate: () => assert.fail('Exact recent play that cannot fit is reported before paying for readings') }), /protected context.*No context-reading request sent/);
    }
});
