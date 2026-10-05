CREATE TABLE `conclusion_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`node_id` integer NOT NULL,
	`question_id` integer NOT NULL,
	`revision` integer NOT NULL,
	`content` text NOT NULL,
	`input_hash` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_conclusion_revision` ON `conclusion_versions` (`node_id`,`revision`);--> statement-breakpoint
CREATE TABLE `conclusions` (
	`node_id` integer PRIMARY KEY NOT NULL,
	`question_id` integer NOT NULL,
	`scope_node_id` integer NOT NULL,
	`revision` integer NOT NULL,
	`content` text NOT NULL,
	`input_hash` text NOT NULL,
	`research_revision` integer NOT NULL,
	`source_count` integer NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_conclusion_scope` ON `conclusions` (`question_id`,`scope_node_id`);--> statement-breakpoint
ALTER TABLE `question_followups` ADD `anchor_kind` text DEFAULT 'question' NOT NULL;--> statement-breakpoint
ALTER TABLE `question_followups` ADD `anchor_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `question_followups` ADD `anchor_snapshot` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `question_followups` ADD `mode` text DEFAULT 'followup' NOT NULL;--> statement-breakpoint
ALTER TABLE `questions` ADD `research_revision` integer DEFAULT 0 NOT NULL;