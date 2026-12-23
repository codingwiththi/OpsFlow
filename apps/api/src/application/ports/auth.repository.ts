export type OrganizationRecord = {
  id: string;
  name: string;
  slug: string;
};

export type UserRecord = {
  id: string;
  organizationId: string;
  email: string;
  name: string;
};

export type UserWithPassword = UserRecord & {
  passwordHash: string;
};

export interface AuthRepository {
  findOrganizationBySlug(slug: string): Promise<OrganizationRecord | null>;
  createOrganizationWithOwner(input: {
    organizationName: string;
    organizationSlug: string;
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<{ organization: OrganizationRecord; user: UserRecord }>;
  findUserByOrganizationAndEmail(
    organizationId: string,
    email: string,
  ): Promise<UserWithPassword | null>;
  findUserByIdAndOrganization(
    userId: string,
    organizationId: string,
  ): Promise<UserRecord | null>;
  userExistsInOrganization(
    userId: string,
    organizationId: string,
  ): Promise<boolean>;
}
