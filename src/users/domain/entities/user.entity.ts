import { randomUUIDv7 } from 'crypto';
import { NotNullException } from '../exceptions/notNullParam.exception.js';
import { TooLongException } from '../exceptions/tooLong.exception.js';
import { OrganizationRole, SystemRole } from './userRole.enum.js';

type CreateUserProps = {
  email: string;
  username: string;
  passwordHash: string;
};

type UserPersistenceProps = {
  id: string;
  email: string;
  username: string;
  organizationRole: OrganizationRole;
  systemRole: SystemRole;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
};

export class User {
  // attributes
  constructor(
    private readonly _id: string,
    private _email: string,
    private _username: string,
    private _organizationRole: OrganizationRole,
    private _systemRole: SystemRole,
    private _passwordHash: string,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
  ) {}

  // getters
  get id(): string {
    return this._id;
  }

  get email(): string {
    return this._email;
  }

  get username(): string {
    return this._username;
  }

  get organizationRole(): OrganizationRole {
    return this._organizationRole;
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

  // domain operations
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

  changeOrganizationRole(newRole: OrganizationRole): void {
    if (!newRole) throw new NotNullException('organizationRole is invalid');
    this._organizationRole = newRole;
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

  // birth: validates invariants and sets fresh timestamps.
  // A new user always starts as MEMBER/USER — promotion is a domain
  // operation (changeOrganizationRole/changeSystemRole), not a birth input.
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
      OrganizationRole.MEMBER,
      SystemRole.USER,
      props.passwordHash,
      now,
      now,
    );
  }

  // rehydration: reconstructs the persisted state as-is.
  // No validation, no fresh timestamps — the database row is historical fact.
  static fromPersistence(props: UserPersistenceProps): User {
    return new User(
      props.id,
      props.email,
      props.username,
      props.organizationRole,
      props.systemRole,
      props.passwordHash,
      props.createdAt,
      props.updatedAt,
    );
  }
}
