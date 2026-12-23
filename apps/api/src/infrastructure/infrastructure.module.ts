import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import {
  AUTH_REPOSITORY,
  CASE_REPOSITORY,
  DOMAIN_EVENT_PUBLISHER,
  PASSWORD_HASHER,
  PROCESS_REPOSITORY,
  TOKEN_SERVICE,
  UNIT_OF_WORK,
} from '../application/ports/tokens';
import { requireJwtSecret } from '../auth/jwt-secret';
import { BcryptPasswordHasher } from './auth/bcrypt-password-hasher';
import { JwtTokenService } from './auth/jwt-token.service';
import { PrismaDomainEventPublisher } from './events/prisma-domain-event.publisher';
import { PrismaAuthRepository } from './prisma/prisma-auth.repository';
import { PrismaCaseRepository } from './prisma/prisma-case.repository';
import { PrismaProcessRepository } from './prisma/prisma-process.repository';
import { PrismaUnitOfWork } from './prisma/prisma-unit-of-work';
import { PrismaService } from './prisma/prisma.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = requireJwtSecret(
          config.get<string>('JWT_SECRET'),
          config.get<string>('NODE_ENV') ?? process.env['NODE_ENV'],
        );

        return {
          secret,
          signOptions: { expiresIn: '12h', algorithm: 'HS256' as const },
        };
      },
    }),
  ],
  providers: [
    PrismaService,
    { provide: UNIT_OF_WORK, useClass: PrismaUnitOfWork },
    { provide: AUTH_REPOSITORY, useClass: PrismaAuthRepository },
    { provide: PROCESS_REPOSITORY, useClass: PrismaProcessRepository },
    { provide: CASE_REPOSITORY, useClass: PrismaCaseRepository },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: DOMAIN_EVENT_PUBLISHER, useClass: PrismaDomainEventPublisher },
  ],
  exports: [
    PrismaService,
    UNIT_OF_WORK,
    AUTH_REPOSITORY,
    PROCESS_REPOSITORY,
    CASE_REPOSITORY,
    PASSWORD_HASHER,
    TOKEN_SERVICE,
    DOMAIN_EVENT_PUBLISHER,
  ],
})
export class InfrastructureModule {}
