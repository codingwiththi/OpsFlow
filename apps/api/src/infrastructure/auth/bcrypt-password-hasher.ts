import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import type { PasswordHasher } from '../../application/ports/password-hasher';

const PASSWORD_ROUNDS = 10;
const DUMMY_HASH =
  '$2b$10$Y9Y2oWNm22D/Vx7fGJpzHejTp9rDmjWcsqdSZCY5jUU1Lj9dbBCF.';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return hash(password, PASSWORD_ROUNDS);
  }

  compare(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }

  dummyHash(): string {
    return DUMMY_HASH;
  }
}
