import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DomainException } from '../../shared/domain/exceptions/domain.exception.js';
import {
  ORGANIZATION_REPOSITORY,
  type OrganizationRepository,
} from '../domain/repository/organization.repository.js';
import { AddOrganizationMemberDto } from './dto/add-organization-member.dto.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
import { UpdateOrganizationDto } from './dto/update-organization.dto.js';

@Injectable()
export class OrganizationsService {
  constructor(
    @Inject(ORGANIZATION_REPOSITORY)
    private readonly organizationRepository: OrganizationRepository,
  ) {}

  async addMember(organizationId: string, dto: AddOrganizationMemberDto) {
    const organization =
      await this.organizationRepository.findByIdWithMembers(organizationId);
    if (!organization) throw new NotFoundException('Organization not found');

    let member;
    try {
      member = organization.addMember(dto.userId, dto.role);
      await this.organizationRepository.addMember(organization, member);
    } catch (error) {
      if (error instanceof DomainException) {
        if (error.code === 'DUPLICATE_ORGANIZATION_MEMBER') {
          throw new ConflictException(error.message);
        }
        if (error.code === 'NOT_FOUND') {
          throw new NotFoundException(error.message);
        }
        if (error.code === 'INVALID_USER' || error.code === 'INVALID_MEMBER') {
          throw new BadRequestException(error.message);
        }
      }
      throw error;
    }
    return {
      userId: member.userId,
      organizationId: member.organizationId,
      role: member.role,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }
  create(createOrganizationDto: CreateOrganizationDto) {
    return 'This action adds a new organization';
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
