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
import { OrganizationCachingProxy } from './organization-caching.proxy.js';

@Injectable()
export class OrganizationsService {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: OrganizationRepository,
    private readonly cache: OrganizationCachingProxy,
  ) {}

  async addMember(organizationId: string, dto: AddOrganizationMemberDto) {
    const organization =
      await this.organizationRepository.findByIdWithMembers(organizationId);
    if (!organization) {
      throw new OrganizationNotFoundException('Organization not found');
    }

    const member = organization.addMember(dto.userId, dto.role);
    await this.organizationRepository.addMember(organization, member);
    await this.cache.invalidate(organization.id);
    return {
      userId: member.userId,
      organizationId: member.organizationId,
      role: member.role,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    }; //todo: create a response dto
  }

  async create(
    createOrganizationDto: CreateOrganizationDto,
  ): Promise<ResponseOrganizationDto> {
    const organization = await this.organizationRepository.findByName(
      createOrganizationDto.name,
    );

    if (organization) {
      throw new OrganizationAlreadyExistsException(
        'Organization with this name already exists',
      );
    }

    const newOrganization: Organization = Organization.create({
      name: createOrganizationDto.name,
    });

    const created = await this.organizationRepository.create(newOrganization);

    return ResponseOrganizationDto.from(created);
  }

  async findAll(): Promise<ResponseOrganizationDto[]> {
    const organizations = await this.organizationRepository.findAll();
    return organizations.map((organization) =>
      ResponseOrganizationDto.from(organization),
    );
  }

  async findOne(id: string): Promise<ResponseOrganizationDto> {
    return this.cache.findOne(id, async () => {
      const organization = await this.getOrganizationOrFail(id);
      return ResponseOrganizationDto.from(organization);
    });
  }

  async update(
    id: string,
    updateOrganizationDto: UpdateOrganizationDto,
  ): Promise<ResponseOrganizationDto> {
    const organization = await this.getOrganizationOrFail(id);

    if (updateOrganizationDto.name !== undefined) {
      if (updateOrganizationDto.name !== organization.name) {
        const existing = await this.organizationRepository.findByName(
          updateOrganizationDto.name,
        );
        if (existing && existing.id !== organization.id) {
          throw new OrganizationAlreadyExistsException(
            'Organization with this name already exists',
          );
        }
      }
      organization.changeName(updateOrganizationDto.name);
      await this.organizationRepository.update(organization);
      await this.cache.invalidate(organization.id);
    }

    return ResponseOrganizationDto.from(organization);
  }

  async remove(id: string): Promise<void> {
    const organization = await this.getOrganizationOrFail(id);
    await this.organizationRepository.delete(organization);
    await this.cache.invalidate(organization.id);
  }

  private async getOrganizationOrFail(id: string): Promise<Organization> {
    const organization = await this.organizationRepository.findById(id);
    if (!organization) {
      throw new OrganizationNotFoundException('Organization not found');
    }
    return organization;
  }
}
