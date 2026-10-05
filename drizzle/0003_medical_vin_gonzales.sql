CREATE TABLE `question_followups` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`node_id` integer NOT NULL,
	`body` text NOT NULL,
	`body_hash` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`explanation` text DEFAULT '' NOT NULL,
	`target_node_id` integer,
	`created_at` text NOT NULL,
	`planned_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_followup_question_body` ON `question_followups` (`question_id`,`body_hash`);--> statement-breakpoint
CREATE INDEX `idx_followup_node` ON `question_followups` (`node_id`);--> statement-breakpoint
ALTER TABLE `budget_ledger` ADD `cached_tokens` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `feeds` ADD `last_checked_at` text;--> statement-breakpoint
ALTER TABLE `feeds` ADD `last_success_at` text;--> statement-breakpoint
ALTER TABLE `feeds` ADD `last_error` text;--> statement-breakpoint
ALTER TABLE `feeds` ADD `consecutive_failures` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `feeds` ADD `next_retry_at` text;