const PLACEHOLDER_JWT_SECRETS = new Set([
  'troque-este-segredo-em-producao',
  'opsflow-local-dev-jwt-secret-change-me',
]);

export const JWT_SECRET_MIN_LENGTH = 32;

export function requireJwtSecret(
  secret: string | undefined,
  nodeEnv: string | undefined = process.env['NODE_ENV'],
): string {
  if (!secret) {
    throw new Error('JWT_SECRET é obrigatório');
  }

  if (secret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error('JWT_SECRET deve ter ao menos 32 caracteres');
  }

  if (nodeEnv === 'production' && PLACEHOLDER_JWT_SECRETS.has(secret)) {
    throw new Error(
      'JWT_SECRET de exemplo não pode ser usado em produção',
    );
  }

  return secret;
}
