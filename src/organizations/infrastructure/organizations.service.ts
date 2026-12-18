import { Inject, Injectable } from '@nestjs/common';
import { OrganizationNotFoundException } from '../domain/exceptions/organizationNotFound.exception.js';
import {
  ORGANIZATION_REPOSITORY,
  type OrganizationRepository,
} from '../domain/repository/organization.repository.js';
import { AddOrganizationMemberDto } from './dto/add-organization-member.dto.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';
import { OrganizationAlreadyExistsException } from './exceptions/organizationAlreadyExists.exception.js';
import { Organization } from '../domain/entities/organization.entity.js';
import { ResponseOrganizationDto } from './dto/response-organizaton.dto.js';

@Injectable()
export class OrganizationsService {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: OrganizationRepository,
  ) {}

  async addMember(organizationId: string, dto: AddOrganizationMemberDto) {
    const organization =
      await this.organizationRepository.findByIdWithMembers(organizationId);
    if (!organization) {
      throw new OrganizationNotFoundException('Organization not found');
    }

    const member = organization.addMember(dto.userId, dto.role);
    await this.organizationRepository.addMember(organization, member);
    return {
      userId: member.userId,
      organizationId: member.organizationId,
      role: member.role,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }

  async create(createOrganizationDto: CreateOrganizationDto) {
    const organization = await this.organizationRepository.findByName(createOrganizationDto.name);

    if (organization) {
      throw new OrganizationAlreadyExistsException('Organization with this name already exists');
    }

    const newOrganization : Organization = Organization.create({
      name: createOrganizationDto.name
    });

    await this.organizationRepository.create(newOrganization);

    return ResponseOrganizationDto.from(newOrganization);
  }

  findAll() {
    return `This action returns all organizations`;
  }

  findOne(id: number) {
    return `This action returns a #${id} organization`;
  }

  update(id: number, updateOrganizationDto: UpdateOrganizationDto) {
    return `This action updates a #${id} organization`;
  }

  remove(id: number) {
    return `This action removes a #${id} organization`;
  }
}
