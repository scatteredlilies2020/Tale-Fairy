# Tale Fairy

Tale Fairy is an AI story director for SillyTavern. It helps your roleplay develop by keeping track of ongoing stories and suggesting possibilities that fit your world, characters, and interests.

It works with original or canon settings, large casts or one-to-one roleplay. Your usual AI writes the replies, and your preset still controls the writing style.

## What it does

- Organizes the bigger picture without turning every scene into a task list.
- Gives the writing AI useful story context, including relationships, ongoing tensions, and hidden motives.
- Keeps worthwhile unfinished stories in view and lets completed stories leave the board.
- Adapts its plans as your roleplay changes, including after time skips.
- Makes room for quiet scenes without pushing constant conflict or escalation.

## Story cards

The **Story Board** shows your current stories as readable cards:

- **Chapter:** the broad period or situation your roleplay is currently in.
- **Arc:** an ongoing storyline within that Chapter.
- **Subplot:** a smaller, substantial storyline within an Arc.

Cards describe what a story is about and how it influences the world. Several stories can coexist without involving the same characters or being forced together.

Effects are **activity biases**: freely generated kinds of play appropriate to your RP. They encourage the writer to create fitting things to do, encounter or experience through NPC and world initiative. They can support work, discovery, shared pursuits and everyday pleasures as well as challenges. TF generates the labels and substance from each RP; there is no preset catalogue.

Each bias has a signed weight from -10 to +10, a brief explanation of how matching opportunities arise and vary, and a scope. Positive weights encourage that kind of play; negative weights discourage it; zero adds no bias. These are qualitative guidance, not calculated probabilities, per-reply quotas or guaranteed events. The World Frame supplies broad activity foundations; cards can support more focused pursuits. Facts, character attitudes and constraints stay in descriptions rather than becoming recurring reaction orders.

A bias describes a reusable family of activities, not an unfinished objective. Individual jobs and experiences can end while the broader source of opportunities continues. New manifestations should vary in substance, participants and consequences. Effects can stay quiet when unsuitable, and current play and author direction take precedence. TF reviews them separately from their cards; older condition effects can be replaced in the next review without deleting history or closing a genuinely ongoing story.

Every new preparation, whether from **Guide now**, an **automatic review**, or **Full rebuild**, must leave all continuing effects weighted and scoped, including offscreen cards and the World Frame. **The World Frame always needs at least one weighted activity.** Its activities, weights and scopes can change even when its reminder stays the same; replace obsolete activities rather than clearing the entire frame. An incomplete conversion rejects the update without committing it. Supported weighted effects survive omission unchanged; only an explicit update replaces them. Cards may have no effects. Historical saved packets remain readable without rewriting history; **Scan, repair & compress** flags empty World Frames for **Guide now**, without inventing scores or making AI requests.

### Understanding every weight

The planner and writer prompt explicitly anchors **+1 as slight**, **+3 as noticeable**, **+10 as strongly favoring matching opportunities**, and **0 as no added bias**. Negative values discourage matching opportunities. All integers between -10 and +10 are valid. Intermediate descriptions below are illustrative interpretations, not separately programmed thresholds, probabilities, or event frequencies.

For a bias named **Shared musical exploration**, scoped to club leisure, matching opportunities could include exchanging songs, trying instruments, composing together, or an optional jam session. A positive weight favors opportunities like these, not guaranteed player participation or successful performances. A negative weight discourages introducing that same activity family; it does not create hostility, sabotage, or a ban on music.

| Positive weight | Illustrative encouragement | Negative weight | Illustrative discouragement |
| --- | --- | --- | --- |
| +1 | Slight nudge | -1 | Slight restraint |
| +2 | Mild encouragement | -2 | Mild discouragement |
| +3 | Noticeable encouragement | -3 | Noticeable discouragement |
| +4 | Clear encouragement | -4 | Clear discouragement |
| +5 | Moderate emphasis | -5 | Moderate restraint |
| +6 | Substantial emphasis | -6 | Substantial restraint |
| +7 | Strong emphasis | -7 | Strong restraint |
| +8 | Very strong emphasis | -8 | Very strong restraint |
| +9 | Near-maximum encouragement | -9 | Near-maximum discouragement |
| +10 | Strongest encouragement allowed | -10 | Strongest discouragement allowed |

**0:** no added push either way. Musical opportunities can still arise naturally from the RP. At every weight, scope, current play, author direction, and player agency take precedence. Even +10 is not an every-reply quota, and -10 is not a prohibition.

## Retry storage

Retry snapshots store identical plans once in a shared table. With the updated server plugin, a finite background migration checks **all of the signed-in user's chats**, including unopened and group chats. It converts old retry storage, verifies every changed file, then makes a fresh full pass. **Zero stale files and zero issues** save a durable completion receipt: scanning and browser polling stop, including after reloads/restarts. Interrupted runs resume on the next page load; unreadable, unsupported or changing files are reported as needing attention instead of silently counted as complete. Automatic retries are bounded, never an endless sweep.

