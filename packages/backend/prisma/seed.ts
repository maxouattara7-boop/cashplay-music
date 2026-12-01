import { seedDatabase } from '../src/database/seed';

seedDatabase()
  .then(() => {
    console.log('✅ Seed Prisma terminé.');
  })
  .catch((error) => {
    console.error('❌ Erreur seed Prisma :', error);
    process.exit(1);
  });
