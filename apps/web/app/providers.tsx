"use client";

import { DevAuthProvider } from "@/lib/auth/dev-auth-context";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return <DevAuthProvider>{children}</DevAuthProvider>;
}
