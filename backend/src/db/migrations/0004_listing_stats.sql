CREATE TABLE "listing_stats" (
	"id" varchar(50) PRIMARY KEY NOT NULL,
	"establishment_id" varchar(50) NOT NULL,
	"doctor_id" varchar(50) DEFAULT '' NOT NULL,
	"date" varchar(20) NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	"directions" integer DEFAULT 0 NOT NULL,
	"shares" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "listing_stats" ADD CONSTRAINT "listing_stats_establishment_id_establishments_id_fk" FOREIGN KEY ("establishment_id") REFERENCES "public"."establishments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "listing_stats_target_date" ON "listing_stats" USING btree ("establishment_id","doctor_id","date");--> statement-breakpoint
CREATE INDEX "listing_stats_date" ON "listing_stats" USING btree ("date");