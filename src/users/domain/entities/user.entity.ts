import { randomUUIDv7 } from 'crypto';
import type { PasswordHasher } from '../password-hasher.js';
import { TooLongException } from '../exceptions/tooLong.exception.js';
import { SystemRole } from './userRole.enum.js';
import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';

export type CreateUserProps = {
  email: string;
  username: string;
  password: string;
};

export type UserPersistenceProps = {
  id: string;
  email: string;
  username: string;
  systemRole: SystemRole;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
};

export class User {
  private constructor(
    private readonly _id: string,
    private _email: string,
    private _username: string,
    private _systemRole: SystemRole,
    private _passwordHash: string,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
    private readonly _version: number,
  ) {}

  get id(): string {
    return this._id;
  }

  get email(): string {
    return this._email;
  }

  get username(): string {
    return this._username;
  }

  get systemRole(): SystemRole {
    return this._systemRole;
  }

  get passwordHash(): string {
    return this._passwordHash;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get version(): number {
    return this._version;
  }

  changeEmail(newEmail: string): void {
    if (!newEmail) throw new NotNullException('email is required');
    this._email = newEmail;
    this._updatedAt = new Date();
  }

  changeUsername(newUsername: string): void {
    if (!newUsername) throw new NotNullException('username is required');
    if (newUsername.length > 30) {
      throw new TooLongException('username couldnt be more than 30 characters');
    }
    this._username = newUsername;
    this._updatedAt = new Date();
  }

  changeSystemRole(newRole: SystemRole): void {
    if (!newRole) throw new NotNullException('systemRole is invalid');
    this._systemRole = newRole;
    this._updatedAt = new Date();
  }

  async changePassword(
    password: string,
    hasher: PasswordHasher,
  ): Promise<void> {
    this._passwordHash = await User.hashPassword(password, hasher);
    this._updatedAt = new Date();
  }

  checkPassword(password: string, hasher: PasswordHasher): Promise<boolean> {
    return hasher.checkPassword(password, this._passwordHash);
  }

  private static async hashPassword(
    password: string,
    hasher: PasswordHasher,
  ): Promise<string> {
    if (!password) throw new NotNullException('password is required');
    const passwordHash = await hasher.hash(password);
    if (!passwordHash) throw new NotNullException('passwordHash is required');
    return passwordHash;
  }

  static async create(
    props: CreateUserProps,
    hasher: PasswordHasher,
  ): Promise<User> {
    if (!props.email) throw new NotNullException('email is required');
    if (!props.username) throw new NotNullException('username is required');
    if (props.username.length > 30) {
      throw new TooLongException('username couldnt be more than 30 characters');
    }
    const passwordHash = await User.hashPassword(props.password, hasher);
    const now = new Date();

    return new User(
      randomUUIDv7(),
      props.email,
      props.username,
      SystemRole.USER,
      passwordHash,
      now,
      now,
      1,
    );
  }

  static fromPersistence(props: UserPersistenceProps): User {
    return new User(
      props.id,
      props.email,
      props.username,
      props.systemRole,
      props.passwordHash,
      props.createdAt,
      props.updatedAt,
      props.version,
    );
  }
}
