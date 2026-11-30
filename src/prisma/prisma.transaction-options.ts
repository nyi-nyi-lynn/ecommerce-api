/**
 * Neon connections can briefly queue interactive transactions under normal
 * concurrent API load. Keep the acquisition wait bounded, but allow a short
 * queue to clear before Prisma reports P2028.
 */
export const INTERACTIVE_TRANSACTION_OPTIONS = {
  maxWait: 10_000,
} as const;
