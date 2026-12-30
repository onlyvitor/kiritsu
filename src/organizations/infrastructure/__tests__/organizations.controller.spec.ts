import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { OrganizationsController } from '../organizations.controller.js';
import { OrganizationsService } from '../organizations.service.js';

const organizationId = '01900000-0000-7000-8000-000000000000';

describe('OrganizationsController UUID routes', () => {
  let app: INestApplication;
  const service = {
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [OrganizationsController],
      providers: [{ provide: OrganizationsService, useValue: service }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => app.close());

  it.each(['get', 'patch', 'delete'] as const)(
    '%s preserves the UUID passed to the service',
    async (method) => {
      const client = request(app.getHttpServer());
      const response = await client[method](`/organizations/${organizationId}`)
        .send(method === 'patch' ? { name: 'Updated' } : undefined)
        .expect(200);
      if (method === 'get') {
        expect(service.findOne).toHaveBeenCalledWith(organizationId);
      } else if (method === 'patch') {
        expect(service.update).toHaveBeenCalledWith(organizationId, {
          name: 'Updated',
        });
      } else {
        expect(service.remove).toHaveBeenCalledWith(organizationId);
        expect(response.text).toBe('');
      }
    },
  );

  it.each(['get', 'patch', 'delete'] as const)(
    '%s rejects invalid IDs before invoking the service',
    async (method) => {
      await request(app.getHttpServer())
        [method]('/organizations/invalid-id')
        .send(method === 'patch' ? { name: 'Updated' } : undefined)
        .expect(400);
      expect(service.findOne).not.toHaveBeenCalled();
      expect(service.update).not.toHaveBeenCalled();
      expect(service.remove).not.toHaveBeenCalled();
    },
  );
});
