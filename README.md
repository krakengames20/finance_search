# Thesis Radar

Private investment research Site. Google Search discoveries and saved URLs are assessed by Gemini 3.8 Flash through Google Cloud Vertex AI's global serverless generateContent API. The secret `GCP_AGENT_PLATFORM_API_KEY` stays in the Site runtime.

## Research flow

`POST /api/refresh` starts a tracked cycle with per-artifact claims, uses native Google Search grounding and URL Context, reviews a bounded article batch, and processes follow-up research jobs. It writes progress after each article. Each novel URL gets an LLM relevance/novelty assessment. Canonical URL normalization avoids re-ingesting tracking variants. Body SHA-256, SimHash and title similarity nominate potential copies; semantic review distinguishes repeats, corrections, new angles and separate events. Repeated coverage stays accessible without multiplying independent corroboration.

A review sees up to 20 relevant graph nodes and their neighbors, recent evidence, duplicate candidates and unresolved user comments. Model output is schema-validated; links and reused IDs are restricted to the current question/context. Extracted quotations must match retrieved text or a supplied original excerpt. User comments and inaccessible headlines are not source evidence. Unconfirmed leads are labeled accordingly.

The graph stores thesis, subquestion, event, claim, cause, risk and concept nodes. Evidence has a separate stance and provenance. Publishers sharing an underlying origin are grouped; unverified origin independence adds no corroboration. Source-count effects have diminishing returns and are separate from investment importance and truth confidence. Node comments plan a search, remain visibly investigating/considered, and are marked resolved by the user.

## Spending controls

Every model call uses an atomic conditional budget reservation in D1, covering a conservative input bound, maximum output and 25% headroom. Web calls additionally reserve six search queries and 65,536 retrieval tokens with 25% headroom. These are application allowances, not provider-enforced limits. Google controls searches per request; the app cannot guarantee an exact invoice ceiling. Successful calls settle from reported input/output/thinking and tool-input tokens plus reported search-query counts at $0.014/query. Missing query metadata retains the search allowance. No free-tier credit is assumed. Tool-input tokens are conservatively estimated at the input rate, even though Google Search grounding input is free; mixed Search/URL Context usage is not separately itemized. Failed/unknown calls retain their reservations. Unexpected usage above a reservation pauses research.

The authorized maximum is $3/day across all questions, resetting at Shanghai midnight; users can lower it or pause research. All branches and purposes draw from one atomic shared pool with no category or branch quotas. Usage breakdowns are accounting only. Per-cycle bounds remain 3 searches and 5 new documents per branch, with autonomous depth 2. Independent evidence breadth and priority guide queue order, with periodic exploration of comparable cases. No timed branch cooldown is enforced. Unknown billing retains its reservation.

Budget values estimate this application's inference usage, not the Google Cloud invoice or unrelated account usage. Global Standard PayGo pricing, including the published January 1, 2027 increase, is documented in `lib/research-core.ts`; review it before enabling another provider/model. DeepSeek is not configured.

## Current boundaries

- Discovery uses `tools: [{googleSearch:{}}, {urlContext:{}}]` in the existing Vertex REST generateContent integration. Follow-up planning and classification remain application-orchestrated, not an unlimited Deep Research agent. New base-question discovery is queued at most once per three-hour window; this does not activate a schedule. Sources come only from provider grounding citation metadata. Generated digests are explicitly not verbatim article excerpts. If direct page reading fails, article assessment enables URL Context alone and checks retrieval metadata; paraphrases are not presented as verified quotations.
- RSS/Bing discovery code and feed controls are retired; feed records are retained disabled for history. Search digests, citations, actual queries and retrieval metadata are stored per question and shown in Research activity.
- Three-hour unattended scheduling is **not connected**. The UI reports this accurately. A supported owner-authorized scheduler must call the existing refresh flow; do not ship an exposed cron secret or browser-only timer and call it unattended scheduling.
- The private Site dispatcher authenticates app routes. Preserve owner-private access. MCP tools additionally require signed-in user identity.
- Article list returns the latest 250 items (saved items first); older evidence remains available from graph stacks. Context and graph displays are bounded; this is a research aid, not exhaustive retrieval or a calibrated probability model.

## Validation and deployment

```
node node_modules/typescript/bin/tsc --noEmit --incremental false
node --test tests/research-core.test.mjs
python tests/budget-gate.py
```

Schema lives in `db/schema.ts`; append generated Drizzle migrations. Sites publishes and applies migrations through its normal private source/build/deploy workflow. Do not expose credentials in source, logs or client payloads.

## Questions and follow-ups

Questions and follow-ups allow 1–20,000 nonblank characters, preserving line breaks and appendices. Short labels are display-only. A saved follow-up immediately creates a user-request node, linked to its base question. The next research cycle checks graph/evidence/search history, assigns a logical existing branch, and queues only unresolved work. It draws from the shared daily budget. “Post & run research” starts the same bounded cycle; “Save for next cycle” only queues it. Full follow-up text is supplied when its resulting articles are assessed.

RSS source retry loops are retired. Grounded search receipts are reused when resuming interrupted article review, avoiding a second paid search for the same job. Transient HTTP failures do not permanently block research jobs or count as absence of evidence.

## Caching

The active provider is Google Cloud Gemini, not DeepSeek. Implicit caching is provider-managed and enabled by default per Google's documentation. Prompts put stable instructions and the full question before per-article data. The ledger records `cachedContentTokenCount` and applies the documented cached-input rate only for tokens actually reported cached. Admission still reserves uncached cost. No explicit caches/storage fees are created, no padding is added to reach cache thresholds, and no unverified DeepSeek endpoint is assumed.

## Investment analyst prompts

