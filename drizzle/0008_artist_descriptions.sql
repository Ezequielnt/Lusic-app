ALTER TABLE "artist" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN "description_url" text;--> statement-breakpoint
ALTER TABLE "artist" ADD COLUMN "description_synced_at" timestamp with time zone;