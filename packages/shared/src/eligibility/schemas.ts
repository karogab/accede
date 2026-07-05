import { z } from "zod";

const countryCodeSchema = z
  .string()
  .length(2)
  .regex(/^[A-Z]{2}$/, "countryCode must be ISO 3166-1 alpha-2 uppercase");

const regionCodeSchema = z
  .string()
  .min(1)
  .max(32)
  .nullable()
  .optional();

const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "dateOfBirth must be YYYY-MM-DD");

export const eligibilityCheckSchema = z.object({
  countryCode: countryCodeSchema,
  regionCode: regionCodeSchema,
  dateOfBirth: dateOfBirthSchema,
  residencyCountryCode: countryCodeSchema.optional(),
});

export type EligibilityCheckInput = z.infer<typeof eligibilityCheckSchema>;

export const updateProfileSchema = z.object({
  countryCode: countryCodeSchema.optional(),
  regionCode: regionCodeSchema,
  dateOfBirth: dateOfBirthSchema.optional(),
  residencyCountryCode: countryCodeSchema.optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const legalAcceptanceSchema = z.object({
  documentIds: z.array(z.string().uuid()).min(1),
});

export type LegalAcceptanceInput = z.infer<typeof legalAcceptanceSchema>;

export const legalDocumentsQuerySchema = z.object({
  countryCode: countryCodeSchema.optional(),
  regionCode: regionCodeSchema,
  locale: z.string().min(2).max(16).optional(),
});

export type LegalDocumentsQuery = z.infer<typeof legalDocumentsQuerySchema>;

export const createJurisdictionSchema = z.object({
  code: z.string().min(2).max(16),
  countryCode: countryCodeSchema,
  regionCode: regionCodeSchema,
  name: z.string().min(1).max(255),
  status: z.enum(["supported", "blocked", "under_review"]).optional(),
  participationAllowed: z.boolean().optional(),
  sponsorAdAllowed: z.boolean().optional(),
  minAge: z.number().int().min(18).max(99).optional(),
  cashPrizeAllowed: z.boolean().optional(),
  chancePromotionAllowed: z.boolean().optional(),
  licenseRequired: z.boolean().optional(),
  licenseObtained: z.boolean().optional(),
  localRepRequired: z.boolean().optional(),
  localRepAvailable: z.boolean().optional(),
  taxSupported: z.boolean().optional(),
  payoutSupported: z.boolean().optional(),
  residentsOnly: z.boolean().optional(),
  requiredLocale: z.string().min(2).max(16).nullable().optional(),
  legalDocsRequired: z.boolean().optional(),
  legalDocsAvailable: z.boolean().optional(),
  blockedReasonPublic: z.string().max(2000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  effectiveFrom: z.string().datetime().nullable().optional(),
});

export type CreateJurisdictionInput = z.infer<typeof createJurisdictionSchema>;

export const updateJurisdictionSchema = createJurisdictionSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export type UpdateJurisdictionInput = z.infer<typeof updateJurisdictionSchema>;

export const createLegalDocumentSchema = z.object({
  slug: z.enum([
    "terms",
    "privacy",
    "official_rules",
    "payout_policy",
    "regional_addendum",
  ]),
  jurisdictionId: z.string().uuid().nullable().optional(),
  locale: z.string().min(2).max(16),
  version: z.string().min(1).max(32),
  title: z.string().min(1).max(255),
  contentMarkdown: z.string().min(1),
  status: z.enum(["draft", "published", "archived"]).optional(),
  requiresReaccept: z.boolean().optional(),
});

export type CreateLegalDocumentInput = z.infer<typeof createLegalDocumentSchema>;

export const updateLegalDocumentSchema = z
  .object({
    title: z.string().min(1).max(255).optional(),
    contentMarkdown: z.string().min(1).optional(),
    status: z.enum(["draft", "published", "archived"]).optional(),
    requiresReaccept: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field is required",
  });

export type UpdateLegalDocumentInput = z.infer<typeof updateLegalDocumentSchema>;
