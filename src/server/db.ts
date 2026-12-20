import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const SCHEMA_GENERATION = "v3-otp-passkeys-google";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchemaGeneration?: string;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

export function getDb(): PrismaClient {
  // Si el esquema Prisma se regeneró durante `next dev`, renovamos el singleton obsoleto.
  if (
    !globalForPrisma.prisma ||
    globalForPrisma.prismaSchemaGeneration !== SCHEMA_GENERATION
  ) {
    if (globalForPrisma.prisma) {
      void globalForPrisma.prisma.$disconnect().catch(() => {});
    }
    globalForPrisma.prisma = createPrismaClient();
    globalForPrisma.prismaSchemaGeneration = SCHEMA_GENERATION;
  }
  return globalForPrisma.prisma;
}
