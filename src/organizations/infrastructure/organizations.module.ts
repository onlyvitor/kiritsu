import { Module } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { ORGANIZATION_REPOSITORY } from '../domain/repository/organization.repository.js';
import { PrismaOrganizationRepository } from './repository/prisma-organization.repository.js';
import { OrganizationsService } from './organizations.service.js';
import { OrganizationsController } from './organizations.controller.js';

import { ORGANIZATION_GROUP_REPOSITORY } from '../domain/repository/organizationGroup.repository.js';
import { PrismaOrganizationsGroupsRepository } from './repository/prisma-organizations-groups.repository.js';

@Module({
  controllers: [OrganizationsController],
  providers: [
    OrganizationsService,
    {
      provide: ORGANIZATION_GROUP_REPOSITORY,
      useFactory: () => new PrismaOrganizationsGroupsRepository(db),
    },
    {
      provide: ORGANIZATION_REPOSITORY,
      useFactory: () => new PrismaOrganizationRepository(db),
    },
  ],
})
export class OrganizationsModule {}
