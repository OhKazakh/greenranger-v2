// Prisma's code for a unique index violation.
export const isDuplicate = (err: unknown) =>
  (err as { code?: string } | null)?.code === 'P2002';
