import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

  console.log("Seeded admin user: admin@accede.local");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
