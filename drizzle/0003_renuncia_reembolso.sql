ALTER TABLE "purchases" ADD COLUMN "refund_waived_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "purchases" ADD COLUMN "refund_waiver_text" text;