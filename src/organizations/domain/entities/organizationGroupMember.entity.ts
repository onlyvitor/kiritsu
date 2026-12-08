import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';

export type CreateOrganizationGroupMemberProps = {
  groupId: string;
  userId: string;
  organizationId: string;
};

export type OrganizationGroupMemberPersistenceProps = {
  groupId: string;
  userId: string;
  organizationId: string;
  createdAt: Date;
};

export class OrganizationGroupMember {
  private constructor(
    private readonly _groupId: string,
    private readonly _userId: string,
    private readonly _organizationId: string,
    private readonly _createdAt: Date,
  ) {}

  get groupId(): string {
    return this._groupId;
  }

  get userId(): string {
    return this._userId;
  }

  get organizationId(): string {
    return this._organizationId;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  static create(
    props: CreateOrganizationGroupMemberProps,
  ): OrganizationGroupMember {
    if (!props.groupId) throw new NotNullException('groupId is required');
    if (!props.userId) throw new NotNullException('userId is required');
    if (!props.organizationId)
      throw new NotNullException('organizationId is required');

    return new OrganizationGroupMember(
      props.groupId,
      props.userId,
      props.organizationId,
      new Date(),
    );
  }

  static fromPersistence(
    props: OrganizationGroupMemberPersistenceProps,
  ): OrganizationGroupMember {
    return new OrganizationGroupMember(
      props.groupId,
      props.userId,
      props.organizationId,
      props.createdAt,
    );
  }
}
