CREATE TABLE "album_like" (
	"user_id" text NOT NULL,
	"album_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "album_like_user_id_album_id_pk" PRIMARY KEY("user_id","album_id")
);
--> statement-breakpoint
ALTER TABLE "album_like" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "track_like" (
	"user_id" text NOT NULL,
	"track_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "track_like_user_id_track_id_pk" PRIMARY KEY("user_id","track_id")
);
--> statement-breakpoint
ALTER TABLE "track_like" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "album_like" ADD CONSTRAINT "album_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "album_like" ADD CONSTRAINT "album_like_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track_like" ADD CONSTRAINT "track_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "track_like" ADD CONSTRAINT "track_like_track_id_track_id_fk" FOREIGN KEY ("track_id") REFERENCES "public"."track"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "album_like_album_id_idx" ON "album_like" USING btree ("album_id");--> statement-breakpoint
CREATE INDEX "album_like_created_at_idx" ON "album_like" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "track_like_track_id_idx" ON "track_like" USING btree ("track_id");