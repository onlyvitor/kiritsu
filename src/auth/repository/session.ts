import { randomUUIDv7 } from 'crypto';

export type CreateSessionProps = {
  user_id: string;
  tokenHash: string;
  expiresAt: Date;
};

export type SessionPersistenceProps = CreateSessionProps & {
  id: string;
  createdAt: Date;
};

export class Session {
  private constructor(
    private _id: string,
    private _user_id: string,
    private _tokenHash: string,
    private _createdAt: Date,
    private _expiresAt: Date,
  ) {}

  get id(): string {
    return this._id;
  }

  set id(id: string) {
    this._id = id;
  }

  get user_id(): string {
    return this._user_id;
  }

  set user_id(user_id: string) {
    this._user_id = user_id;
  }

  get tokenHash(): string {
    return this._tokenHash;
  }

  set tokenHash(tokenHash: string) {
    this._tokenHash = tokenHash;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  set createdAt(createdAt: Date) {
    this._createdAt = createdAt;
  }

  get expiresAt(): Date {
    return this._expiresAt;
  }

  set expiresAt(expiresAt: Date) {
    this._expiresAt = expiresAt;
  }

  static create(props: CreateSessionProps): Session {
    return new Session(
      randomUUIDv7(),
      props.user_id,
      props.tokenHash,
      new Date(),
      props.expiresAt,
    );
  }

  static rehydrate(props: SessionPersistenceProps): Session {
    return new Session(
      props.id,
      props.user_id,
      props.tokenHash,
      props.createdAt,
      props.expiresAt,
    );
  }
}
