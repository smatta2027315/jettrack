-- Purpose: Add accountStatus to the existing JetTrack user table for account approval tracking.
USE jettrack;

ALTER TABLE `user`
ADD COLUMN `accountStatus`
VARCHAR(20) NOT NULL DEFAULT 'active';
