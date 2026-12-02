-- Migrasi portfolio multi-broker (dihasilkan drizzle-kit lalu diedit manual).
-- DB production sudah punya tabel lama (dibuat via db:push), jadi SQL ini
-- INKREMENTAL, bukan create-all. Review sebelum dijalankan ke Turso auth DB.
--
-- Urutan wajib:
--   1. Buat portfolio_broker
--   2. Backfill 1 broker "Lainnya" (fee 0) per user yang punya holding
--   3. Rebuild portfolio_holding (broker_id NOT NULL + cost_fee + unique baru)
--   4. Buat portfolio_transaction
-- "Lainnya" memakai 1 dari 20 slot broker; user bisa rename/hapus lewat
-- setting broker setelah migrasi.

CREATE TABLE `portfolio_broker` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`name_key` text NOT NULL,
	`buy_fee_percent` real DEFAULT 0 NOT NULL,
	`sell_fee_percent` real DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_broker_user_name_key_idx` ON `portfolio_broker` (`user_id`,`name_key`);--> statement-breakpoint
INSERT INTO `portfolio_broker` (`id`, `user_id`, `name`, `name_key`, `buy_fee_percent`, `sell_fee_percent`, `created_at`, `updated_at`)
SELECT
	('broker_lainnya_' || `user`.`id`),
	`user`.`id`,
	'Lainnya',
	'lainnya',
	0,
	0,
	unixepoch(),
	unixepoch()
FROM `user`
WHERE `user`.`id` IN (SELECT DISTINCT `user_id` FROM `portfolio_holding`);--> statement-breakpoint
CREATE TABLE `portfolio_holding_new` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`symbol` text NOT NULL,
	`broker_id` text NOT NULL,
	`lots` integer NOT NULL,
	`avg_price` real NOT NULL,
	`cost_fee` real DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`broker_id`) REFERENCES `portfolio_broker`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
INSERT INTO `portfolio_holding_new` (`id`, `user_id`, `symbol`, `broker_id`, `lots`, `avg_price`, `cost_fee`, `created_at`, `updated_at`)
SELECT
	`id`,
	`user_id`,
	`symbol`,
	('broker_lainnya_' || `user_id`),
	`lots`,
	`avg_price`,
	0,
	`created_at`,
	`updated_at`
FROM `portfolio_holding`;--> statement-breakpoint
DROP TABLE `portfolio_holding`;--> statement-breakpoint
ALTER TABLE `portfolio_holding_new` RENAME TO `portfolio_holding`;--> statement-breakpoint
CREATE UNIQUE INDEX `portfolio_holding_user_symbol_broker_idx` ON `portfolio_holding` (`user_id`,`symbol`,`broker_id`);--> statement-breakpoint
CREATE TABLE `portfolio_transaction` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`symbol` text NOT NULL,
	`broker_id` text,
	`broker_name` text NOT NULL,
	`side` text NOT NULL,
	`lots` integer NOT NULL,
	`price` real NOT NULL,
	`fee_amount` real DEFAULT 0 NOT NULL,
	`avg_price_at_sell` real,
	`realized_pnl` real,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`broker_id`) REFERENCES `portfolio_broker`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `portfolio_transaction_user_symbol_idx` ON `portfolio_transaction` (`user_id`,`symbol`);--> statement-breakpoint
CREATE INDEX `portfolio_transaction_user_created_idx` ON `portfolio_transaction` (`user_id`,`created_at`);