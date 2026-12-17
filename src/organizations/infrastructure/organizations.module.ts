import { Module } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { ORGANIZATION_REPOSITORY } from '../domain/repository/organization.repository.js';
import { PrismaOrganizationRepository } from './repository/prisma-organization.repository.js';
import { OrganizationsService } from './organizations.service.js';
import { OrganizationsController } from './organizations.controller.js';

@Module({
  controllers: [OrganizationsController],
  providers: [
    OrganizationsService,
    {
      provide: ORGANIZATION_REPOSITORY,
      useFactory: () => new PrismaOrganizationRepository(db),
    },
  ],
})
export class OrganizationsModule {}
