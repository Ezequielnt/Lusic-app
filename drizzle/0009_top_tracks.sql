CREATE TABLE "top_track" (
	"user_id" text NOT NULL,
	"album_id" uuid NOT NULL,
	"track_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "top_track_user_id_album_id_position_pk" PRIMARY KEY("user_id","album_id","position"),
	CONSTRAINT "top_track_user_track_unique" UNIQUE("user_id","track_id"),
	CONSTRAINT "top_track_position_range" CHECK ("top_track"."position" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "top_track" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "top_track" ADD CONSTRAINT "top_track_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "top_track" ADD CONSTRAINT "top_track_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "top_track" ADD CONSTRAINT "top_track_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "top_track_album_id_idx" ON "top_track" USING btree ("album_id");