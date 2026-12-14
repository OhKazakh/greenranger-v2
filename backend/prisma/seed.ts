import 'dotenv/config';
import { PrismaClient, Prisma } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import locations from './locations.json';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// locations.json is an export of the verified production dataset
// (researched real recycling points in Astana). Edit the JSON, not this file.

async function main() {
  console.log('Seeding database...');

  // Re-seeding replaces every point, so refuse if that would drop users' submissions.
  const submitted = await prisma.location.count({
    where: { submittedById: { not: null } },
  });
  if (submitted > 0) {
    throw new Error(
      `Not seeding: ${submitted} user-submitted points would be deleted`,
    );
  }

  // One transaction: a bad row leaves the old data in place.
  await prisma.$transaction([
    prisma.location.deleteMany(),
    // locations.json always carries a photos array (exported from prod)
    ...(locations as Prisma.LocationCreateInput[]).map((data) =>
      prisma.location.create({ data }),
    ),
  ]);

  console.log(`Seeded ${locations.length} locations`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
