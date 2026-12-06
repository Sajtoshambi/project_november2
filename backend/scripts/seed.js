import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../src/db/index.js';
import { users, classes } from '../src/db/schema.js';
import { config } from '../src/config.js';

const email = config.admin.email.toLowerCase();
const existing = db.select().from(users).where(eq(users.email, email)).get();

if (existing) {
  console.log(`Az admin már létezik: ${email}`);
} else {
  db.insert(users)
    .values({
      email,
      name: config.admin.name,
      passwordHash: bcrypt.hashSync(config.admin.password, 10),
      role: 'admin',
    })
    .run();
  console.log(`Admin létrehozva: ${email}`);
}

// node scripts/seed.js --demo  -> néhány példa óra
if (process.argv.includes('--demo') && db.select().from(classes).all().length === 0) {
  const at = (h, m = 0) => new Date(2026, 10, 20, h, m); // 2026. nov. 20.
  db.insert(classes)
    .values([
      { subject: 'Matematika', teacher: 'Kiss Péter', room: 'A1', startTime: at(9), endTime: at(9, 45), capacity: 20 },
      { subject: 'Informatika', teacher: 'Nagy Anna', room: 'Gyakorló Terem', startTime: at(9), endTime: at(9, 45), capacity: 15 },
      { subject: 'Fizika', teacher: 'Tóth Gábor', room: 'C1', startTime: at(10), endTime: at(10, 45), capacity: 25 },
    ])
    .run();
  console.log('Demo órák létrehozva.');
}
