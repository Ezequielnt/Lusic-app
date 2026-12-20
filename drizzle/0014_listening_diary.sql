CREATE TABLE "listen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"album_id" uuid NOT NULL,
	"listened_on" date NOT NULL,
	"score" smallint,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listen_score_range" CHECK ("listen"."score" between 1 and 10),
	CONSTRAINT "listen_note_length" CHECK (length("listen"."note") <= 500)
);
--> statement-breakpoint
ALTER TABLE "listen" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "listen" ADD CONSTRAINT "listen_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listen" ADD CONSTRAINT "listen_album_id_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listen_user_id_listened_on_idx" ON "listen" USING btree ("user_id","listened_on","created_at");--> statement-breakpoint
CREATE INDEX "listen_album_id_idx" ON "listen" USING btree ("album_id");