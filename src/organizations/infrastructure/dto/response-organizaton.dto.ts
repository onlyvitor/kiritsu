import { Organization } from '../../domain/entities/organization.entity.js';

export class ResponseOrganizationDto {
  private constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static from(organization: Organization): ResponseOrganizationDto {
    return new ResponseOrganizationDto(
      organization.id,
      organization.name,
      organization.createdAt,
      organization.updatedAt,
    );
  }
}
