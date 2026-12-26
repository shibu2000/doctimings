CREATE TABLE "live_updates" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"doctor_id" varchar(50) NOT NULL,
	"establishment_id" varchar(50) NOT NULL,
	"date" varchar(20) NOT NULL,
	"status" varchar(30) NOT NULL,
	"expected_at" varchar(20),
	"current_token" integer,
	"tokens_full" boolean DEFAULT false NOT NULL,
	"note" varchar(140) DEFAULT '' NOT NULL,
	"updated_by" varchar(150) DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "establishments" ADD COLUMN "plan" varchar(30) DEFAULT 'Free' NOT NULL;--> statement-breakpoint
ALTER TABLE "establishments" ADD COLUMN "plan_expires_at" varchar(20);--> statement-breakpoint
ALTER TABLE "live_updates" ADD CONSTRAINT "live_updates_doctor_id_doctors_id_fk" FOREIGN KEY ("doctor_id") REFERENCES "public"."doctors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_updates" ADD CONSTRAINT "live_updates_establishment_id_establishments_id_fk" FOREIGN KEY ("establishment_id") REFERENCES "public"."establishments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "live_updates_sitting_date" ON "live_updates" USING btree ("doctor_id","establishment_id","date");--> statement-breakpoint
CREATE INDEX "live_updates_date" ON "live_updates" USING btree ("date");