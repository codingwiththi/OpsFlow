process.env['JWT_SECRET'] ??= 'opsflow-e2e-jwt-secret-32chars-min';
process.env['DATABASE_URL'] ??=
  'postgresql://opsflow:opsflow@localhost:5432/opsflow?schema=public';
