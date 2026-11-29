CREATE TABLE "favorite_album" (
	"user_id" text NOT NULL,
	"album_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favorite_album_user_id_position_pk" PRIMARY KEY("user_id","position"),
	CONSTRAINT "favorite_album_user_album_unique" UNIQUE("user_id","album_id"),
	CONSTRAINT "favorite_album_position_range" CHECK ("favorite_album"."position" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "favorite_album" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "review" DROP CONSTRAINT "review_body_not_empty";--> statement-breakpoint
ALTER TABLE "review" ALTER COLUMN "body" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "favorite_album" ADD CONSTRAINT "favorite_album_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "favorite_album" ADD CONSTRAINT "favorite_album_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_body_not_empty" CHECK ("review"."body" is null or length(trim("review"."body")) > 0);