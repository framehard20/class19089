CREATE TYPE "public"."withdrawal_outcome" AS ENUM('accepted', 'waived', 'expired', 'not_found');--> statement-breakpoint
CREATE TABLE "withdrawals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purchase_id" uuid,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"outcome" "withdrawal_outcome" NOT NULL,
	"acknowledged_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_purchase_id_purchases_id_fk" FOREIGN KEY ("purchase_id") REFERENCES "public"."purchases"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "withdrawals_purchase_idx" ON "withdrawals" USING btree ("purchase_id");