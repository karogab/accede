import { Decimal } from "@prisma/client/runtime/library";

export interface NetPayoutInput {
  grossAmount: string | number | Decimal | null;
  taxWithholding?: string | number | Decimal | null;
  fees?: string | number | Decimal | null;
  conversionCost?: string | number | Decimal | null;
  otherDeductions?: string | number | Decimal | null;
  minimumThreshold?: string | number | Decimal | null;
}

export interface NetPayoutResult {
  net: Decimal;
  isPayable: boolean;
  belowThreshold: boolean;
  zeroOrNegative: boolean;
}

function toDecimal(value: string | number | Decimal | null | undefined): Decimal {
  if (value === null || value === undefined) {
    return new Decimal(0);
  }
  return new Decimal(value);
}

/**
 * Pure net-payout calculation.
 *
 * net = gross - tax - fees - conversion - other
 *
 * The payout is NOT payable when net <= 0 or net < minimumThreshold. In both
 * cases the caller must set status to zero_net and MUST NOT cascade the prize
 * to the next ranked participant.
 */
export function computeNetPayout(input: NetPayoutInput): NetPayoutResult {
  const gross = toDecimal(input.grossAmount);
  const net = gross
    .minus(toDecimal(input.taxWithholding))
    .minus(toDecimal(input.fees))
    .minus(toDecimal(input.conversionCost))
    .minus(toDecimal(input.otherDeductions));

  const zeroOrNegative = net.lessThanOrEqualTo(0);
  const threshold =
    input.minimumThreshold === null || input.minimumThreshold === undefined
      ? null
      : toDecimal(input.minimumThreshold);
  const belowThreshold = threshold ? net.lessThan(threshold) : false;

  return {
    net,
    isPayable: !zeroOrNegative && !belowThreshold,
    belowThreshold,
    zeroOrNegative,
  };
}
