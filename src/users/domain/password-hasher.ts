export const PASSWORD_HASHER = Symbol('PasswordHasher');

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  checkPassword(password: string, passwordHash: string): Promise<boolean>;
}
