"use client";

import { useState } from "react";
import { useDevAuth } from "@/lib/auth/dev-auth-context";
import { buildDevAuthEmail } from "@/lib/auth/dev-auth";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function DevAuthBanner() {
  const { isDevMode, credentials, setCredentials, clearCredentials } =
    useDevAuth();
  const [subject, setSubject] = useState(credentials?.subject ?? "user-123");
  const [email, setEmail] = useState(
    credentials?.email ?? buildDevAuthEmail("user-123"),
  );
  const [expanded, setExpanded] = useState(!credentials);

  if (!isDevMode) {
    return null;
  }

  return (
    <div className="border-b border-semantic-warning/30 bg-semantic-warning/10">
      <div className="mx-auto max-w-content px-6 py-3 lg:px-10">
        <InlineNotice variant="warning" title="Demo / dev auth mode">
          Local development only. Production auth is not configured. Do not use
          for real-money launch.
        </InlineNotice>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {credentials ? (
            <p className="font-mono text-xs text-content-secondary">
              Signed in as {credentials.email} ({credentials.subject})
            </p>
          ) : (
            <p className="text-xs text-content-secondary">Not signed in</p>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Hide" : "Configure dev auth"}
          </Button>
          {credentials ? (
            <Button variant="ghost" size="sm" onClick={clearCredentials}>
              Sign out
            </Button>
          ) : null}
        </div>
        {expanded ? (
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <Input
              label="Subject"
              value={subject}
              onChange={(event) => {
                const nextSubject = event.target.value;
                setSubject(nextSubject);
                if (
                  email === buildDevAuthEmail(subject) ||
                  email === "user@example.com"
                ) {
                  setEmail(buildDevAuthEmail(nextSubject));
                }
              }}
            />
            <Input
              label="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              hint="Use a unique email per subject in local dev."
            />
            <div className="flex items-end">
              <Button
                onClick={() => setCredentials({ subject, email })}
                className="w-full md:w-auto"
              >
                Apply dev auth
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
