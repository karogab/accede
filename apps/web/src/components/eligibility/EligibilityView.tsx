"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiClientError } from "@/lib/api/client";
import type { EligibilityResult, LegalDocument } from "@/lib/api/types";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { AuthRequiredNotice } from "@/components/challenge/DrawStatusCard";
import { LegalDocumentCard } from "@/components/legal/LegalDocumentCard";
import { BlockedState } from "@/components/ui/BlockedState";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Card, CardBody } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LoadingSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { getBlockedTitle } from "@/lib/utils/errors";

export function EligibilityView() {
  const { credentials } = useDevAuth();
  const [countryCode, setCountryCode] = useState("AM");
  const [residencyCountryCode, setResidencyCountryCode] = useState("AM");
  const [dateOfBirth, setDateOfBirth] = useState("1990-01-01");
  const [eligibility, setEligibility] = useState<EligibilityResult | null>(
    null,
  );
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [acceptedIds, setAcceptedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!credentials) return;
    setLoading(true);
    setError(null);
    try {
      const [eligibilityResult, docsResult] = await Promise.all([
        api.getEligibility(credentials),
        api.getLegalDocuments(credentials),
      ]);
      setEligibility(eligibilityResult.eligibility);
      setDocuments(docsResult.documents);
    } catch (loadError) {
      if (loadError instanceof ApiClientError) {
        setError(loadError.message);
      } else {
        setError("Unable to load eligibility.");
      }
    } finally {
      setLoading(false);
    }
  }, [credentials]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSaveProfile() {
    if (!credentials) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      await api.updateProfile(credentials, {
        countryCode,
        residencyCountryCode,
        dateOfBirth,
      });
      setNotice("Profile updated.");
      await loadData();
    } catch (saveError) {
      if (saveError instanceof ApiClientError) {
        setError(saveError.message);
      } else {
        setError("Unable to update profile.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAcceptSelected() {
    if (!credentials || acceptedIds.size === 0) return;
    setSaving(true);
    setError(null);
    try {
      await api.acceptLegalDocuments(credentials, Array.from(acceptedIds));
      setNotice("Legal documents accepted.");
      setAcceptedIds(new Set());
      await loadData();
    } catch (acceptError) {
      if (acceptError instanceof ApiClientError) {
        setError(acceptError.message);
      } else {
        setError("Unable to record legal acceptance.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (!credentials) {
    return <AuthRequiredNotice />;
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardBody className="space-y-4">
          <h2 className="font-display text-xl">Access check</h2>
          <p className="text-sm text-content-secondary">
            Set your country, residency, and date of birth. Accede uses this to
            determine eligibility — calmly and transparently.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            <Input
              label="Country code"
              value={countryCode}
              onChange={(event) =>
                setCountryCode(event.target.value.toUpperCase())
              }
              maxLength={2}
            />
            <Input
              label="Residency country"
              value={residencyCountryCode}
              onChange={(event) =>
                setResidencyCountryCode(event.target.value.toUpperCase())
              }
              maxLength={2}
            />
            <Input
              label="Date of birth"
              type="date"
              value={dateOfBirth}
              onChange={(event) => setDateOfBirth(event.target.value)}
            />
          </div>
          <Button loading={saving} onClick={handleSaveProfile}>
            Save profile
          </Button>
        </CardBody>
      </Card>

      {loading ? <LoadingSkeleton /> : null}
      {error ? <ErrorState message={error} onRetry={loadData} /> : null}
      {notice ? <InlineNotice variant="success">{notice}</InlineNotice> : null}

      {eligibility ? (
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-xl">Eligibility status</h2>
              <Badge variant={eligibility.allowed ? "success" : "warning"}>
                {eligibility.status}
              </Badge>
            </div>
            <p className="text-sm text-content-secondary">{eligibility.message}</p>
            {eligibility.jurisdiction ? (
              <p className="font-mono text-xs text-content-tertiary">
                {eligibility.jurisdiction.name} · min age{" "}
                {eligibility.jurisdiction.minAge}
              </p>
            ) : null}
            {!eligibility.allowed ? (
              <BlockedState
                title={getBlockedTitle(eligibility.code)}
                message={eligibility.message}
                code={eligibility.code}
              />
            ) : null}
          </CardBody>
        </Card>
      ) : null}

      {documents.length > 0 ? (
        <section className="space-y-4">
          <h2 className="font-display text-xl">Legal documents</h2>
          {process.env.NODE_ENV === "development" ? (
            <InlineNotice variant="warning">
              Development placeholders only — not approved for production launch.
            </InlineNotice>
          ) : null}
          {documents.map((document) => (
            <LegalDocumentCard
              key={document.id}
              document={document}
              checked={acceptedIds.has(document.id)}
              onToggle={(checked) => {
                setAcceptedIds((current) => {
                  const next = new Set(current);
                  if (checked) next.add(document.id);
                  else next.delete(document.id);
                  return next;
                });
              }}
            />
          ))}
          <Button
            variant="secondary"
            disabled={acceptedIds.size === 0}
            loading={saving}
            onClick={handleAcceptSelected}
          >
            Accept selected documents
          </Button>
        </section>
      ) : null}

      {eligibility?.missingLegalDocuments.length ? (
        <InlineNotice variant="info">
          {`Missing: ${eligibility.missingLegalDocuments.map((doc) => doc.title).join(", ")}`}
        </InlineNotice>
      ) : null}
    </div>
  );
}
