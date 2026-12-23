import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthRepository } from '../application/ports/auth.repository';
import { AUTH_REPOSITORY } from '../application/ports/tokens';
import { AuthUser, JwtPayload } from './auth.types';
import { requireJwtSecret } from './jwt-secret';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @Inject(AUTH_REPOSITORY) private readonly auth: AuthRepository,
  ) {
    const secret = requireJwtSecret(
      config.get<string>('JWT_SECRET'),
      config.get<string>('NODE_ENV') ?? process.env['NODE_ENV'],
    );

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.auth.findUserByIdAndOrganization(
      payload.sub,
      payload.organizationId,
    );

    if (!user || user.email !== payload.email) {
      throw new UnauthorizedException('Sessão inválida');
    }

    return user;
  }
}
