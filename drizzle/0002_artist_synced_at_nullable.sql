ALTER TABLE "artist" ALTER COLUMN "synced_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "artist" ALTER COLUMN "synced_at" DROP NOT NULL;