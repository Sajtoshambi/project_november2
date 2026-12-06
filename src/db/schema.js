import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  integer,
  text,
  index,
  unique,
  check,
} from 'drizzle-orm/sqlite-core';

/**
 * Felhasználók (látogatók és adminisztrátorok egy táblában, szerepkörrel).
 */
export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role', { enum: ['visitor', 'admin'] })
    .notNull()
    .default('visitor'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Meghirdetett nyílt órák.
 * Az (room, start_time, end_time) index gyorsítja a teremütközés-vizsgálatot.
 */
export const classes = sqliteTable(
  'classes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    subject: text('subject').notNull(),
    teacher: text('teacher').notNull(),
    room: text('room').notNull(),
    startTime: integer('start_time', { mode: 'timestamp_ms' }).notNull(),
    endTime: integer('end_time', { mode: 'timestamp_ms' }).notNull(),
    capacity: integer('capacity').notNull(),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    index('classes_room_time_idx').on(t.room, t.startTime, t.endTime),
    check('classes_time_check', sql`${t.endTime} > ${t.startTime}`),
    check('classes_capacity_check', sql`${t.capacity} > 0`),
  ],
);

/**
 * Jelentkezések: több-a-többhöz kapcsolat a felhasználók és az órák között.
 * Egy felhasználó egy órára csak egyszer jelentkezhet.
 * Óra vagy felhasználó törlésekor a jelentkezés is törlődik (CASCADE).
 */
export const registrations = sqliteTable(
  'registrations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    classId: integer('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    createdAt: integer('created_at', { mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (t) => [
    unique('registrations_user_class_unique').on(t.userId, t.classId),
    index('registrations_class_idx').on(t.classId),
  ],
);
