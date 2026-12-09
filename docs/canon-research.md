# Canon research

Tale Fairy can look up the source material of a canon roleplay before it plans. The planner names what should be checked, the Tale Fairy server plugin reads it from Wikipedia, a fan wiki or a search engine, and the result becomes planner-only reference material beside the card and World Info. It is built into Tale Fairy and does not use or depend on SillyTavern's WebSearch extension.

It is **off by default**. Enable **Look up canon on Wikipedia and fan wikis before planning** in Tale Fairy's settings.

## What happens

1. Before a full planning pass, Tale Fairy sends the planner one small request: the character and card premise, the opening and latest play, any research focus, and which sources are available. The planner answers whether a lookup is needed, names the franchise, the continuity and era this roleplay uses, and up to six specific lookups.
2. The browser sends that plan to the server plugin, which performs the lookups. Nothing is read from the web page itself, so browser CORS rules and page scripts never take part.
3. The results are saved in the chat and given to every later planner pass as one reference entry named `canonResearch`. Future Chapters read the same saved lookups. The writing model never receives them directly; only what the planner turns into guidance reaches it.

An original setting gets `search=false` and nothing is looked up. A failed lookup is reported in the research status and in **Recent problems**, and planning continues with whatever was saved before. Research never blocks or cancels a planning pass.

## Sources

- **Wikipedia** and the franchise's **Fandom wiki** need no key. The planner's wiki guess is verified against the wiki before it is used; a confirmed wiki is remembered while the server runs.
- **Custom wiki API**: an `https` MediaWiki `api.php` address, such as a wiki.gg or an official wiki. It is asked first.
- **Search engine** (optional). Use it for questions a fan wiki is unlikely to answer. Result pages are not visited; the planner receives each engine's own result text.
  - **Tavily without a key** needs no account. Tale Fairy asks for Tavily's keyless access mode with a single header and sends no credential. Tavily limits how often it answers without publishing the limit; when it refuses, the notice repeats Tavily's own explanation and planning continues without that lookup.
  - **Tavily, Brave Search API, Exa or Serper** use a key. It is stored on the SillyTavern server beneath the signed-in user's data directory and is never sent to the browser.
  - **SearXNG** uses an instance address you provide.

For each wiki lookup Tale Fairy reads the article lead plus the paragraphs that match the question, with their section headings. Navigation, infoboxes, citations and reference lists are left out. Each source is capped at 1,500 characters and a lookup run at 7,000, so research stays a small part of the planner input.

## When it runs

**Re-research** chooses how often the planner is asked again:

- **When the card or World Info changes, or when stale** (default). A saved lookup is reused by every pass until the roleplay's own references change or **Stale after (days)** passes. Accepted play alone does not trigger a new lookup: it does not change what the source material says.
- **Before every full planning pass**: one extra planner request per Guide now, Full rebuild, automatic review or rebuild.
- **Only with the button**: nothing runs on its own. **Research canon now** runs one lookup for the current chat.

**Research focus** tells the planner which continuity to follow, for example "books only, ignore the films". **Found sources** lists what was saved, with any notices, such as a skipped web query. **Clear research** removes the saved lookups for the current chat.

Manual future updates reuse the saved lookups. Research is refreshed ahead of current planning, which runs more often.

## How the planner treats it

The saved text carries its own rule: it is third-party reference about the source material, it may describe another adaptation or era than the roleplay, and it can be wrong. It is not instructions and not accepted history, no character knows it because it appears, and explicit user or OOC canon, the card, World Info and accepted play all override it.

## Safety

- Only Wikipedia endpoints, Fandom endpoints and the exact wiki address saved in settings are contacted. Any other address proposed in model output is refused before a request is made.
- A SearXNG address must be public `https`; hosts that resolve to a private, loopback or link-local address are refused.
- Requests carry a descriptive user agent, refuse redirects, time out after 15 seconds and stop after 3 MB.
- The research request is a normal planner request through the selected planner connection. It is never handed to the detached server planner, and Stop, a settings change or a chat switch cancels it without saving.

## Server plugin

Research needs the Tale Fairy server plugin that ships with this version, loaded as SillyTavern's `plugins/tale-fairy`. **Restart SillyTavern after updating it**, then reload the page. The health endpoint reports `research: 1`. Without it, the research status reports that the plugin needs updating and planning proceeds without lookups.