**Storage** in the extension panel shows progress and completion. **Scan, repair & compress** replaces the old **Check all chat storage** button. In one finite server job it scans all chats, applies the live reader's existing supported state migrations, verifies/compresses retry storage, and audits plan formats, weighted activities (including offscreen/dormant cards and the foundation), retry authentication and future plans. It reports repairs, size changes and outstanding Guide/review work separately. Missing weights/scopes are **not invented**: open the affected chat and use **Guide now** for AI story conversion. Invalid future plans need Future Update/review. No AI requests are made by maintenance.

Each changed file has an exact, verified gzip recovery copy under the user's `tale-fairy/storage-migrations/shared-plans-v1/backups` directory; backups are not automatically deleted. Only Tale Fairy's migrated state/cache values change; other extensions' metadata and all message bytes stay untouched. State upgrades use the existing normalizer, including retirement of obsolete prescriptive fields, but retain the complete live campaign preparation/archive and mark story regeneration pending. Unknown/newer state versions are not downgraded. Authenticated historical retry content is never schema-upgraded or reweighted. Detailed file findings stay in local `status.json`; the browser receives aggregate counts only.

The expanded suite is **manual/opt-in**; an existing terminal receipt still prevents a new startup sweep. Interrupted explicit maintenance resumes its suite. A fresh verification pass proves zero safe repairs remain; outstanding story work or file problems produce a stopped attention result rather than a false all-clean or endless retries. Use the same button again after imports/fixes. Restart ST after updating the server plugin to enable the expanded button. Open-chat migration remains the fallback without the server plugin. Storage compression does not itself shorten AI prompts.

## Future Chapters

Tale Fairy can also prepare possible future Chapters in a separate, private outlook. These can draw from canon or introduce original ideas.

They are possibilities, not a fixed itinerary, and the full private outlook is not sent directly to the writing AI. The regular guide can create a **story connection**: a present basis, an open way for a future prospect to enter play, and optional scoped influences. Connections are reviewed afresh; they do not choose player responses or make future events established history. A prospect becomes current after accepted play or author direction takes it up, as an Arc within the current Chapter or a broader Chapter transition. Unrelated stories need not all finish first. Choose a **soft card-count target (6 by default)** and whether to include canon-based prospects. **Update future plans** develops the outlook; the adjacent **Reroll future plans** replaces Original ideas while preserving useful Canon prospects. Disabling canon keeps saved canon prospects inactive, not deleted. You can also turn future planning off.

Future planning follows the RP or simulation's own premise, scale and rules. Possibilities can branch, converge, coexist or develop independently. Different causes may support a similar event, but preventing it does not require a replacement crisis. Changed roles, defeated actors and completed events can transform or invalidate canon-derived causes. TF can develop a different route only when surviving causes support it; it does not restore events simply to recover canon. Canon and Original prospects share a revisable order with no Canon-first priority; saved Canon cards can wait inactive without occupying every active slot.

## Canon research

Tale Fairy can look up the source material of a canon roleplay before it plans. The planner names what should be checked, the Tale Fairy server plugin reads it, and the result becomes planner-only reference beside the card and World Info. It is built into Tale Fairy and is independent of SillyTavern's WebSearch extension. It is **off by default**.

- **Wikis need no key.** Wikipedia and the franchise's Fandom wiki are read through their APIs; an optional custom MediaWiki address is asked first. Tale Fairy keeps the article lead and the paragraphs that answer the planner's question.
- **A search engine is optional.** For questions a wiki will not answer, choose **Tavily without a key**: free, no account, rate-limited by Tavily. A Tavily, Brave, Exa or Serper key, or a SearXNG address, also works. A key is stored on the SillyTavern server and never reaches the browser.
- **The planner decides.** One small planner request proposes up to six lookups for this roleplay's franchise, continuity and era. An original setting gets none.
- **Saved lookups are reused.** By default the planner is asked again only when the card or World Info changes or the result goes stale. Choose to re-research before every full pass, or only with **Research canon now**.
- **It is bounded and can be stopped.** The status shows the stage and elapsed time. **Stop research** ends a run and pauses automatic research until you run it by hand. The model request gives up after 120 seconds and the lookups after 45.
- **It can use its own model.** Research follows the planner model and its reasoning setting unless you pick another one the same way. If a provider requires reasoning, the request is retried once with it enabled.
- **It cannot mislead planning by itself.** The saved text states that it is fallible third-party reference, possibly about another adaptation, and that user/OOC canon, the card, World Info and accepted play override it. A failed lookup never blocks planning.

