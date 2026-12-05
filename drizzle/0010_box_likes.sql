CREATE TABLE "box_like" (
	"user_id" text NOT NULL,
	"box_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "box_like_user_id_box_id_pk" PRIMARY KEY("user_id","box_id")
);
--> statement-breakpoint
ALTER TABLE "box_like" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "box_like" ADD CONSTRAINT "box_like_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "box_like" ADD CONSTRAINT "box_like_box_id_box_id_fk" FOREIGN KEY ("box_id") REFERENCES "public"."box"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "box_like_box_id_idx" ON "box_like" USING btree ("box_id");