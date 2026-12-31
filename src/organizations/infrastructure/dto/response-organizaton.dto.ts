import type { Organization } from '../../domain/entities/organization.entity.js';

type OrganizationResponseFields = Pick<Organization, 'id' | 'name'> & {
  createdAt: Date | string;
  updatedAt: Date | string;
};

export class ResponseOrganizationDto {
  private constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}

  static from(
    organization: OrganizationResponseFields,
  ): ResponseOrganizationDto {
    return new ResponseOrganizationDto(
      organization.id,
      organization.name,
      new Date(organization.createdAt),
      new Date(organization.updatedAt),
    );
  }

  static deserialize(this: void, value: string): ResponseOrganizationDto {
    return ResponseOrganizationDto.from(
      JSON.parse(value) as OrganizationResponseFields,
    );
  }
}
