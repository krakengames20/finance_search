import {sql} from "drizzle-orm";
import { integer, sqliteTable, text, real, index, uniqueIndex, check } from "drizzle-orm/sqlite-core";

export const questions = sqliteTable("questions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  createdAt: text("created_at").notNull(),
  lastRefreshAt: text("last_refresh_at"),
  lastError: text("last_error"),
  researchRevision: integer("research_revision").notNull().default(0),
});
export const feeds = sqliteTable("feeds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  questionId: integer("question_id").notNull(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  enabled: integer("enabled").notNull().default(1),
  lastCheckedAt: text("last_checked_at"), lastSuccessAt: text("last_success_at"),
  lastError: text("last_error"), consecutiveFailures: integer("consecutive_failures").notNull().default(0), nextRetryAt: text("next_retry_at"),
}, t => [index("idx_feeds_question").on(t.questionId), uniqueIndex("uq_feed_question_url").on(t.questionId,t.url)]);
export const articles = sqliteTable("articles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  questionId: integer("question_id").notNull(),
  url: text("url").notNull(),
  title: text("title").notNull(),
  source: text("source").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  publishedAt: text("published_at"),
  fetchedAt: text("fetched_at").notNull(),
  analysisStatus: text("analysis_status").notNull().default("pending"),
  significant: integer("significant").notNull().default(0),
  curatorNote: text("curator_note").notNull().default(""),
  savedAt: text("saved_at"),
  relevance: text("relevance"),
  relevanceReason: text("relevance_reason").notNull().default(""),
  subquestion: text("subquestion").notNull().default(""),
  evidenceBasis: text("evidence_basis").notNull().default(""),
  canonicalUrl: text("canonical_url").notNull().default(""),
  contentHash: text("content_hash").notNull().default(""),
  fingerprint: text("fingerprint").notNull().default(""),
  duplicateOf: integer("duplicate_of"),
  novelty: text("novelty").notNull().default("unreviewed"),
  noveltyReason: text("novelty_reason").notNull().default(""),
  originGroup: text("origin_group").notNull().default(""),
  independence: text("independence").notNull().default("unknown"),
  genre: text("genre").notNull().default("unknown"),
  sourceText: text("source_text").notNull().default(""),
  researchJobId: integer("research_job_id"),
  analysisVersion: integer("analysis_version").notNull().default(0),
  analyzedAt:text("analyzed_at"),
  publicationDateNote:text("publication_date_note").notNull().default(""),
}, t => [index("idx_articles_question_date").on(t.questionId,t.publishedAt),uniqueIndex("uq_article_question_url").on(t.questionId,t.url)]);
export const findings = sqliteTable("findings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  articleId: integer("article_id").notNull(),
  questionId: integer("question_id").notNull(),
  theme: text("theme").notNull(),
  coreClaim: text("core_claim").notNull(),
  claim: text("claim").notNull(),
  stance: text("stance").notNull(),
  confidence: text("confidence").notNull(),
  rationale: text("rationale").notNull(),
  analyzedAt: text("analyzed_at").notNull(),
}, t => [index("idx_findings_question_theme").on(t.questionId,t.theme),index("idx_findings_article").on(t.articleId)]);

