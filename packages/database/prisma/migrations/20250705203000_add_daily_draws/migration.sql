-- CreateEnum
CREATE TYPE "DrawStatus" AS ENUM ('scheduled', 'committed', 'active', 'closed', 'revealed');

-- CreateTable
CREATE TABLE "daily_draws" (
    "id" UUID NOT NULL,
    "date_utc" DATE NOT NULL,
    "min_number" INTEGER NOT NULL,
    "max_number" INTEGER NOT NULL,
    "status" "DrawStatus" NOT NULL DEFAULT 'scheduled',
    "commit_hash" VARCHAR(64),
    "secret_number" INTEGER,
    "salt" TEXT,
    "gross_prize_amount" DECIMAL(18,2),
    "gross_prize_currency" CHAR(3),
    "commit_published_at" TIMESTAMPTZ(3),
    "reveal_published_at" TIMESTAMPTZ(3),
    "winner_computed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "daily_draws_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "daily_draws_date_utc_key" ON "daily_draws"("date_utc");

-- CreateIndex
CREATE INDEX "daily_draws_status_idx" ON "daily_draws"("status");

-- CreateIndex
CREATE INDEX "daily_draws_date_utc_status_idx" ON "daily_draws"("date_utc", "status");
