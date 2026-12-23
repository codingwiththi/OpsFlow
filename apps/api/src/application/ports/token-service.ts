export type AccessTokenPayload = {
  sub: string;
  organizationId: string;
  email: string;
};

export interface TokenService {
  sign(payload: AccessTokenPayload): string;
}
