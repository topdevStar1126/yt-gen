import { PrismaClient } from '@prisma/client';

export const dbConfig = {
  url: process.env.DATABASE_URL!,
};

let prisma: PrismaClient;

export function getPrisma(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}
