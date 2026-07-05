-- CreateEnum
CREATE TYPE "AttemptTokenSource" AS ENUM ('free', 'sponsor_ad');

-- CreateEnum
CREATE TYPE "AttemptTokenStatus" AS ENUM ('issued', 'consumed', 'revoked', 'expired');

-- CreateTable
CREATE TABLE "attempt_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "draw_id" UUID NOT NULL,
    "source" "AttemptTokenSource" NOT NULL,
    "status" "AttemptTokenStatus" NOT NULL DEFAULT 'issued',
    "issued_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumed_at" TIMESTAMPTZ(3),
    "ad_view_session_id" UUID,
    "guess_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "attempt_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guesses" (
    "id" UUID NOT NULL,
    "draw_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "attempt_token_id" UUID NOT NULL,
    "guess_number" INTEGER NOT NULL,
    "submitted_at" TIMESTAMPTZ(3) NOT NULL,
    "absolute_delta" INTEGER,
    "rank" INTEGER,
    "is_valid" BOOLEAN NOT NULL DEFAULT true,
    "invalid_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "guesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_keys" (
    "id" UUID NOT NULL,
    "key" VARCHAR(128) NOT NULL,
    "user_id" UUID NOT NULL,
    "scope" VARCHAR(64) NOT NULL,
    "resource_id" UUID,
    "response_status" INTEGER NOT NULL,
    "response_body" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "idempotency_keys_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "attempt_tokens_guess_id_key" ON "attempt_tokens"("guess_id");

-- CreateIndex
CREATE INDEX "attempt_tokens_user_id_draw_id_idx" ON "attempt_tokens"("user_id", "draw_id");

-- CreateIndex
CREATE INDEX "attempt_tokens_draw_id_status_idx" ON "attempt_tokens"("draw_id", "status");

-- CreateIndex
CREATE INDEX "attempt_tokens_source_idx" ON "attempt_tokens"("source");

-- CreateIndex
CREATE UNIQUE INDEX "attempt_tokens_user_id_draw_id_source_key" ON "attempt_tokens"("user_id", "draw_id", "source");

-- CreateIndex
CREATE UNIQUE INDEX "guesses_attempt_token_id_key" ON "guesses"("attempt_token_id");

-- CreateIndex
CREATE INDEX "guesses_user_id_draw_id_idx" ON "guesses"("user_id", "draw_id");

-- CreateIndex
CREATE INDEX "guesses_draw_id_submitted_at_idx" ON "guesses"("draw_id", "submitted_at");

-- CreateIndex
CREATE INDEX "guesses_draw_id_is_valid_idx" ON "guesses"("draw_id", "is_valid");

-- CreateIndex
CREATE INDEX "idempotency_keys_expires_at_idx" ON "idempotency_keys"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_keys_key_user_id_scope_key" ON "idempotency_keys"("key", "user_id", "scope");

-- AddForeignKey
ALTER TABLE "attempt_tokens" ADD CONSTRAINT "attempt_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_tokens" ADD CONSTRAINT "attempt_tokens_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "daily_draws"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guesses" ADD CONSTRAINT "guesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guesses" ADD CONSTRAINT "guesses_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "daily_draws"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guesses" ADD CONSTRAINT "guesses_attempt_token_id_fkey" FOREIGN KEY ("attempt_token_id") REFERENCES "attempt_tokens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_keys" ADD CONSTRAINT "idempotency_keys_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey (guess back-link on attempt_tokens)
ALTER TABLE "attempt_tokens" ADD CONSTRAINT "attempt_tokens_guess_id_fkey" FOREIGN KEY ("guess_id") REFERENCES "guesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
