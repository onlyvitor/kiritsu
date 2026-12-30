import { compare, hash } from 'bcrypt';
import type { PasswordHasher } from '../domain/password-hasher.js';

const SALT_ROUNDS = 10;

export class BcryptPasswordHasher implements PasswordHasher {
  hash(password: string): Promise<string> {
    return hash(password, SALT_ROUNDS);
  }

  checkPassword(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }
}
