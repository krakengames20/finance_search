CREATE TABLE `research_claims` (
	`resource_key` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`question_id` integer NOT NULL,
	`kind` text NOT NULL,
	`artifact_id` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_claims_run` ON `research_claims` (`run_id`);--> statement-breakpoint
CREATE INDEX `idx_claims_question` ON `research_claims` (`question_id`);--> statement-breakpoint
CREATE TABLE `research_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`run_id` text NOT NULL,
	`question_id` integer NOT NULL,
	`stage` text NOT NULL,
	`label` text NOT NULL,
	`detail` text DEFAULT '' NOT NULL,
	`status` text NOT NULL,
	`artifact_kind` text DEFAULT '' NOT NULL,
	`artifact_id` text DEFAULT '' NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text
);
--> statement-breakpoint
CREATE INDEX `idx_events_run` ON `research_events` (`run_id`,`id`);--> statement-breakpoint
CREATE INDEX `idx_events_question` ON `research_events` (`question_id`,`id`);--> statement-breakpoint
CREATE TABLE `research_write_guards` (
	`id` text PRIMARY KEY NOT NULL,
	`allowed` integer NOT NULL,
	CONSTRAINT "active_research_cycle" CHECK("research_write_guards"."allowed" = 1)
);
--> statement-breakpoint
ALTER TABLE `articles` ADD `analyzed_at` text;--> statement-breakpoint
ALTER TABLE `budget_ledger` ADD `run_id` text;--> statement-breakpoint
ALTER TABLE `question_followups` ADD `researched_at` text;--> statement-breakpoint
ALTER TABLE `research_runs` ADD `action` text DEFAULT 'research' NOT NULL;--> statement-breakpoint
ALTER TABLE `research_runs` ADD `target_kind` text DEFAULT 'question' NOT NULL;--> statement-breakpoint
ALTER TABLE `research_runs` ADD `target_id` integer;--> statement-breakpoint
ALTER TABLE `research_runs` ADD `heartbeat_at` text;--> statement-breakpoint
ALTER TABLE `research_runs` ADD `conclusions` integer DEFAULT 0 NOT NULL;