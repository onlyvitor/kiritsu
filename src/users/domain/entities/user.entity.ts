import { randomUUIDv7 } from 'crypto';
import { TooLongException } from '../exceptions/tooLong.exception.js';
import { SystemRole } from './userRole.enum.js';
import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';

export type CreateUserProps = {
  email: string;
  username: string;
  passwordHash: string;
};

export type UserPersistenceProps = {
  id: string;
  email: string;
  username: string;
  systemRole: SystemRole;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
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
    private readonly _version: Date,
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

  /**
   * updatedAt as it was when the entity was loaded (or created). Mutations
   * bump updatedAt but never version, so the repository can use it as the
   * optimistic-lock version in its where clause.
   */
  get version(): Date {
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

  changePasswordHash(newPasswordHash: string): void {
    if (!newPasswordHash)
      throw new NotNullException('passwordHash is required');
    this._passwordHash = newPasswordHash;
    this._updatedAt = new Date();
  }

  static create(props: CreateUserProps): User {
    if (!props.email) throw new NotNullException('email is required');
    if (!props.username) throw new NotNullException('username is required');
    if (props.username.length > 30) {
      throw new TooLongException('username couldnt be more than 30 characters');
    }
    if (!props.passwordHash)
      throw new NotNullException('passwordHash is required');

    const now = new Date();

    return new User(
      randomUUIDv7(),
      props.email,
      props.username,
      SystemRole.USER,
      props.passwordHash,
      now,
      now,
      now,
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
      props.updatedAt,
    );
  }
}
