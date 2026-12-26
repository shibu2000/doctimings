ALTER TABLE "users" ADD COLUMN "tokens_valid_after" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "users" SET "tokens_valid_after" = "updated_at";
