import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { OrganizationRole } from '../../domain/enums/organizationRole.enum.js';

export class AddOrganizationMemberDto {
  @IsUUID()
  userId: string;

  @IsOptional()
  @IsEnum(OrganizationRole)
  role?: OrganizationRole;
}
