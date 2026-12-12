CREATE TABLE `circle_bonus` (
	`id` text PRIMARY KEY NOT NULL,
	`child_id` text NOT NULL,
	`day` text NOT NULL,
	`points` integer NOT NULL,
	`reason` text,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`child_id`) REFERENCES `child`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`created_by`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "circle_bonus_points_positive" CHECK("circle_bonus"."points" > 0)
);
--> statement-breakpoint
CREATE INDEX `circle_bonus_child_day_idx` ON `circle_bonus` (`child_id`,`day`);--> statement-breakpoint
CREATE TABLE `screen_session` (
	`id` text PRIMARY KEY NOT NULL,
	`child_id` text NOT NULL,
	`day` text NOT NULL,
	`started_at` integer NOT NULL,
	`planned_minutes` integer NOT NULL,
	`ended_at` integer,
	`used_minutes` integer,
	FOREIGN KEY (`child_id`) REFERENCES `child`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `screen_session_child_day_idx` ON `screen_session` (`child_id`,`day`);