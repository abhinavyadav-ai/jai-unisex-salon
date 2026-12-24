import { PrismaClient } from "@prisma/client";

const globalForDb = globalThis as unknown as {
  prismaWrite: PrismaClient | undefined;
  prismaRead: PrismaClient | undefined;
};

const writeUrl = process.env.DATABASE_URL || "file:./dev.db";
const readUrl = process.env.DATABASE_READ_URL || writeUrl;

export const prismaWrite =
  globalForDb.prismaWrite ??
  new PrismaClient({
    datasources: { db: { url: writeUrl } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

export const prismaRead =
  globalForDb.prismaRead ??
  (readUrl === writeUrl
    ? prismaWrite
    : new PrismaClient({
        datasources: { db: { url: readUrl } },
        log:
          process.env.NODE_ENV === "development"
            ? ["error", "warn"]
            : ["error"],
      }));

if (process.env.NODE_ENV !== "production") {
  globalForDb.prismaWrite = prismaWrite;
  globalForDb.prismaRead = prismaRead;
}
