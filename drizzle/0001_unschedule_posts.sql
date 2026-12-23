-- Scheduled publishing was removed. A post still waiting to go live becomes a
-- draft, and publish_at is cleared. The "scheduled" value and the publish_at
-- column stay for now, unused, and are dropped in a later release.
UPDATE "posts" SET "status" = 'draft' WHERE "status" = 'scheduled';--> statement-breakpoint
UPDATE "posts" SET "publish_at" = NULL WHERE "publish_at" IS NOT NULL;
