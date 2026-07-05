-- CreateEnum
CREATE TYPE "SponsorCampaignMediaType" AS ENUM ('video', 'image');

-- CreateEnum
CREATE TYPE "SponsorCampaignCompletionRule" AS ENUM ('full_duration', 'min_watch_time', 'skip_after_threshold');

-- CreateEnum
CREATE TYPE "SponsorCampaignStatus" AS ENUM ('draft', 'pending_payment', 'scheduled', 'live', 'paused', 'ended', 'cancelled');

-- CreateEnum
CREATE TYPE "AdViewSessionStatus" AS ENUM ('started', 'completed', 'invalid', 'expired');

-- CreateTable
CREATE TABLE "sponsor_campaigns" (
    "id" UUID NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "sponsor_name" VARCHAR(255) NOT NULL,
    "media_type" "SponsorCampaignMediaType" NOT NULL,
    "media_storage_key" TEXT,
    "media_url" TEXT,
    "target_url" TEXT NOT NULL,
    "start_at" TIMESTAMPTZ(3) NOT NULL,
    "end_at" TIMESTAMPTZ(3) NOT NULL,
    "duration_seconds" INTEGER NOT NULL,
    "skippable" BOOLEAN NOT NULL DEFAULT false,
    "skippable_after_seconds" INTEGER,
    "completion_rule" "SponsorCampaignCompletionRule" NOT NULL,
    "status" "SponsorCampaignStatus" NOT NULL DEFAULT 'draft',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "prepayment_amount" DECIMAL(18,2),
    "prepayment_currency" CHAR(3),
    "prepayment_received_at" TIMESTAMPTZ(3),
    "prepayment_reference" VARCHAR(255),
    "utm_campaign" VARCHAR(128),
    "created_by_admin_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sponsor_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_view_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "draw_id" UUID NOT NULL,
    "status" "AdViewSessionStatus" NOT NULL DEFAULT 'started',
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(3),
    "watch_duration_ms" INTEGER,
    "skip_used" BOOLEAN NOT NULL DEFAULT false,
    "client_ip_hash" VARCHAR(64),
    "device_fingerprint_hash" VARCHAR(64),
    "invalid_reason" TEXT,
    "attempt_token_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ad_view_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL,
    "event_name" VARCHAR(128) NOT NULL,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "user_id" UUID,
    "campaign_id" UUID,
    "draw_id" UUID,
    "session_id" UUID,
    "properties" JSONB,
    "ip_hash" VARCHAR(64),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ad_view_sessions_attempt_token_id_key" ON "ad_view_sessions"("attempt_token_id");

-- CreateIndex
CREATE INDEX "ad_view_sessions_user_id_draw_id_idx" ON "ad_view_sessions"("user_id", "draw_id");

-- CreateIndex
CREATE INDEX "ad_view_sessions_campaign_id_status_idx" ON "ad_view_sessions"("campaign_id", "status");

-- CreateIndex
CREATE INDEX "ad_view_sessions_draw_id_status_idx" ON "ad_view_sessions"("draw_id", "status");

-- CreateIndex
CREATE INDEX "ad_view_sessions_status_started_at_idx" ON "ad_view_sessions"("status", "started_at");

-- CreateIndex
CREATE INDEX "sponsor_campaigns_status_start_at_end_at_idx" ON "sponsor_campaigns"("status", "start_at", "end_at");

-- CreateIndex
CREATE INDEX "sponsor_campaigns_priority_idx" ON "sponsor_campaigns"("priority");

-- CreateIndex
CREATE INDEX "analytics_events_event_name_occurred_at_idx" ON "analytics_events"("event_name", "occurred_at");

-- CreateIndex
CREATE INDEX "analytics_events_user_id_occurred_at_idx" ON "analytics_events"("user_id", "occurred_at");

-- CreateIndex
CREATE INDEX "analytics_events_campaign_id_occurred_at_idx" ON "analytics_events"("campaign_id", "occurred_at");

-- CreateIndex
CREATE INDEX "analytics_events_session_id_idx" ON "analytics_events"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "attempt_tokens_ad_view_session_id_key" ON "attempt_tokens"("ad_view_session_id");

-- AddForeignKey
ALTER TABLE "ad_view_sessions" ADD CONSTRAINT "ad_view_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_view_sessions" ADD CONSTRAINT "ad_view_sessions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "sponsor_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_view_sessions" ADD CONSTRAINT "ad_view_sessions_draw_id_fkey" FOREIGN KEY ("draw_id") REFERENCES "daily_draws"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ad_view_sessions" ADD CONSTRAINT "ad_view_sessions_attempt_token_id_fkey" FOREIGN KEY ("attempt_token_id") REFERENCES "attempt_tokens"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_tokens" ADD CONSTRAINT "attempt_tokens_ad_view_session_id_fkey" FOREIGN KEY ("ad_view_session_id") REFERENCES "ad_view_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "sponsor_campaigns"("id") ON DELETE SET NULL ON UPDATE CASCADE;
