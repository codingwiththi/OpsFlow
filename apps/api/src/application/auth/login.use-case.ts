import { Inject, Injectable } from '@nestjs/common';
import { InvalidCredentialsError } from '../../domain/shared/domain-error';
import type { AuthRepository } from '../ports/auth.repository';
import type { PasswordHasher } from '../ports/password-hasher';
import type { TokenService } from '../ports/token-service';
import {
  AUTH_REPOSITORY,
  PASSWORD_HASHER,
  TOKEN_SERVICE,
} from '../ports/tokens';
import type { AuthTokenResult } from './register.use-case';

export type LoginInput = {
  organizationSlug: string;
  email: string;
  password: string;
};

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(AUTH_REPOSITORY) private readonly auth: AuthRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
  ) {}

  async execute(input: LoginInput): Promise<AuthTokenResult> {
    const organization = await this.auth.findOrganizationBySlug(
      input.organizationSlug,
    );
    const user = organization
      ? await this.auth.findUserByOrganizationAndEmail(
          organization.id,
          input.email,
        )
      : null;

    const passwordMatches = await this.hasher.compare(
      input.password,
      user?.passwordHash ?? this.hasher.dummyHash(),
    );

    if (!organization || !user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    return {
      accessToken: this.tokens.sign({
        sub: user.id,
        organizationId: user.organizationId,
        email: user.email,
      }),
      user: {
        id: user.id,
        organizationId: user.organizationId,
        email: user.email,
        name: user.name,
      },
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
    };
  }
}
