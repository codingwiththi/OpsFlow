export type AuthUser = {
  id: string;
  organizationId: string;
  email: string;
  name: string;
};

export type JwtPayload = {
  sub: string;
  organizationId: string;
  email: string;
};

export type AuthTokenResponse = {
  accessToken: string;
  user: AuthUser;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
};
