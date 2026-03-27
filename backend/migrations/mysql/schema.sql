SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `version` BIGINT NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `applied_at` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `members` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` TEXT NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NOT NULL DEFAULT '',
  `membership` VARCHAR(255) NOT NULL,
  `joinDate` VARCHAR(32) NOT NULL,
  `status` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `trainers` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` TEXT NULL,
  `email` VARCHAR(255) NULL,
  `phone` VARCHAR(64) NULL,
  `specialty` VARCHAR(255) NULL,
  `experience` VARCHAR(64) NULL,
  `members` INT NULL,
  `rating` DOUBLE NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `classes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` TEXT NOT NULL,
  `trainerId` BIGINT NULL,
  `trainerName` TEXT NOT NULL,
  `schedule` TEXT NOT NULL,
  `capacity` INT NOT NULL DEFAULT 0,
  `enrolled` INT NOT NULL DEFAULT 0,
  `level` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_classes_trainer`
    FOREIGN KEY (`trainerId`) REFERENCES `trainers`(`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bookings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member` TEXT NOT NULL,
  `classId` BIGINT NULL,
  `className` TEXT NOT NULL,
  `date` VARCHAR(32) NOT NULL,
  `time` VARCHAR(16) NOT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Подтверждено',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_bookings_class`
    FOREIGN KEY (`classId`) REFERENCES `classes`(`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` TEXT NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(64) NOT NULL DEFAULT '',
  `role` VARCHAR(64) NOT NULL,
  `password` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `userId` BIGINT NOT NULL,
  `token` VARCHAR(255) NOT NULL,
  `createdAt` VARCHAR(64) NOT NULL,
  `expiresAt` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sessions_token` (`token`),
  CONSTRAINT `fk_sessions_user`
    FOREIGN KEY (`userId`) REFERENCES `users`(`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `services` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` TEXT NULL,
  `category` VARCHAR(255) NULL,
  `price` INT NULL,
  `unit` VARCHAR(64) NULL,
  `description` TEXT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `type` VARCHAR(128) NULL,
  `title` TEXT NULL,
  `message` TEXT NULL,
  `createdAt` VARCHAR(64) NULL,
  `isRead` TINYINT(1) NOT NULL DEFAULT 0,
  `refType` VARCHAR(64) NULL,
  `refId` VARCHAR(64) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `membership_plans` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NULL,
  `price` INT NULL,
  `period` VARCHAR(64) NULL,
  `visits` VARCHAR(64) NULL,
  `perksJson` LONGTEXT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `crm_notes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `memberId` BIGINT NOT NULL,
  `text` TEXT NOT NULL,
  `createdAt` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_crm_notes_member`
    FOREIGN KEY (`memberId`) REFERENCES `members`(`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `calendar_slots` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `date` VARCHAR(32) NULL,
  `time` VARCHAR(16) NULL,
  `className` TEXT NULL,
  `trainer` TEXT NULL,
  `capacity` INT NULL,
  `booked` INT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `receipts` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `memberId` BIGINT NOT NULL,
  `memberName` TEXT NOT NULL,
  `membership` VARCHAR(255) NOT NULL,
  `itemsJson` LONGTEXT NOT NULL,
  `subtotal` INT NOT NULL DEFAULT 0,
  `discount` INT NOT NULL DEFAULT 0,
  `total` INT NOT NULL DEFAULT 0,
  `createdAt` VARCHAR(64) NOT NULL,
  `note` TEXT NOT NULL,
  `paymentId` BIGINT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_receipts_member`
    FOREIGN KEY (`memberId`) REFERENCES `members`(`id`)
    ON DELETE CASCADE,
  CONSTRAINT `ck_receipts_subtotal_non_negative` CHECK (`subtotal` >= 0),
  CONSTRAINT `ck_receipts_discount_non_negative` CHECK (`discount` >= 0),
  CONSTRAINT `ck_receipts_total_non_negative` CHECK (`total` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `member` TEXT NOT NULL,
  `amount` INT NOT NULL,
  `method` TEXT NOT NULL,
  `date` VARCHAR(32) NOT NULL,
  `status` VARCHAR(64) NOT NULL,
  `receiptId` BIGINT NULL,
  `provider` VARCHAR(128) NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_payments_receipt`
    FOREIGN KEY (`receiptId`) REFERENCES `receipts`(`id`)
    ON DELETE SET NULL,
  CONSTRAINT `ck_payments_amount_non_negative` CHECK (`amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `deals` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `client` TEXT NULL,
  `offer` TEXT NULL,
  `value` INT NULL,
  `stage` VARCHAR(128) NULL,
  `probability` INT NULL,
  `manager` VARCHAR(255) NULL,
  `nextStep` TEXT NULL,
  `date` VARCHAR(32) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demand_history` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `month` VARCHAR(32) NULL,
  `visits` INT NULL,
  `pool` INT NULL,
  `tennis` INT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `workout_templates` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NULL,
  `description` TEXT NULL,
  `category` VARCHAR(128) NULL,
  `level` VARCHAR(64) NULL,
  `duration` INT NULL,
  `defaultCapacity` INT NULL,
  `created_at` VARCHAR(64) NOT NULL DEFAULT (CURRENT_TIMESTAMP),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `vk_accounts` (
  `vkUserId` VARCHAR(128) NOT NULL,
  `userId` BIGINT NOT NULL,
  `profileJson` LONGTEXT NOT NULL,
  `createdAt` VARCHAR(64) NOT NULL,
  `updatedAt` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`vkUserId`),
  UNIQUE KEY `uq_vk_accounts_user_id` (`userId`),
  CONSTRAINT `fk_vk_accounts_user`
    FOREIGN KEY (`userId`) REFERENCES `users`(`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX `idx_users_email` ON `users` (`email`);
CREATE INDEX `idx_sessions_token` ON `sessions` (`token`);
CREATE INDEX `idx_sessions_user_id` ON `sessions` (`userId`);
CREATE INDEX `idx_members_email` ON `members` (`email`);
CREATE INDEX `idx_members_status` ON `members` (`status`);
CREATE INDEX `idx_members_membership` ON `members` (`membership`);
CREATE INDEX `idx_bookings_member` ON `bookings` (`member`(191));
CREATE INDEX `idx_bookings_class_id` ON `bookings` (`classId`);
CREATE INDEX `idx_bookings_date` ON `bookings` (`date`);
CREATE INDEX `idx_bookings_status` ON `bookings` (`status`);
CREATE INDEX `idx_payments_member` ON `payments` (`member`(191));
CREATE INDEX `idx_payments_status` ON `payments` (`status`);
CREATE INDEX `idx_payments_date` ON `payments` (`date`);
CREATE INDEX `idx_payments_receipt_id` ON `payments` (`receiptId`);
CREATE INDEX `idx_notifications_ref` ON `notifications` (`refType`, `refId`);
CREATE INDEX `idx_notifications_created` ON `notifications` (`createdAt`);
CREATE INDEX `idx_receipts_member_id` ON `receipts` (`memberId`);
CREATE INDEX `idx_receipts_created` ON `receipts` (`createdAt`);
CREATE INDEX `idx_crm_notes_member_id` ON `crm_notes` (`memberId`);
CREATE INDEX `idx_deals_stage` ON `deals` (`stage`);
CREATE INDEX `idx_deals_manager` ON `deals` (`manager`);
CREATE INDEX `idx_vk_accounts_user_id` ON `vk_accounts` (`userId`);