export const researchSettings = sqliteTable("research_settings", {
 id: integer("id").primaryKey(), dailyCap: real("daily_cap").notNull().default(3),
 paused: integer("paused").notNull().default(0), lockOwner: text("lock_owner"), lockUntil: text("lock_until"),
});
export const nodes = sqliteTable("graph_nodes", {
 id: integer("id").primaryKey({autoIncrement:true}), questionId: integer("question_id").notNull(),
 kind: text("kind").notNull(), nodeKey: text("node_key").notNull(), label: text("label").notNull(),
 summary: text("summary").notNull().default(""), branchId: integer("branch_id"), depth: integer("depth").notNull().default(0),
 impact: integer("impact").notNull().default(2), uncertainty: integer("uncertainty").notNull().default(3),
 nextTest: text("next_test").notNull().default(""), noNovelty: integer("no_novelty").notNull().default(0),
 cooldownUntil: text("cooldown_until"), createdAt: text("created_at").notNull(), updatedAt: text("updated_at").notNull(),
},t=>[uniqueIndex("uq_node_key").on(t.questionId,t.kind,t.nodeKey),index("idx_node_question").on(t.questionId)]);
export const edges = sqliteTable("graph_edges", {
 id: integer("id").primaryKey({autoIncrement:true}),questionId: integer("question_id").notNull(),
 fromId: integer("from_id").notNull(),toId: integer("to_id").notNull(), relation: text("relation").notNull(),
 articleId: integer("article_id").notNull().default(0), rationale: text("rationale").notNull().default(""),
},t=>[uniqueIndex("uq_edge").on(t.fromId,t.toId,t.relation,t.articleId),index("idx_edge_question").on(t.questionId)]);
export const evidence = sqliteTable("node_evidence", {
 id: integer("id").primaryKey({autoIncrement:true}), nodeId: integer("node_id").notNull(),articleId: integer("article_id").notNull(),
 stance: text("stance").notNull(),quote: text("quote").notNull().default(""),rationale: text("rationale").notNull(),
 attributes:text("attributes").notNull().default("{}"),
},t=>[uniqueIndex("uq_evidence").on(t.nodeId,t.articleId),index("idx_evidence_article").on(t.articleId)]);
export const comments = sqliteTable("node_comments", {
 id: integer("id").primaryKey({autoIncrement:true}),questionId: integer("question_id").notNull(),nodeId: integer("node_id").notNull(),
 body: text("body").notNull(),status: text("status").notNull().default("queued"),response: text("response").notNull().default(""),
 createdAt: text("created_at").notNull(), addressedAt: text("addressed_at"),
},t=>[index("idx_comments_question").on(t.questionId)]);
export const jobs = sqliteTable("research_jobs", {
 id: integer("id").primaryKey({autoIncrement:true}),questionId: integer("question_id").notNull(),nodeId: integer("node_id").notNull(),
 branchId: integer("branch_id").notNull(),depth: integer("depth").notNull().default(1),
 query: text("query").notNull(),queryKey: text("query_key").notNull(),angle: text("angle").notNull(),
 priority: real("priority").notNull().default(1),status: text("status").notNull().default("queued"),
 reason: text("reason").notNull().default(""),result: text("result").notNull().default(""),
 attempts: integer("attempts").notNull().default(0),createdAt: text("created_at").notNull(),updatedAt: text("updated_at").notNull(),
},t=>[uniqueIndex("uq_job_query").on(t.questionId,t.branchId,t.queryKey),index("idx_job_queue").on(t.questionId,t.status,t.priority)]);
export const budgetLedger = sqliteTable("budget_ledger", {
 id: text("id").primaryKey(),day: text("day").notNull(),questionId: integer("question_id").notNull(),branchId: integer("branch_id"),
 runId:text("run_id"),purpose: text("purpose").notNull(), reserved: real("reserved").notNull(),charged: real("charged").notNull().default(0),
 status: text("status").notNull(), inputTokens: integer("input_tokens"),outputTokens: integer("output_tokens"),
 cachedTokens: integer("cached_tokens").notNull().default(0),model: text("model").notNull(),createdAt: text("created_at").notNull(),detail: text("detail").notNull().default(""),
},t=>[index("idx_budget_day").on(t.day)]);
export const researchRuns = sqliteTable("research_runs", {
 id: text("id").primaryKey(),questionId: integer("question_id").notNull(),startedAt: text("started_at").notNull(),finishedAt:text("finished_at"),
 action:text("action").notNull().default("research"),targetKind:text("target_kind").notNull().default("question"),targetId:integer("target_id"),heartbeatAt:text("heartbeat_at"),conclusions:integer("conclusions").notNull().default(0),
 status: text("status").notNull(),added: integer("added").notNull().default(0),analyzed: integer("analyzed").notNull().default(0),
 duplicates: integer("duplicates").notNull().default(0),searches: integer("searches").notNull().default(0),message:text("message").notNull().default(""),
},t=>[index("idx_runs_question").on(t.questionId)]);

