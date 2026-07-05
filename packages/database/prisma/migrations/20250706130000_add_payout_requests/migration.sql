-- CreateEnum
CREATE TYPE "PayoutStatus" AS ENUM ('pending_winner_response', 'winner_responded', 'pending_kyc', 'kyc_submitted', 'under_review', 'approved', 'paid', 'rejected', 'expired', 'forfeited', 'zero_net');

-- CreateTable
CREATE TABLE "payout_requests" (
    "id" UUID NOT NULL,
    "winner_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "draw_id" UUID NOT NULL,
    "status" "PayoutStatus" NOT NULL DEFAULT 'pending_winner_response',
    "gross_amount" DECIMAL(18,2),
    "tax_withholding" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "fees" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "conversion_cost" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "other_deductions" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "net_amount" DECIMAL(18,2),
    "currency" CHAR(3),
    "minimum_threshold" DECIMAL(18,2),
    "winner_response_deadline_at" TIMESTAMPTZ(3),
    "kyc_deadline_at" TIMESTAMPTZ(3),
    "responded_at" TIMESTAMPTZ(3),
    "kyc_submitted_at" TIMESTAMPTZ(3),
    "reviewed_at" TIMESTAMPTZ(3),
    "reviewed_by_admin_id" UUID,
    "approved_at" TIMESTAMPTZ(3),
    "paid_at" TIMESTAMPTZ(3),
    "paid_reference" VARCHAR(255),
    "rejection_reason" TEXT,
    "internal_notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "payout_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payout_requests_winner_id_key" ON "payout_requests"("winner_id");

-- CreateIndex
CREATE INDEX "payout_requests_user_id_idx" ON "payout_requests"("user_id");

-- CreateIndex
CREATE INDEX "payout_requests_draw_id_idx" ON "payout_requests"("draw_id");

-- CreateIndex
CREATE INDEX "payout_requests_status_idx" ON "payout_requests"("status");

-- CreateIndex
CREATE INDEX "payout_requests_status_winner_response_deadline_at_idx" ON "payout_requests"("status", "winner_response_deadline_at");

-- CreateIndex
CREATE INDEX "payout_requests_status_kyc_deadline_at_idx" ON "payout_requests"("status", "kyc_deadline_at");

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_winner_id_fkey" FOREIGN KEY ("winner_id") REFERENCES "winners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_requests" ADD CONSTRAINT "payout_requests_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "daily_draws"("id") ON DELETE CASCADE ON UPDATE CASCADE;
