import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL || './data/nyiltnap.db',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@iskola.hu',
    password: process.env.ADMIN_PASSWORD || 'Admin1234',
    name: process.env.ADMIN_NAME || 'Iskolai Admin',
  },
};

if (isProd && config.jwtSecret === 'dev-secret-change-me') {
  throw new Error('Productionben kötelező a JWT_SECRET környezeti változó beállítása.');
}
