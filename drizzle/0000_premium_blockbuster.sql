CREATE TABLE `instance_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`instance_id` text NOT NULL,
	`event_type` text NOT NULL,
	`message` text NOT NULL,
	`metadata` text DEFAULT '{}',
	`created_at` integer NOT NULL,
	FOREIGN KEY (`instance_id`) REFERENCES `instances`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_logs_instance_id` ON `instance_logs` (`instance_id`);--> statement-breakpoint
CREATE INDEX `idx_logs_created_at` ON `instance_logs` (`created_at`);--> statement-breakpoint
CREATE TABLE `instances` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`service` text NOT NULL,
	`gpu_type` text NOT NULL,
	`status` text DEFAULT 'running' NOT NULL,
	`started_at` integer NOT NULL,
	`stopped_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_instances_status` ON `instances` (`status`);--> statement-breakpoint
CREATE INDEX `idx_instances_started_at` ON `instances` (`started_at`);