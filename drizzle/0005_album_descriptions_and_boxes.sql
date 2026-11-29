CREATE TABLE "box" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"ranked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "box_title_not_empty" CHECK (length(trim("box"."title")) > 0)
);
--> statement-breakpoint
ALTER TABLE "box" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "box_album" (
	"box_id" uuid NOT NULL,
	"album_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "box_album_box_id_album_id_pk" PRIMARY KEY("box_id","album_id")
);
--> statement-breakpoint
ALTER TABLE "box_album" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "album" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "album" ADD COLUMN "description_url" text;--> statement-breakpoint
ALTER TABLE "album" ADD COLUMN "description_synced_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "box" ADD CONSTRAINT "box_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_album" ADD CONSTRAINT "box_album_box_id_box_id_fk" FOREIGN KEY ("box_id") REFERENCES "public"."box"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_album" ADD CONSTRAINT "box_album_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "box_user_id_idx" ON "box" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "box_updated_at_idx" ON "box" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "box_album_album_id_idx" ON "box_album" USING btree ("album_id");