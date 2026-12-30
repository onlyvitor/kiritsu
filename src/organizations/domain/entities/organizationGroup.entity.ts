import { randomUUIDv7 } from 'crypto';
import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';
import { DuplicateGroupMemberException } from '../exceptions/duplicateGroupMember.exception.js';
import { UserNotInOrganizationException } from '../exceptions/userNotInOrganization.exception.js';
import { OrganizationGroupMember } from './organizationGroupMember.entity.js';
import { OrganizationMember } from './organizationMember.entity.js';

export type CreateOrganizationGroupProps = {
  organizationId: string;
  name: string;
  description?: string | null;
};

export type OrganizationGroupPersistenceProps = {
  id: string;
  organizationId: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
  version?: number;
  members?: OrganizationGroupMember[];
};

export class OrganizationGroup {
  private constructor(
    private readonly _id: string,
    private readonly _organizationId: string,
    private _name: string,
    private _description: string | null,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
    private _members: OrganizationGroupMember[],
    readonly version: number = 0,
  ) {}

  get id(): string {
    return this._id;
  }

  get organizationId(): string {
    return this._organizationId;
  }

  get name(): string {
    return this._name;
  }

  get description(): string | null {
    return this._description;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get members(): readonly OrganizationGroupMember[] {
    return [...this._members];
  }

  changeName(newName: string): void {
    if (!newName) throw new NotNullException('name is required');
    this._name = newName;
    this._updatedAt = new Date();
  }

  changeDescription(newDescription: string | null): void {
    this._description = newDescription;
    this._updatedAt = new Date();
  }

  hasMember(userId: string): boolean {
    return this._members.some((m) => m.userId === userId);
  }

  addMember(organizationMember: OrganizationMember): OrganizationGroupMember {
    if (!organizationMember) {
      throw new NotNullException('organizationMember is required');
    }
    if (organizationMember.organizationId !== this._organizationId) {
      throw new UserNotInOrganizationException(
        `User ${organizationMember.userId} does not belong to organization ${this._organizationId}`,
      );
    }
    if (this.hasMember(organizationMember.userId)) {
      throw new DuplicateGroupMemberException(
        `User ${organizationMember.userId} is already a member of group ${this._id}`,
      );
    }

    const groupMember = OrganizationGroupMember.create({
      groupId: this._id,
      userId: organizationMember.userId,
      organizationId: this._organizationId,
    });

    this._members.push(groupMember);
    this._updatedAt = new Date();
    return groupMember;
  }

  removeMember(userId: string): void {
    const initialLength = this._members.length;
    this._members = this._members.filter((m) => m.userId !== userId);
    if (this._members.length !== initialLength) {
      this._updatedAt = new Date();
    }
  }

  clearMembers(): void {
    if (this._members.length > 0) {
      this._members = [];
      this._updatedAt = new Date();
    }
  }

  static create(props: CreateOrganizationGroupProps): OrganizationGroup {
    if (!props.organizationId)
      throw new NotNullException('organizationId is required');
    if (!props.name) throw new NotNullException('name is required');

    const now = new Date();

    return new OrganizationGroup(
      randomUUIDv7(),
      props.organizationId,
      props.name,
      props.description ?? null,
      now,
      now,
      [],
    );
  }

  static fromPersistence(
    props: OrganizationGroupPersistenceProps,
  ): OrganizationGroup {
    return new OrganizationGroup(
      props.id,
      props.organizationId,
      props.name,
      props.description,
      props.createdAt,
      props.updatedAt,
      props.members ? [...props.members] : [],
      props.version ?? 0,
    );
  }
}
