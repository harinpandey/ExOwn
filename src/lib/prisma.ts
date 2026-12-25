import { PrismaClient } from '@prisma/client'

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: [
      { level: 'error', emit: 'stdout' },
      { level: 'warn', emit: 'stdout' },
    ],
    errorFormat: 'pretty',
  })
}

declare const globalThis: {
  prismaGlobal: ReturnType<typeof prismaClientSingleton>;
} & typeof global;

// Cache across all environments — critical for serverless (Vercel) to prevent
// new PrismaClient on every invocation which exhausts Neon's connection pool.
const prisma = globalThis.prismaGlobal ?? prismaClientSingleton()
globalThis.prismaGlobal = prisma

// Helper for connection retries
export async function withRetry<T>(fn: () => Promise<T>, retries = 3, delay = 500): Promise<T> {
  let lastError: any;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      // P1001: cannot reach database; P2024: connection acquisition timed out.
      // Never automatically repeat an arbitrary "timeout"/"connection" error:
      // a write may already have committed when a connection drops.
      if ((error?.code === "P1001" || error?.code === "P2024") && i + 1 < retries) {
        const wait = delay + Math.floor(Math.random() * Math.min(delay, 250));
        console.warn(`[prisma] Connection acquisition failed (${error.code}); retrying in ${wait}ms.`);
        await new Promise(resolve => setTimeout(resolve, wait));
        delay *= 2;
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export default prisma
