CREATE TABLE "box_comment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"box_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "box_comment_body_length" CHECK (length(trim("box_comment"."body")) between 1 and 1000)
);
--> statement-breakpoint
ALTER TABLE "box_comment" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "box_comment" ADD CONSTRAINT "box_comment_box_id_box_id_fk" FOREIGN KEY ("box_id") REFERENCES "public"."box"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_comment" ADD CONSTRAINT "box_comment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "box_comment_box_id_created_at_idx" ON "box_comment" USING btree ("box_id","created_at");--> statement-breakpoint
CREATE INDEX "box_comment_user_id_created_at_idx" ON "box_comment" USING btree ("user_id","created_at");