-- CreateEnum
CREATE TYPE "WinnerStatus" AS ENUM ('pending_review', 'notified', 'forfeited', 'confirmed');

-- CreateTable
CREATE TABLE "winners" (
    "id" UUID NOT NULL,
    "draw_id" UUID NOT NULL,
    "guess_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rank" INTEGER NOT NULL,
    "absolute_delta" INTEGER NOT NULL,
    "gross_share_amount" DECIMAL(18,2),
    "gross_share_currency" CHAR(3),
    "status" "WinnerStatus" NOT NULL DEFAULT 'pending_review',
    "notified_at" TIMESTAMPTZ(3),
    "response_deadline_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "winners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "winners_guess_id_key" ON "winners"("guess_id");

-- CreateIndex
CREATE INDEX "winners_draw_id_idx" ON "winners"("draw_id");

-- CreateIndex
CREATE INDEX "winners_user_id_idx" ON "winners"("user_id");

-- CreateIndex
CREATE INDEX "winners_status_idx" ON "winners"("status");

-- CreateIndex
CREATE INDEX "winners_draw_id_rank_idx" ON "winners"("draw_id", "rank");

-- CreateIndex
CREATE INDEX "guesses_draw_id_is_valid_absolute_delta_submitted_at_idx" ON "guesses"("draw_id", "is_valid", "absolute_delta", "submitted_at");

-- AddForeignKey
ALTER TABLE "winners" ADD CONSTRAINT "winners_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "daily_draws"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winners" ADD CONSTRAINT "winners_guess_id_fkey" FOREIGN KEY ("guess_id") REFERENCES "guesses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "winners" ADD CONSTRAINT "winners_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
