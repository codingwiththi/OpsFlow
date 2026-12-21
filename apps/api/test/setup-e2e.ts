process.env['JWT_SECRET'] ??= 'opsflow-e2e-jwt-secret';
process.env['DATABASE_URL'] ??=
  'postgresql://opsflow:opsflow@localhost:5432/opsflow?schema=public';
