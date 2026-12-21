const EXAMPLE_JWT_SECRETS = new Set(['troque-este-segredo-em-producao']);

export const JWT_SECRET_MIN_LENGTH = 32;

export function requireJwtSecret(secret: string | undefined): string {
  if (!secret) {
    throw new Error('JWT_SECRET é obrigatório');
  }

  if (EXAMPLE_JWT_SECRETS.has(secret) || secret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error(
      'JWT_SECRET deve ter ao menos 32 caracteres e não pode ser o valor de exemplo',
    );
  }

  return secret;
}
