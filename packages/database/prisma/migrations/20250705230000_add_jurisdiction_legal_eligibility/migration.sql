-- CreateEnum
CREATE TYPE "JurisdictionStatus" AS ENUM ('supported', 'blocked', 'under_review');

-- CreateEnum
CREATE TYPE "LegalDocumentStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateTable
CREATE TABLE "jurisdictions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "country_code" CHAR(2) NOT NULL,
    "region_code" VARCHAR(32),
    "name" VARCHAR(255) NOT NULL,
    "status" "JurisdictionStatus" NOT NULL DEFAULT 'under_review',
    "participation_allowed" BOOLEAN NOT NULL DEFAULT false,
    "sponsor_ad_allowed" BOOLEAN NOT NULL DEFAULT false,
    "min_age" INTEGER NOT NULL DEFAULT 18,
    "cash_prize_allowed" BOOLEAN NOT NULL DEFAULT false,
    "chance_promotion_allowed" BOOLEAN NOT NULL DEFAULT false,
    "license_required" BOOLEAN NOT NULL DEFAULT false,
    "license_obtained" BOOLEAN NOT NULL DEFAULT false,
    "local_rep_required" BOOLEAN NOT NULL DEFAULT false,
    "local_rep_available" BOOLEAN NOT NULL DEFAULT false,
    "tax_supported" BOOLEAN NOT NULL DEFAULT false,
    "payout_supported" BOOLEAN NOT NULL DEFAULT false,
    "residents_only" BOOLEAN NOT NULL DEFAULT false,
    "required_locale" VARCHAR(16),
    "legal_docs_required" BOOLEAN NOT NULL DEFAULT true,
    "legal_docs_available" BOOLEAN NOT NULL DEFAULT false,
    "blocked_reason_public" TEXT,
    "notes" TEXT,
    "effective_from" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "jurisdictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_documents" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(64) NOT NULL,
    "jurisdiction_id" UUID,
    "locale" VARCHAR(16) NOT NULL,
    "version" VARCHAR(32) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "content_markdown" TEXT NOT NULL,
    "status" "LegalDocumentStatus" NOT NULL DEFAULT 'draft',
    "published_at" TIMESTAMPTZ(3),
    "requires_reaccept" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "legal_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_acceptances" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "legal_document_id" UUID NOT NULL,
    "accepted_at" TIMESTAMPTZ(3) NOT NULL,
    "ip_hash" VARCHAR(64),
    "user_agent_hash" VARCHAR(64),
    "jurisdiction_code_snapshot" VARCHAR(16) NOT NULL,
    "document_slug_snapshot" VARCHAR(64) NOT NULL,
    "document_version_snapshot" VARCHAR(32) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_acceptances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "jurisdictions_code_key" ON "jurisdictions"("code");

-- CreateIndex
CREATE INDEX "jurisdictions_country_code_idx" ON "jurisdictions"("country_code");

-- CreateIndex
CREATE INDEX "jurisdictions_status_idx" ON "jurisdictions"("status");

-- CreateIndex
CREATE INDEX "jurisdictions_participation_allowed_idx" ON "jurisdictions"("participation_allowed");

-- CreateIndex
CREATE UNIQUE INDEX "legal_documents_slug_jurisdiction_id_locale_version_key" ON "legal_documents"("slug", "jurisdiction_id", "locale", "version");

-- CreateIndex
CREATE INDEX "legal_documents_slug_status_idx" ON "legal_documents"("slug", "status");

-- CreateIndex
CREATE INDEX "legal_documents_jurisdiction_id_status_idx" ON "legal_documents"("jurisdiction_id", "status");

-- CreateIndex
CREATE INDEX "legal_acceptances_user_id_idx" ON "legal_acceptances"("user_id");

-- CreateIndex
CREATE INDEX "legal_acceptances_legal_document_id_idx" ON "legal_acceptances"("legal_document_id");

-- CreateIndex
CREATE INDEX "legal_acceptances_user_id_legal_document_id_idx" ON "legal_acceptances"("user_id", "legal_document_id");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "jurisdictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_documents" ADD CONSTRAINT "legal_documents_jurisdiction_id_fkey" FOREIGN KEY ("jurisdiction_id") REFERENCES "jurisdictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_legal_document_id_fkey" FOREIGN KEY ("legal_document_id") REFERENCES "legal_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
