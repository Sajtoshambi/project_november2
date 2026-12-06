import { and, asc, count, eq, gt, lt } from 'drizzle-orm';
import { db } from '../db/index.js';
import { classes, registrations } from '../db/schema.js';
import { AppError } from '../utils/errors.js';

/**
 * Jelentkezés órára. Ellenőrzések (egy IMMEDIATE tranzakcióban, hogy a
 * kapacitás párhuzamos kéréseknél se léphető túl):
 *  1. létezik-e az óra
 *  2. nem ért-e már véget
 *  3. nincs-e már jelentkezve
 *  4. van-e szabad hely
 *  5. nem ütközik-e a felhasználó másik, már lefoglalt óráival
 */
export function register(userId, classId) {
  return db.transaction(
    (tx) => {
      const cls = tx.select().from(classes).where(eq(classes.id, classId)).get();
      if (!cls) throw new AppError(404, 'Az óra nem található.', 'CLASS_NOT_FOUND');

      if (cls.endTime <= new Date()) {
        throw new AppError(400, 'Erre az órára már nem lehet jelentkezni, mert véget ért.', 'CLASS_ENDED');
      }

      const already = tx
        .select({ id: registrations.id })
        .from(registrations)
        .where(and(eq(registrations.userId, userId), eq(registrations.classId, classId)))
        .get();
      if (already) {
        throw new AppError(409, 'Erre az órára már jelentkeztél.', 'ALREADY_REGISTERED');
      }

      const { n } = tx
        .select({ n: count() })
        .from(registrations)
        .where(eq(registrations.classId, classId))
        .get();
      if (n >= cls.capacity) {
        throw new AppError(409, 'Sajnos az óra betelt, nincs több szabad hely.', 'CLASS_FULL');
      }

      const overlap = tx
        .select({ subject: classes.subject })
        .from(registrations)
        .innerJoin(classes, eq(registrations.classId, classes.id))
        .where(
          and(
            eq(registrations.userId, userId),
            lt(classes.startTime, cls.endTime),
            gt(classes.endTime, cls.startTime),
          ),
        )
        .get();
      if (overlap) {
        throw new AppError(
          409,
          `Ez az óra ütközik egy másik jelentkezéseddel (${overlap.subject}).`,
          'SCHEDULE_CONFLICT',
        );
      }

      return tx.insert(registrations).values({ userId, classId }).returning().get();
    },
    { behavior: 'immediate' },
  );
}

/** Jelentkezés visszamondása - a hely felszabadul. */
export function cancel(userId, classId) {
  const deleted = db
    .delete(registrations)
    .where(and(eq(registrations.userId, userId), eq(registrations.classId, classId)))
    .returning()
    .get();
  if (!deleted) {
    throw new AppError(404, 'Nincs ilyen jelentkezésed.', 'REGISTRATION_NOT_FOUND');
  }
}

/** A felhasználó saját menetrendje időrendben. */
export function mySchedule(userId) {
  return db
    .select({
      registrationId: registrations.id,
      classId: classes.id,
      subject: classes.subject,
      teacher: classes.teacher,
      room: classes.room,
      startTime: classes.startTime,
      endTime: classes.endTime,
      registeredAt: registrations.createdAt,
    })
    .from(registrations)
    .innerJoin(classes, eq(registrations.classId, classes.id))
    .where(eq(registrations.userId, userId))
    .orderBy(asc(classes.startTime))
    .all();
}
