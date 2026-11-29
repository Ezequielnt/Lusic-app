CREATE TABLE "track" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"album_id" uuid NOT NULL,
	"recording_mbid" uuid NOT NULL,
	"position" integer NOT NULL,
	"disc" integer DEFAULT 1 NOT NULL,
	"number" text NOT NULL,
	"title" text NOT NULL,
	"length_ms" integer,
	CONSTRAINT "track_album_position_unique" UNIQUE("album_id","position")
);
--> statement-breakpoint
ALTER TABLE "track" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "track_rating" (
	"user_id" text NOT NULL,
	"track_id" uuid NOT NULL,
	"score" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "track_rating_user_id_track_id_pk" PRIMARY KEY("user_id","track_id"),
	CONSTRAINT "track_rating_score_range" CHECK ("track_rating"."score" between 1 and 10)
);
--> statement-breakpoint
ALTER TABLE "track_rating" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "album" ADD COLUMN "release_mbid" uuid;--> statement-breakpoint
ALTER TABLE "album" ADD COLUMN "tracks_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "track" ADD CONSTRAINT "track_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track_rating" ADD CONSTRAINT "track_rating_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track_rating" ADD CONSTRAINT "track_rating_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "track_rating_track_id_idx" ON "track_rating" USING btree ("track_id");