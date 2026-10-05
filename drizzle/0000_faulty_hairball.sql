CREATE TABLE `articles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`source` text NOT NULL,
	`excerpt` text DEFAULT '' NOT NULL,
	`published_at` text,
	`fetched_at` text NOT NULL,
	`analysis_status` text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_articles_question_date` ON `articles` (`question_id`,`published_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_article_question_url` ON `articles` (`question_id`,`url`);--> statement-breakpoint
CREATE TABLE `feeds` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`label` text NOT NULL,
	`url` text NOT NULL,
	`enabled` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_feeds_question` ON `feeds` (`question_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_feed_question_url` ON `feeds` (`question_id`,`url`);--> statement-breakpoint
CREATE TABLE `findings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`article_id` integer NOT NULL,
	`question_id` integer NOT NULL,
	`theme` text NOT NULL,
	`core_claim` text NOT NULL,
	`claim` text NOT NULL,
	`stance` text NOT NULL,
	`confidence` text NOT NULL,
	`rationale` text NOT NULL,
	`analyzed_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_findings_question_theme` ON `findings` (`question_id`,`theme`);--> statement-breakpoint
CREATE INDEX `idx_findings_article` ON `findings` (`article_id`);--> statement-breakpoint
CREATE TABLE `questions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`created_at` text NOT NULL,
	`last_refresh_at` text,
	`last_error` text
);
