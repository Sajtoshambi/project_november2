# Nyílt Nap Regisztrációs Rendszer - Backend

Express.js (Node.js) + Drizzle ORM (SQLite) REST API.

## Indítás

```bash
npm install
cp .env.example .env      # és írd át a JWT_SECRET-et
npm run db:push           # táblák létrehozása a Drizzle sémából
npm run seed              # admin felhasználó (opcionális: npm run seed -- --demo)
npm run dev               # http://localhost:3000
npm test                  # integrációs tesztek
```

## Végpontok

Minden válasz JSON, hiba esetén: `{ "error": "magyar üzenet", "code": "KOD" }` (a frontend a `error` mezőt mutathatja toastban).
Védett végpontokhoz: `Authorization: Bearer <token>`.

| Metódus | Útvonal | Jogosultság | Leírás |
|---|---|---|---|
| POST | `/api/auth/register` | publikus | `{email, password, name}` → `{token, user}` (mindig látogató) |
| POST | `/api/auth/login` | publikus | `{email, password}` → `{token, user}` |
| GET | `/api/auth/me` | bejelentkezett | aktuális felhasználó |
| GET | `/api/classes` | bejelentkezett | órák: `freeSeats`, `registeredCount`, `isRegistered` mezőkkel |
| POST | `/api/classes` | admin | `{subject, teacher, room, startTime, endTime, capacity}` - 409 `ROOM_CONFLICT` teremütközésnél |
| DELETE | `/api/classes/:id` | admin | óra törlése + jelentkezései (CASCADE) |
| GET | `/api/registrations/me` | látogató | saját menetrend |
| POST | `/api/registrations/:classId` | látogató | jelentkezés - 409 `CLASS_FULL` / `ALREADY_REGISTERED` / `SCHEDULE_CONFLICT` |
| DELETE | `/api/registrations/:classId` | látogató | jelentkezés visszamondása |

Időpontok ISO 8601 formátumban (pl. `2026-11-20T09:00:00+01:00`).

## Tervezési döntések

- **Teremütközés**: `meglévő.kezdet < új.vég ÉS meglévő.vég > új.kezdet`, kis/nagybetű-független teremnévvel, IMMEDIATE tranzakcióban.
- **Kapacitás**: számlálás + beszúrás ugyanabban a tranzakcióban, így nem lehet túljelentkezni.
- **CASCADE**: a `PRAGMA foreign_keys = ON` be van kapcsolva (SQLite-ban alapból ki van).
- Admin csak seed scripttel jön létre, a publikus regisztráció nem adhat admin jogot.