`lib/investment-prompts.ts` provides the system instruction for every model call. It requires sourced facts, causal and financial transmission, competing explanations, cash-flow and valuation implications, catalysts, and measurable confirmation/disconfirmation. No current market facts or figures are fabricated; missing data becomes a research gap. Task prompts map this analysis into the existing node summaries, evidence rationales, follow-up explanations and IF/THEN tests. Existing analyses are preserved rather than silently rewritten. The app uses MEDIUM thinking for research and LOW for connection checks. Output reservations cover both response and reasoning tokens. Cached usage is tracked separately for the active model while all historical spending still counts toward the daily cap.

Gemini 3.8 Flash implicit caching has a 6,144-token minimum; hits are measured, never assumed. Endpoint discovery and dedicated DeepSeek inference routes have been removed. Deleting unused Google Cloud deployments is a separate owner action.

## Aggregate knowledge model

The map separates questions/investigations, source documents, AI working findings,
and versioned AI conclusions. `conclusions` stores one current opinion per question
scope; `conclusion_versions` preserves prior judgments. Conclusions have a direct
`answers` edge to their scope, `synthesizes` edges to findings, and validated article
citations. Confidence is qualitative; repeated coverage does not establish source
independence. Public reasoning summaries are shown, not hidden model reasoning.

A cycle reserves time for aggregate conclusions, funded by the shared daily pool. It queues at most two next investigations per new opinion.
`POST /api/refresh {questionId, action:"synthesize"}` updates the view without web
search. Identical evidence contexts reuse the current conclusion without a model
call. Synthesis reads up to 32 relevant assessed documents, selected by significance,
relevance and recency from 120 candidates, plus source-linked findings; any partial
workspace coverage is disclosed. The full corpus and source access remain available.

`POST /api/followups` accepts `{questionId,body,anchor:{kind,id},mode}` where kind is
question, node, article or search and mode is followup or challenge. Anchors are
validated within the workspace and snapshotted, including opinion revision. Exact
repeat submissions reuse one investigation; a newer opinion may be challenged
again. A direct origin edge survives LLM placement. Challenges require counterevidence
and alternative-explanation strategies, within the shared daily spending limit.
The UI's Post & research runs that follow-up immediately; bounded unfinished work
remains queued. Research remains manually triggered; no background schedule is implied.

## Concurrent cycles and progress

Every manual request has a cycle ID, live counters and durable `research_events`.
`GET /api/cycles?questionId=…` supplies the Research view, polled every three seconds.
Articles record assessment times; follow-ups record posting, planning and completed
research times. Older missing timestamps remain explicitly unknown.

The shared 20-minute execution lock is retired. Manual discovery has no three-hour
waiting period, and branch cooldowns do not block manual cycles. Independent cycles
run concurrently. `research_claims` prevents simultaneous processing of the same
article, search job, follow-up plan or conclusion scope. A conflicting cycle logs
that shared work is handled elsewhere and can process other items. Shared budget
reservations remain atomic. Request IDs prevent a retried request creating another
cycle. Provider timeouts and bounded work per cycle remain in place.

`PATCH /api/cycles {questionId,runId}` stops a cycle, retains saved results and
releases its claims immediately. Model-created graph writes include a transactional
active-cycle/claim check, so late results from a stopped cycle cannot change the map.
In-flight provider charges may still apply; unknown billing retains its reservation.
A quiet cycle is flagged after two minutes without progress, but that indicator does
not block or release work on a timer. The user can stop an interrupted cycle at once.
The Research tab has Current cycles, Past cycles, source notes and the research queue.
Save only queues a follow-up; Save & start research begins immediately. There is no
unattended scheduler, and closing the page can interrupt a long request.

## Concept map and workspace navigation
The map is the main workspace view. The current AI conclusion appears above a persistent node-and-edge canvas. Semantic columns separate versioned AI conclusions, working concepts/risks, questions/tests, and optional source nodes. Overview prioritizes current conclusions and user follow-ups, folds excess nodes, and exposes all nodes on demand. Hover/focus previews the summary; selection opens one summary and the evidence inspector. Explore connections shows a selected node's recorded neighbors and branch; All research restores the wider map. Source badges bundle unique article links; an article opens inside the inspector and returns to its node. Only recorded edges are displayed. Node radius encodes model-assessed impact, not confidence or truth; confidence remains a labeled qualitative judgment. Long labels are visually clamped but remain available in previews and inspection.
The left navigation collapses to workspace numbers and a small shared-budget indicator; this device preference persists locally. Workspace title and Start research stay pinned while the page scrolls. Research steps distinguish skipped synthesis from work owned by another cycle.

## Structured node attributes and publication dates
Every model call shares concise writing rules: lead with the finding, use direct sentences, remove stock AI phrases and repeated caveats, and preserve material numbers, uncertainty and causal links. The model returns JSON in JSON mode; application Zod schemas validate it. Provider `responseSchema` enforcement is not enabled.

Source assessments and conclusions separate summary, opinion, key facts and key figures. Every fact and figure cites an allowed source article ID; figures keep units, periods, context and reported/estimate labels. Source-level attributes live on `node_evidence`, preserving incompatible reports when a node is reused. No legacy prose is heuristically converted to facts. New assessments and Update conclusions populate the fields; existing history is preserved. The node inspector offers Summary, Opinion, Facts, Figures and Sources.

Articles store original publication dates separately from added and assessed timestamps. Publisher publication metadata takes priority; otherwise the LLM must provide publication evidence from retrieved page text or confirmed URL Context. Date-only values remain date-only, clock times require a timezone, and missing dates remain unknown. Event dates and last-modified times are not publication dates. `publication_date_note` records provenance; dates appear beside article cards and node citations, with precise timestamps/provenance on hover. Older undated articles remain unknown until reassessed.
