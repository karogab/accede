import { prisma } from "@accede/database";

export { prisma, checkDatabaseConnection } from "@accede/database";

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
