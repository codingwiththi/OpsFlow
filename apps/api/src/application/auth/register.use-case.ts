import { Inject, Injectable } from '@nestjs/common';
import { DuplicateSlugError } from '../../domain/shared/domain-error';
import type { AuthRepository } from '../ports/auth.repository';
import type { PasswordHasher } from '../ports/password-hasher';
import type { TokenService } from '../ports/token-service';
import {
  AUTH_REPOSITORY,
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  UNIT_OF_WORK,
} from '../ports/tokens';
import type { UnitOfWork } from '../ports/unit-of-work';

export type RegisterInput = {
  organizationName: string;
  organizationSlug: string;
  name: string;
  email: string;
  password: string;
};

export type AuthTokenResult = {
  accessToken: string;
  user: {
    id: string;
    organizationId: string;
    email: string;
    name: string;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
};

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(AUTH_REPOSITORY) private readonly auth: AuthRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  async execute(input: RegisterInput): Promise<AuthTokenResult> {
    const existing = await this.auth.findOrganizationBySlug(
      input.organizationSlug,
    );
    if (existing) {
      throw new DuplicateSlugError();
    }

    const passwordHash = await this.hasher.hash(input.password);
    const created = await this.unitOfWork.run(() =>
      this.auth.createOrganizationWithOwner({
        organizationName: input.organizationName,
        organizationSlug: input.organizationSlug,
        name: input.name,
        email: input.email,
        passwordHash,
      }),
    );

    return {
      accessToken: this.tokens.sign({
        sub: created.user.id,
        organizationId: created.user.organizationId,
        email: created.user.email,
      }),
      user: created.user,
      organization: created.organization,
    };
  }
}
