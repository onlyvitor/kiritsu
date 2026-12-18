import { Organization } from "../../domain/entities/organization.entity.js";

export class ResponseOrganizationDto {
  private constructor(
    id: string,
    name: string,
    createdAt: Date,
    updatedAt: Date,
  ) {}

  static from(organization: Organization): ResponseOrganizationDto {
    return new ResponseOrganizationDto(
      organization.id,
      organization.name,
      organization.createdAt,
      organization.updatedAt
    );
  }
}