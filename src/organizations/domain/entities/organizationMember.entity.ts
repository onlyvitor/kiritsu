import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';
import { OrganizationRole } from '../enums/organizationRole.enum.js';

export type CreateOrganizationMemberProps = {
  userId: string;
  organizationId: string;
  role?: OrganizationRole;
};

export type OrganizationMemberPersistenceProps = {
  userId: string;
  organizationId: string;
  role: OrganizationRole;
  createdAt: Date;
  updatedAt: Date;
};

export class OrganizationMember {
  private constructor(
    private readonly _userId: string,
    private readonly _organizationId: string,
    private _role: OrganizationRole,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
  ) {}

  get userId(): string {
    return this._userId;
  }

  get organizationId(): string {
    return this._organizationId;
  }

  get role(): OrganizationRole {
    return this._role;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  changeRole(newRole: OrganizationRole): void {
    if (!newRole) throw new NotNullException('role is required');
    this._role = newRole;
    this._updatedAt = new Date();
  }

  static create(props: CreateOrganizationMemberProps): OrganizationMember {
    if (!props.userId) throw new NotNullException('userId is required');
    if (!props.organizationId)
      throw new NotNullException('organizationId is required');

    const role = props.role ?? OrganizationRole.MEMBER;
    if (!role) throw new NotNullException('role is required');

    const now = new Date();

    return new OrganizationMember(
      props.userId,
      props.organizationId,
      role,
      now,
      now,
    );
  }

  static fromPersistence(
    props: OrganizationMemberPersistenceProps,
  ): OrganizationMember {
    return new OrganizationMember(
      props.userId,
      props.organizationId,
      props.role,
      props.createdAt,
      props.updatedAt,
    );
  }
}