export const questionFollowups = sqliteTable("question_followups", {
 id: integer("id").primaryKey({autoIncrement:true}), questionId: integer("question_id").notNull(), nodeId: integer("node_id").notNull(),
 body: text("body").notNull(), bodyHash: text("body_hash").notNull(), status: text("status").notNull().default("queued"),
 explanation: text("explanation").notNull().default(""), targetNodeId: integer("target_node_id"),
 createdAt: text("created_at").notNull(), plannedAt: text("planned_at"),researchedAt:text("researched_at"),
 anchorKind:text("anchor_kind").notNull().default("question"),anchorId:text("anchor_id").notNull().default(""),
 anchorSnapshot:text("anchor_snapshot").notNull().default("{}"),mode:text("mode").notNull().default("followup"),
},t=>[uniqueIndex("uq_followup_question_body").on(t.questionId,t.bodyHash),index("idx_followup_node").on(t.nodeId)]);

export const webSearches = sqliteTable("web_searches", {
 id:text("id").primaryKey(), questionId:integer("question_id").notNull(), jobId:integer("job_id"),
 query:text("query").notNull(), responseText:text("response_text").notNull(), metadata:text("metadata").notNull(),
 createdAt:text("created_at").notNull(),
},t=>[index("idx_web_searches_question").on(t.questionId,t.createdAt)]);

export const conclusions=sqliteTable("conclusions",{
 nodeId:integer("node_id").primaryKey(),questionId:integer("question_id").notNull(),scopeNodeId:integer("scope_node_id").notNull(),
 revision:integer("revision").notNull(),content:text("content").notNull(),inputHash:text("input_hash").notNull(),
 researchRevision:integer("research_revision").notNull(),sourceCount:integer("source_count").notNull(),createdAt:text("created_at").notNull(),
},t=>[uniqueIndex("uq_conclusion_scope").on(t.questionId,t.scopeNodeId)]);
export const conclusionVersions=sqliteTable("conclusion_versions",{
 id:integer("id").primaryKey({autoIncrement:true}),nodeId:integer("node_id").notNull(),questionId:integer("question_id").notNull(),
 revision:integer("revision").notNull(),content:text("content").notNull(),inputHash:text("input_hash").notNull(),createdAt:text("created_at").notNull(),
},t=>[uniqueIndex("uq_conclusion_revision").on(t.nodeId,t.revision)]);

export const researchEvents=sqliteTable("research_events",{
 id:integer("id").primaryKey({autoIncrement:true}),runId:text("run_id").notNull(),questionId:integer("question_id").notNull(),stage:text("stage").notNull(),label:text("label").notNull(),detail:text("detail").notNull().default(""),status:text("status").notNull(),artifactKind:text("artifact_kind").notNull().default(""),artifactId:text("artifact_id").notNull().default(""),startedAt:text("started_at").notNull(),finishedAt:text("finished_at"),
},t=>[index("idx_events_run").on(t.runId,t.id),index("idx_events_question").on(t.questionId,t.id)]);
export const researchClaims=sqliteTable("research_claims",{
 resourceKey:text("resource_key").primaryKey(),runId:text("run_id").notNull(),questionId:integer("question_id").notNull(),kind:text("kind").notNull(),artifactId:text("artifact_id").notNull(),createdAt:text("created_at").notNull(),
},t=>[index("idx_claims_run").on(t.runId),index("idx_claims_question").on(t.questionId)]);
export const researchWriteGuards=sqliteTable("research_write_guards",{id:text("id").primaryKey(),allowed:integer("allowed").notNull()},t=>[check("active_research_cycle",sql`${t.allowed} = 1`)]);
