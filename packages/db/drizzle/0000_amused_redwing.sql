CREATE TABLE `classes` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_id` text NOT NULL,
	`session_number` integer DEFAULT 1 NOT NULL,
	`title` text NOT NULL,
	`date` text NOT NULL,
	`summary` text,
	`notes_markdown` text DEFAULT '' NOT NULL,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_classes_subject_id` ON `classes` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_classes_date` ON `classes` (`date`);--> statement-breakpoint
CREATE TABLE `deliverables` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_id` text NOT NULL,
	`title` text NOT NULL,
	`type` text NOT NULL,
	`weight_percentage` real DEFAULT 0,
	`due_date` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`max_grade` real DEFAULT 100,
	`obtained_grade` real,
	`submission_notes` text,
	`feedback` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_deliverables_subject_id` ON `deliverables` (`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_deliverables_due_date` ON `deliverables` (`due_date`);--> statement-breakpoint
CREATE INDEX `idx_deliverables_status` ON `deliverables` (`status`);--> statement-breakpoint
CREATE TABLE `flashcards` (
	`id` text PRIMARY KEY NOT NULL,
	`class_id` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`mastery_level` integer DEFAULT 0 NOT NULL,
	`last_reviewed_at` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_flashcards_class_id` ON `flashcards` (`class_id`);--> statement-breakpoint
CREATE INDEX `idx_flashcards_mastery` ON `flashcards` (`mastery_level`);--> statement-breakpoint
CREATE TABLE `knowledge_sources` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`provider_or_platform` text,
	`code` text,
	`status` text DEFAULT 'active' NOT NULL,
	`current_period` text,
	`total_credits` integer,
	`completed_credits` integer,
	`estimated_hours` integer,
	`completed_hours` integer,
	`certificate_url` text,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_knowledge_sources_type` ON `knowledge_sources` (`type`);--> statement-breakpoint
CREATE INDEX `idx_knowledge_sources_status` ON `knowledge_sources` (`status`);--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` text PRIMARY KEY NOT NULL,
	`source_id` text NOT NULL,
	`name` text NOT NULL,
	`code` text,
	`instructor` text,
	`credits` integer,
	`period` text,
	`status` text DEFAULT 'active' NOT NULL,
	`color_token` text DEFAULT 'primary',
	`current_grade` real,
	`min_passing_grade` real DEFAULT 50,
	`created_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	`updated_at` text DEFAULT (CURRENT_TIMESTAMP) NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `knowledge_sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_subjects_source_id` ON `subjects` (`source_id`);--> statement-breakpoint
CREATE INDEX `idx_subjects_status` ON `subjects` (`status`);