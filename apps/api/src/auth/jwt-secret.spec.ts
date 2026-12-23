import { requireJwtSecret } from './jwt-secret';

const LOCAL_PLACEHOLDER = 'opsflow-local-dev-jwt-secret-change-me';
const REAL_SECRET = 'opsflow-producao-jwt-secret-unico-2026';

describe('requireJwtSecret', () => {
  it('aceita o placeholder local fora de produção', () => {
    expect(requireJwtSecret(LOCAL_PLACEHOLDER, 'development')).toBe(
      LOCAL_PLACEHOLDER,
    );
    expect(requireJwtSecret(LOCAL_PLACEHOLDER, 'test')).toBe(LOCAL_PLACEHOLDER);
    expect(requireJwtSecret(LOCAL_PLACEHOLDER, undefined)).toBe(
      LOCAL_PLACEHOLDER,
    );
  });

  it('aceita um segredo próprio com 32 caracteres ou mais em produção', () => {
    expect(requireJwtSecret(REAL_SECRET, 'production')).toBe(REAL_SECRET);
  });

  it('bloqueia placeholders em produção', () => {
    expect(() => requireJwtSecret(LOCAL_PLACEHOLDER, 'production')).toThrow(
      'JWT_SECRET de exemplo não pode ser usado em produção',
    );
    expect(() =>
      requireJwtSecret('troque-este-segredo-em-producao', 'production'),
    ).toThrow('JWT_SECRET deve ter ao menos 32 caracteres');
  });

  it('recusa ausência e valor curto em qualquer ambiente', () => {
    expect(() => requireJwtSecret(undefined, 'development')).toThrow(
      'JWT_SECRET é obrigatório',
    );
    expect(() => requireJwtSecret('curto-demais', 'production')).toThrow(
      'JWT_SECRET deve ter ao menos 32 caracteres',
    );
  });
});