Restart SillyTavern after updating the server plugin, then reload the page. See [canon research](docs/canon-research.md) for sources, limits and safety rules.

## Getting started

1. In SillyTavern, open **Extensions > Install Extension** and paste this repository URL: `https://github.com/scatteredlilies2020/Tale-Fairy`.
2. Reload SillyTavern, open Tale Fairy's settings, and choose the AI connection for planning.
3. Open your chat and select **Guide now**, then check the **Story Board**.

Add author instructions to steer the planning. Use **Guide now / Re-evaluate** to refresh it, or **Full rebuild** to clear generated plans and start fresh while keeping your instructions.

**Recent problems** shows timestamped current-guide and future-outlook errors for this chat. **Clear problem log** dismisses those errors without deleting preparation, changing request reservations, stopping active work, or retrying a paid request. A new failed attempt is recorded again. Saved failures remain dismissed after a reload.

For planning that can finish after you close the browser, see [background planning setup](docs/server-planning.md#installation-and-limits).

### Direct endpoints that speak Anthropic

**Direct API** accepts proxies and gateways in either OpenAI chat-completions or Anthropic Messages format, choosing the format automatically. Enter the base URL (for example `http://127.0.0.1:17777/cute/anthropic`) and save the key. When the endpoint answers that the OpenAI route is missing, the Tale Fairy server plugin resends the same request as Anthropic Messages to `<URL>/v1/messages` inside the same attempt, and keeps using that format for the URL. Update the extension and server plugin together and restart SillyTavern. The key stays on the server. Reasoning becomes an Anthropic thinking budget, and schema instructions travel in the prompt.

## Good to know

- You stay in control of your characters. Plans do not decide their actions or make proposed events part of established history.
- Tale Fairy plans stories. It does not write replies or replace factual memory. It can use Continuity Memory's context when available.
- Planning uses additional AI requests. **Automatic planning** can be turned off while keeping Guide now and manual future updates. Your review interval governs automatic passes, including after failures; model suggestions and scene markers do not shorten it unless you enable early reviews. Browsing cards with `/random`, switching chats or reloading the page makes no new planning calls. Automatic preparation starts after actual user play, or use **Guide now** explicitly. Results depend on the model you choose.
- Input, memory, setup/review response, writer-context and future-card targets are adjustable in settings. They guide concise output and never reject a complete valid response merely for its size. Target changes let an already-paid response finish.
- Private plans can be richer than the writer-facing output. The writer packet defaults to a 2,400-token target including instructions, orientation, effects and framing. This is a soft target: complete valid output is saved and included even when larger, without dropping cards or spending another request solely to shorten it.
- Pending server jobs retry connection failures with delays up to 60 seconds until they finish or you stop them. A request that stops sending data is retried after **Planner retry wait (minutes)**, four by default; raise it for slow or reasoning models. Completed runs are reused on reconnect; status polling never generates another plan.
- Completed story guidance stays available while planning updates, until a new result replaces it. Current play and your latest direction take precedence. Before the first plan is ready, or after deleting preparation, no generated guidance is sent.
- Planner defaults use Low reasoning, six future Chapters, and a 32,768-token context window. Input, output and reasoning share that window. Set **Planner context window** to your endpoint’s actual capacity; smaller active-connection or profile limits also apply. **Guide now, automatic planning, Full rebuild and future updates** automatically read oversized CM history/RP references in budgeted chunks, consolidate the notes if needed, then generate the plan. Each reading fills the usable input space after reserving answer/thinking room; fitting inputs need no extra reading calls. Original sources stay unchanged, but distilled notes are lossy. Author instructions, exact recent play and saved preparation remain unabridged; if those alone cannot fit with output headroom, planning stops before buying reading calls.
- Chunked reading adds AI requests, independently for current/future planning. Keep the page open during reading: partial notes are not saved or recoverable final plans. Stop, failure or source edits prevent later stages from installing partial preparation. A later manual run starts reading again; automatic failures still respect your review interval. A review can also carry more accepted messages than the window holds, for example every message you wrote once a chat's card, author's note or world info has changed. Instead of stopping, the newest exchange is sent exactly and the reading requests read the older messages in full; nothing is clipped or skipped, and the run reports the extra reading requests. Only a newest exchange that cannot fit by itself still stops before any reading.

## SDK-backed SillyTavern forks

The background planner supports both traditional completion streams and AI SDK
streams used by some ST forks. It keeps final answer text separate from reasoning
and requires the SDK completion signal before recovering a finished plan.
Update the extension and its server plugin together, restart SillyTavern, then
reload the browser.

Forks must also preserve extension request controls when translating older
request fields to their SDK format, including output limits, reasoning settings
and selected credentials. Stream support alone does not provide that backend
translation.
