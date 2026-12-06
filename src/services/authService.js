import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });

function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

export function registerVisitor({ email, password, name }) {
  const normalized = email.trim().toLowerCase();
  const existing = db.select({ id: users.id }).from(users).where(eq(users.email, normalized)).get();
  if (existing) {
    throw new AppError(409, 'Ezzel az e-mail címmel már létezik fiók.', 'EMAIL_TAKEN');
  }
  const passwordHash = bcrypt.hashSync(password, 10);
  // A publikus regisztráció MINDIG látogatót hoz létre, admint nem.
  const user = db
    .insert(users)
    .values({ email: normalized, passwordHash, name: name.trim(), role: 'visitor' })
    .returning()
    .get();
  return { token: signToken(user), user: publicUser(user) };
}

export function login({ email, password }) {
  const user = db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .get();
  // Ugyanaz az üzenet rossz e-mail és rossz jelszó esetén (nem szivárogtatunk infót).
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    throw new AppError(401, 'Hibás e-mail cím vagy jelszó.', 'INVALID_CREDENTIALS');
  }
  return { token: signToken(user), user: publicUser(user) };
}

export { publicUser };
