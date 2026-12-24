import { randomUUIDv7 } from 'crypto';
import { NotNullException } from '../../../shared/domain/exceptions/notNullParam.exception.js';
import { OrganizationRole } from '../enums/organizationRole.enum.js';
import { DuplicateGroupNameException } from '../exceptions/duplicateGroupName.exception.js';
import { DuplicateOrganizationMemberException } from '../exceptions/duplicateOrganizationMember.exception.js';
import { OrganizationNotFoundException } from '../exceptions/organizationNotFound.exception.js';
import { UserNotInOrganizationException } from '../exceptions/userNotInOrganization.exception.js';
import { OrganizationGroup } from './organizationGroup.entity.js';
import { OrganizationGroupMember } from './organizationGroupMember.entity.js';
import { OrganizationMember } from './organizationMember.entity.js';

export type CreateOrganizationProps = {
  name: string;
};

export type OrganizationPersistenceProps = {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  version?: number;
  members?: OrganizationMember[];
  groups?: OrganizationGroup[];
};

export class Organization {
  private constructor(
    private readonly _id: string,
    private _name: string,
    private readonly _createdAt: Date,
    private _updatedAt: Date,
    private _members: OrganizationMember[],
    private _groups: OrganizationGroup[],
    readonly version: number = 0,
  ) {}

  get id(): string {
    return this._id;
  }

  get name(): string {
    return this._name;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get members(): readonly OrganizationMember[] {
    return [...this._members];
  }

  get groups(): readonly OrganizationGroup[] {
    return [...this._groups];
  }

  changeName(newName: string): void {
    if (!newName) throw new NotNullException('name is required');
    this._name = newName;
    this._updatedAt = new Date();
  }

  hasMember(userId: string): boolean {
    return this._members.some((m) => m.userId === userId);
  }

  findMember(userId: string): OrganizationMember | undefined {
    return this._members.find((m) => m.userId === userId);
  }

  addMember(
    userId: string,
    role: OrganizationRole = OrganizationRole.MEMBER,
  ): OrganizationMember {
    if (!userId) throw new NotNullException('userId is required');
    if (this.hasMember(userId)) {
      throw new DuplicateOrganizationMemberException(
        `User ${userId} is already a member of organization ${this._id}`,
      );
    }

    const member = OrganizationMember.create({
      userId,
      organizationId: this._id,
      role,
    });

    this._members.push(member);
    this._updatedAt = new Date();
    return member;
  }

  changeMemberRole(userId: string, newRole: OrganizationRole): void {
    const member = this.findMember(userId);
    if (!member) {
      throw new UserNotInOrganizationException(
        `User ${userId} is not a member of organization ${this._id}`,
      );
    }

    member.changeRole(newRole);
    this._updatedAt = new Date();
  }

  removeMember(userId: string): void {
    const member = this.findMember(userId);
    if (!member) {
      throw new UserNotInOrganizationException(
        `User ${userId} is not a member of organization ${this._id}`,
      );
    }

    // Cascade removal across all organization groups to preserve referential integrity
    for (const group of this._groups) {
      group.removeMember(userId);
    }

    this._members = this._members.filter((m) => m.userId !== userId);
    this._updatedAt = new Date();
  }

  createGroup(props: {
    name: string;
    description?: string | null;
  }): OrganizationGroup {
    if (!props.name) throw new NotNullException('name is required');
    const duplicate = this._groups.some((g) => g.name === props.name);
    if (duplicate) {
      throw new DuplicateGroupNameException(
        `Group with name "${props.name}" already exists in organization ${this._id}`,
      );
    }

    const group = OrganizationGroup.create({
      organizationId: this._id,
      name: props.name,
      description: props.description ?? null,
    });

    this._groups.push(group);
    this._updatedAt = new Date();
    return group;
  }

  renameGroup(groupId: string, newName: string): void {
    if (!newName) throw new NotNullException('name is required');
    const group = this._groups.find((g) => g.id === groupId);
    if (!group) {
      throw new OrganizationNotFoundException(
        `Group ${groupId} does not exist in organization ${this._id}`,
      );
    }

    const duplicate = this._groups.some(
      (g) => g.id !== groupId && g.name === newName,
    );
    if (duplicate) {
      throw new DuplicateGroupNameException(
        `Group with name "${newName}" already exists in organization ${this._id}`,
      );
    }

    group.changeName(newName);
    this._updatedAt = new Date();
  }

  removeGroup(groupId: string): void {
    const group = this._groups.find((g) => g.id === groupId);
    if (!group) {
      throw new OrganizationNotFoundException(
        `Group ${groupId} does not exist in organization ${this._id}`,
      );
    }

    group.clearMembers();
    this._groups = this._groups.filter((g) => g.id !== groupId);
    this._updatedAt = new Date();
  }

  addMemberToGroup(groupId: string, userId: string): OrganizationGroupMember {
    const group = this._groups.find((g) => g.id === groupId);
    if (!group) {
      throw new OrganizationNotFoundException(
        `Group ${groupId} does not exist in organization ${this._id}`,
      );
    }

    const orgMember = this.findMember(userId);
    if (!orgMember) {
      throw new UserNotInOrganizationException(
        `User ${userId} is not a member of organization ${this._id}`,
      );
    }

    const groupMember = group.addMember(orgMember);
    this._updatedAt = new Date();
    return groupMember;
  }

  removeMemberFromGroup(groupId: string, userId: string): void {
    const group = this._groups.find((g) => g.id === groupId);
    if (!group) {
      throw new OrganizationNotFoundException(
        `Group ${groupId} does not exist in organization ${this._id}`,
      );
    }

    group.removeMember(userId);
    this._updatedAt = new Date();
  }

  static create(props: CreateOrganizationProps): Organization {
    if (!props.name) {
      throw new NotNullException('name is required');
    }

    const now = new Date();

    return new Organization(randomUUIDv7(), props.name, now, now, [], []);
  }

  static fromPersistence(props: OrganizationPersistenceProps): Organization {
    return new Organization(
      props.id,
      props.name,
      props.createdAt,
      props.updatedAt,
      props.members ? [...props.members] : [],
      props.groups ? [...props.groups] : [],
      props.version ?? 0,
    );
  }
}
