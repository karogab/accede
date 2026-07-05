import type { NextRequest } from "next/server";
import { getOrCreateRequestId } from "@/server/api/request-id";
import { handleRouteError, jsonSuccess } from "@/server/api/response";
import { authenticateCron } from "@/server/auth/cron-auth";
import { expireWinnerResponses } from "@/server/modules/payouts/payouts.service";
import { withRedisLock } from "@/server/redis/lock";

export async function POST(request: NextRequest) {
  const requestId = getOrCreateRequestId(request);

  try {
    authenticateCron(request);

    const result = await withRedisLock(
      "cron:expire-winner-responses",
      async () => {
        return expireWinnerResponses({
          requestId,
          actorType: "system",
          actorId: null,
        });
      },
    );

    if (result === null) {
      return jsonSuccess(
        { skipped: true, reason: "lock_not_acquired" },
        requestId,
      );
    }

    return jsonSuccess(result, requestId);
  } catch (error) {
    return handleRouteError(error, requestId);
  }
}

// Vercel Cron triggers via GET (with auto Authorization: Bearer CRON_SECRET);
// POST remains for manual/external schedulers.
export const GET = POST;
