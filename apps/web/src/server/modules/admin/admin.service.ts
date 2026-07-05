import { prisma } from "../../db/prisma";

export async function findAdminByEmail(email: string) {
  return prisma.adminUser.findUnique({
    where: { email: email.toLowerCase() },
  });
}

export async function listActiveAdmins() {
  return prisma.adminUser.findMany({
    where: { status: "active" },
    orderBy: { createdAt: "asc" },
  });
}
