CREATE TABLE `concert_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`concert_id` integer NOT NULL,
	`sort_order` integer NOT NULL,
	`section` text,
	`display_title` text NOT NULL,
	`song_id` integer,
	`note` text,
	FOREIGN KEY (`concert_id`) REFERENCES `concerts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `concert_items_concert_order_idx` ON `concert_items` (`concert_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `concert_items_song_id_idx` ON `concert_items` (`song_id`);--> statement-breakpoint
CREATE TABLE `concerts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`artist` text,
	`concert_date` text NOT NULL,
	`venue` text,
	`note` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `concerts_date_idx` ON `concerts` (`concert_date`);--> statement-breakpoint
CREATE TABLE `lyric_versions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`song_id` integer NOT NULL,
	`language_code` text NOT NULL,
	`label` text,
	`translated_title` text,
	`lines` text NOT NULL,
	`line_count` integer DEFAULT 0 NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`source` text,
	`translator` text,
	`license_status` text,
	`note` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `lyric_versions_song_id_idx` ON `lyric_versions` (`song_id`);--> statement-breakpoint
CREATE INDEX `lyric_versions_song_lang_idx` ON `lyric_versions` (`song_id`,`language_code`);--> statement-breakpoint
CREATE TABLE `songs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`parent_song_id` integer,
	`title` text NOT NULL,
	`title_ruby` text,
	`aliases` text DEFAULT '[]' NOT NULL,
	`artist` text,
	`album_title` text,
	`composer` text,
	`lyricist` text,
	`arranger` text,
	`youtube_video_id` text,
	`cover_aspect` text DEFAULT '16:9' NOT NULL,
	`default_language_code` text DEFAULT 'ja' NOT NULL,
	`lyric_offset_ms` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`parent_song_id`) REFERENCES `songs`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `songs_parent_song_id_idx` ON `songs` (`parent_song_id`);--> statement-breakpoint
CREATE INDEX `songs_youtube_video_id_idx` ON `songs` (`youtube_video_id`);