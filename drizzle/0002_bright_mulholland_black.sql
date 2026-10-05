CREATE TABLE `budget_ledger` (
	`id` text PRIMARY KEY NOT NULL,
	`day` text NOT NULL,
	`question_id` integer NOT NULL,
	`branch_id` integer,
	`purpose` text NOT NULL,
	`reserved` real NOT NULL,
	`charged` real DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`input_tokens` integer,
	`output_tokens` integer,
	`model` text NOT NULL,
	`created_at` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_budget_day` ON `budget_ledger` (`day`);--> statement-breakpoint
CREATE TABLE `node_comments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`node_id` integer NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`response` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`addressed_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_comments_question` ON `node_comments` (`question_id`);--> statement-breakpoint
CREATE TABLE `graph_edges` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`from_id` integer NOT NULL,
	`to_id` integer NOT NULL,
	`relation` text NOT NULL,
	`article_id` integer DEFAULT 0 NOT NULL,
	`rationale` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_edge` ON `graph_edges` (`from_id`,`to_id`,`relation`,`article_id`);--> statement-breakpoint
CREATE INDEX `idx_edge_question` ON `graph_edges` (`question_id`);--> statement-breakpoint
CREATE TABLE `node_evidence` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`node_id` integer NOT NULL,
	`article_id` integer NOT NULL,
	`stance` text NOT NULL,
	`quote` text DEFAULT '' NOT NULL,
	`rationale` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_evidence` ON `node_evidence` (`node_id`,`article_id`);--> statement-breakpoint
CREATE INDEX `idx_evidence_article` ON `node_evidence` (`article_id`);--> statement-breakpoint
CREATE TABLE `research_jobs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`node_id` integer NOT NULL,
	`branch_id` integer NOT NULL,
	`depth` integer DEFAULT 1 NOT NULL,
	`query` text NOT NULL,
	`query_key` text NOT NULL,
	`angle` text NOT NULL,
	`priority` real DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`reason` text DEFAULT '' NOT NULL,
	`result` text DEFAULT '' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_job_query` ON `research_jobs` (`question_id`,`branch_id`,`query_key`);--> statement-breakpoint
CREATE INDEX `idx_job_queue` ON `research_jobs` (`question_id`,`status`,`priority`);--> statement-breakpoint
CREATE TABLE `graph_nodes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`kind` text NOT NULL,
	`node_key` text NOT NULL,
	`label` text NOT NULL,
	`summary` text DEFAULT '' NOT NULL,
	`branch_id` integer,
	`depth` integer DEFAULT 0 NOT NULL,
	`impact` integer DEFAULT 2 NOT NULL,
	`uncertainty` integer DEFAULT 3 NOT NULL,
	`next_test` text DEFAULT '' NOT NULL,
	`no_novelty` integer DEFAULT 0 NOT NULL,
	`cooldown_until` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_node_key` ON `graph_nodes` (`question_id`,`kind`,`node_key`);--> statement-breakpoint
CREATE INDEX `idx_node_question` ON `graph_nodes` (`question_id`);--> statement-breakpoint
CREATE TABLE `research_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`question_id` integer NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`status` text NOT NULL,
	`added` integer DEFAULT 0 NOT NULL,
	`analyzed` integer DEFAULT 0 NOT NULL,
	`duplicates` integer DEFAULT 0 NOT NULL,
	`searches` integer DEFAULT 0 NOT NULL,
	`message` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_runs_question` ON `research_runs` (`question_id`);--> statement-breakpoint
CREATE TABLE `research_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`daily_cap` real DEFAULT 3 NOT NULL,
	`paused` integer DEFAULT 0 NOT NULL,
	`lock_owner` text,
	`lock_until` text
);
--> statement-breakpoint
ALTER TABLE `articles` ADD `canonical_url` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `content_hash` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `fingerprint` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `duplicate_of` integer;--> statement-breakpoint
ALTER TABLE `articles` ADD `novelty` text DEFAULT 'unreviewed' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `novelty_reason` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `origin_group` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `independence` text DEFAULT 'unknown' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `genre` text DEFAULT 'unknown' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `source_text` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `research_job_id` integer;--> statement-breakpoint
ALTER TABLE `articles` ADD `analysis_version` integer DEFAULT 0 NOT NULL;