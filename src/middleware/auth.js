import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

/** Bearer JWT ellenőrzése; a felhasználót mindig az adatbázisból töltjük be. */
export function authenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Bejelentkezés szükséges.', 'UNAUTHENTICATED');
  }
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new AppError(401, 'Érvénytelen vagy lejárt munkamenet.', 'INVALID_TOKEN');
  }
  const user = db
    .select({ id: users.id, email: users.email, name: users.name, role: users.role })
    .from(users)
    .where(eq(users.id, Number(payload.sub)))
    .get();
  if (!user) throw new AppError(401, 'A felhasználó már nem létezik.', 'INVALID_TOKEN');
  req.user = user;
  next();
}

/** Szerepkör-ellenőrzés (authenticate után használd). */
export const requireRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError(403, 'Ehhez a művelethez nincs jogosultságod.', 'FORBIDDEN');
  }
  next();
};
