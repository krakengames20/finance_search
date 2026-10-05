CREATE TABLE `web_searches` (
	`id` text PRIMARY KEY NOT NULL,
	`question_id` integer NOT NULL,
	`job_id` integer,
	`query` text NOT NULL,
	`response_text` text NOT NULL,
	`metadata` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_web_searches_question` ON `web_searches` (`question_id`,`created_at`);
--> statement-breakpoint
UPDATE feeds SET enabled=0;
--> statement-breakpoint
UPDATE questions SET last_error=NULL WHERE last_error LIKE '%Source returned HTTP 503%' OR last_error LIKE '%waiting to retry after an unavailable source response%';
