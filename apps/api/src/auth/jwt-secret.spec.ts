import { requireJwtSecret } from './jwt-secret';

describe('requireJwtSecret', () => {
  it('aceita um segredo com 32 caracteres ou mais', () => {
    const secret = 'opsflow-local-dev-jwt-secret-change-me';
    expect(requireJwtSecret(secret)).toBe(secret);
  });

  it('recusa ausência, valor curto e o valor de exemplo', () => {
    expect(() => requireJwtSecret(undefined)).toThrow('JWT_SECRET é obrigatório');
    expect(() => requireJwtSecret('curto-demais')).toThrow(
      'JWT_SECRET deve ter ao menos 32 caracteres',
    );
    expect(() => requireJwtSecret('troque-este-segredo-em-producao')).toThrow(
      'JWT_SECRET deve ter ao menos 32 caracteres',
    );
  });
});
