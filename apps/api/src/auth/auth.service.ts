import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthTokenResponse, AuthUser, JwtPayload } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const PASSWORD_ROUNDS = 10;
const DUMMY_HASH =
  '$2b$10$Y9Y2oWNm22D/Vx7fGJpzHejTp9rDmjWcsqdSZCY5jUU1Lj9dbBCF.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokenResponse> {
    const existing = await this.prisma.organization.findUnique({
      where: { slug: dto.organizationSlug },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Já existe uma organização com este slug');
    }

    const passwordHash = await hash(dto.password, PASSWORD_ROUNDS);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const organization = await tx.organization.create({
          data: {
            name: dto.organizationName,
            slug: dto.organizationSlug,
          },
        });

        const user = await tx.user.create({
          data: {
            organizationId: organization.id,
            email: dto.email,
            name: dto.name,
            passwordHash,
          },
          select: {
            id: true,
            organizationId: true,
            email: true,
            name: true,
          },
        });

        return { organization, user };
      });

      return this.toTokenResponse(created.user, created.organization);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Já existe uma organização com este slug');
      }

      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const organization = await this.prisma.organization.findUnique({
      where: { slug: dto.organizationSlug },
    });

    const user = organization
      ? await this.prisma.user.findUnique({
          where: {
            organizationId_email: {
              organizationId: organization.id,
              email: dto.email,
            },
          },
        })
      : null;

    const passwordMatches = await compare(
      dto.password,
      user?.passwordHash ?? DUMMY_HASH,
    );

    if (!organization || !user || !passwordMatches) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    return this.toTokenResponse(
      {
        id: user.id,
        organizationId: user.organizationId,
        email: user.email,
        name: user.name,
      },
      organization,
    );
  }

  private toTokenResponse(
    user: AuthUser,
    organization: { id: string; name: string; slug: string },
  ): AuthTokenResponse {
    const payload: JwtPayload = {
      sub: user.id,
      organizationId: user.organizationId,
      email: user.email,
    };

    return {
      accessToken: this.jwt.sign(payload),
      user,
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
    };
  }
}
