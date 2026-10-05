ALTER TABLE `articles` ADD `significant` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `curator_note` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `saved_at` text;--> statement-breakpoint
ALTER TABLE `articles` ADD `relevance` text;--> statement-breakpoint
ALTER TABLE `articles` ADD `relevance_reason` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `subquestion` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `evidence_basis` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `articles` SET `analysis_status`='pending';
