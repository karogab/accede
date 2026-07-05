import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEV_LEGAL_MARKDOWN =
  "Development placeholder only. Not legally approved. Replace before production.";

async function main() {
  await prisma.adminUser.upsert({
    where: { email: "admin@accede.local" },
    create: {
      email: "admin@accede.local",
      role: "superadmin",
      status: "active",
    },
    update: {},
  });

  const armenia = await prisma.jurisdiction.upsert({
    where: { code: "AM" },
    create: {
      code: "AM",
      countryCode: "AM",
      regionCode: null,
      name: "Armenia (Development Seed)",
      status: "supported",
      participationAllowed: true,
      sponsorAdAllowed: true,
      minAge: 18,
      cashPrizeAllowed: true,
      chancePromotionAllowed: true,
      licenseRequired: false,
      licenseObtained: false,
      localRepRequired: false,
      localRepAvailable: false,
      taxSupported: true,
      payoutSupported: true,
      residentsOnly: false,
      requiredLocale: "en",
      legalDocsRequired: true,
      legalDocsAvailable: true,
      blockedReasonPublic: null,
      notes: "Development seed jurisdiction — not legal approval",
    },
    update: {
      status: "supported",
      participationAllowed: true,
      sponsorAdAllowed: true,
      legalDocsAvailable: true,
      payoutSupported: true,
    },
  });

  await prisma.jurisdiction.upsert({
    where: { code: "XX" },
    create: {
      code: "XX",
      countryCode: "XX",
      regionCode: null,
      name: "Example Blocked Region (Development Seed)",
      status: "under_review",
      participationAllowed: false,
      sponsorAdAllowed: false,
      minAge: 18,
      cashPrizeAllowed: false,
      chancePromotionAllowed: false,
      licenseRequired: false,
      licenseObtained: false,
      localRepRequired: false,
      localRepAvailable: false,
      taxSupported: false,
      payoutSupported: false,
      residentsOnly: false,
      legalDocsRequired: true,
      legalDocsAvailable: false,
      blockedReasonPublic: "Participation is not available in this region",
      notes: "Development example blocked jurisdiction",
    },
    update: {},
  });

  const slugs = ["terms", "privacy", "official_rules", "payout_policy"] as const;
  for (const slug of slugs) {
    await prisma.legalDocument.upsert({
      where: {
        slug_jurisdictionId_locale_version: {
          slug,
          jurisdictionId: armenia.id,
          locale: "en",
          version: "dev-1.0.0",
        },
      },
      create: {
        slug,
        jurisdictionId: armenia.id,
        locale: "en",
        version: "dev-1.0.0",
        title: `Development ${slug.replace("_", " ")}`,
        contentMarkdown: DEV_LEGAL_MARKDOWN,
        status: "published",
        publishedAt: new Date(),
        requiresReaccept: false,
      },
      update: {
        status: "published",
        publishedAt: new Date(),
      },
    });
  }

  console.log("Seeded admin user: admin@accede.local");
  console.log("Seeded jurisdictions: AM (supported), XX (under_review)");
  console.log("Seeded published legal documents for AM (development placeholders)");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
