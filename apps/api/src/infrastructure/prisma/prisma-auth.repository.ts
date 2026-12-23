import { Injectable } from '@nestjs/common';
import type {
  AuthRepository,
  OrganizationRecord,
  UserRecord,
  UserWithPassword,
} from '../../application/ports/auth.repository';
import { prismaClient } from './prisma-client';
import { rethrowUnique } from './prisma-errors';
import { PrismaService } from './prisma.service';

@Injectable()
export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOrganizationBySlug(
    slug: string,
  ): Promise<OrganizationRecord | null> {
    return prismaClient(this.prisma).organization.findUnique({
      where: { slug },
      select: { id: true, name: true, slug: true },
    });
  }

  async createOrganizationWithOwner(input: {
    organizationName: string;
    organizationSlug: string;
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<{ organization: OrganizationRecord; user: UserRecord }> {
    try {
      const db = prismaClient(this.prisma);
      const organization = await db.organization.create({
        data: {
          name: input.organizationName,
          slug: input.organizationSlug,
        },
      });
      const user = await db.user.create({
        data: {
          organizationId: organization.id,
          email: input.email,
          name: input.name,
          passwordHash: input.passwordHash,
        },
        select: {
          id: true,
          organizationId: true,
          email: true,
          name: true,
        },
      });

      return {
        organization: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
        },
        user,
      };
    } catch (error) {
      rethrowUnique(error, 'slug');
    }
  }

  async findUserByOrganizationAndEmail(
    organizationId: string,
    email: string,
  ): Promise<UserWithPassword | null> {
    return prismaClient(this.prisma).user.findUnique({
      where: {
        organizationId_email: { organizationId, email },
      },
    });
  }

  async findUserByIdAndOrganization(
    userId: string,
    organizationId: string,
  ): Promise<UserRecord | null> {
    return prismaClient(this.prisma).user.findFirst({
      where: { id: userId, organizationId },
      select: {
        id: true,
        organizationId: true,
        email: true,
        name: true,
      },
    });
  }

  async userExistsInOrganization(
    userId: string,
    organizationId: string,
  ): Promise<boolean> {
    const user = await prismaClient(this.prisma).user.findFirst({
      where: { id: userId, organizationId },
      select: { id: true },
    });
    return Boolean(user);
  }
}
