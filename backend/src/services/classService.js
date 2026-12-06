import { and, asc, eq, gt, lt, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { classes } from '../db/schema.js';
import { AppError } from '../utils/errors.js';

const fmt = (d) =>
  d.toLocaleString('hu-HU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Budapest' });

/** Órák listája szabad helyek számával és a megadott felhasználó jelentkezési állapotával. */
export function listClasses(userId) {
  const rows = db
    .select({
      id: classes.id,
      subject: classes.subject,
      teacher: classes.teacher,
      room: classes.room,
      startTime: classes.startTime,
      endTime: classes.endTime,
      capacity: classes.capacity,
      registeredCount: sql`(select count(*) from registrations r where r.class_id = ${classes.id})`.mapWith(Number),
      isRegistered: sql`exists(select 1 from registrations r where r.class_id = ${classes.id} and r.user_id = ${userId})`.mapWith(Boolean),
    })
    .from(classes)
    .orderBy(asc(classes.startTime), asc(classes.room))
    .all();

  return rows.map((r) => ({ ...r, freeSeats: Math.max(r.capacity - r.registeredCount, 0) }));
}

/**
 * Új óra létrehozása teremütközés-vizsgálattal.
 * Két időszak akkor ütközik, ha: meglévő.kezdet < új.vég ÉS meglévő.vég > új.kezdet
 * (a pontosan egymás után kezdődő órák NEM ütköznek).
 * A vizsgálat és a beszúrás egy IMMEDIATE tranzakcióban fut, így párhuzamos kérések sem csúszhatnak át.
 */
export function createClass({ subject, teacher, room, startTime, endTime, capacity }) {
  return db.transaction(
    (tx) => {
      const conflict = tx
        .select()
        .from(classes)
        .where(
          and(
            sql`lower(${classes.room}) = lower(${room})`,
            lt(classes.startTime, endTime),
            gt(classes.endTime, startTime),
          ),
        )
        .get();

      if (conflict) {
        throw new AppError(
          409,
          `Teremütközés: a(z) ${room} terem foglalt (${conflict.subject}, ${fmt(conflict.startTime)} - ${fmt(conflict.endTime)}).`,
          'ROOM_CONFLICT',
        );
      }

      return tx
        .insert(classes)
        .values({ subject, teacher, room, startTime, endTime, capacity })
        .returning()
        .get();
    },
    { behavior: 'immediate' },
  );
}

/** Óra törlése; a jelentkezések az ON DELETE CASCADE miatt automatikusan törlődnek. */
export function deleteClass(id) {
  const deleted = db.delete(classes).where(eq(classes.id, id)).returning().get();
  if (!deleted) throw new AppError(404, 'Az óra nem található.', 'CLASS_NOT_FOUND');
  return deleted;
}
