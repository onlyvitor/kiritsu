import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createClient } from 'redis';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Organization } from '../src/organizations/domain/entities/organization.entity.js';
import { ORGANIZATION_REPOSITORY } from '../src/organizations/domain/repository/organization.repository.js';
import { User } from '../src/users/domain/entities/user.entity.js';
import { SystemRole } from '../src/users/domain/entities/userRole.enum.js';
import { USER_REPOSITORY } from '../src/users/domain/repository/user.repository.js';

vi.mock('redis', () => ({ createClient: vi.fn() }));

const id = '01900000-0000-7000-8000-abcdefabcdef';
const initialDate = new Date('2025-01-01T00:00:00.000Z');

describe('Response caching (e2e)', () => {
  let app: INestApplication<App>;
  let http: ReturnType<typeof request>;
  let user: User | null;
  let organization: Organization | null;

  const entries = new Map<string, string>();
  const cache = {
    isReady: true,
    isOpen: true,
    on: vi.fn(),
    connect: vi.fn(),
    destroy: vi.fn(),
    get: vi.fn(async (key: string) => entries.get(key) ?? null),
    set: vi.fn(async (key: string, value: string) => {
      entries.set(key, value);
    }),
    del: vi.fn(async (key: string) => entries.delete(key)),
  };
  const users = {
    findAll: vi.fn(async () => (user ? [user] : [])),
    findById: vi.fn(async () => user),
    update: vi.fn(async (updated: User) => {
      user = updated;
    }),
    delete: vi.fn(async () => {
      user = null;
    }),
  };
  const organizations = {
    findAll: vi.fn(async () => (organization ? [organization] : [])),
    findById: vi.fn(async () => organization),
    findByName: vi.fn(async () => null),
    findByIdWithMembers: vi.fn(async () => organization),
    addMember: vi.fn(async (updated: Organization) => {
      organization = updated;
    }),
    update: vi.fn(async (updated: Organization) => {
      organization = updated;
    }),
    delete: vi.fn(async () => {
      organization = null;
    }),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    entries.clear();
    vi.stubEnv('CACHE_REDIS_URL', 'redis://localhost:6379');
    cache.connect.mockResolvedValue(cache);
    vi.mocked(createClient).mockReturnValue(
      cache as unknown as ReturnType<typeof createClient>,
    );
    user = User.fromPersistence({
      id,
      username: 'vitor',
      email: 'vitor@example.com',
      passwordHash: 'stored-password-hash',
      systemRole: SystemRole.USER,
      createdAt: initialDate,
      updatedAt: initialDate,
      version: 1,
    });
    organization = Organization.fromPersistence({
      id,
      name: 'Kiritsu',
      createdAt: initialDate,
      updatedAt: initialDate,
    });

    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(USER_REPOSITORY)
      .useValue(users)
      .overrideProvider(ORGANIZATION_REPOSITORY)
      .useValue(organizations)
      .compile();
    app = module.createNestApplication();
    await app.init();
    http = request(app.getHttpServer());
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  it('reuses detail responses by UUID and keeps module keys independent', async () => {
    const userResponse = await http.get(`/users/${id}`).expect(200);
    const organizationResponse = await http
      .get(`/organizations/${id}`)
      .expect(200);

    await http.get(`/users/${id.toUpperCase()}`).expect(200, userResponse.body);
    await http
      .get(`/organizations/${id.toUpperCase()}`)
      .expect(200, organizationResponse.body);
    expect(users.findById).toHaveBeenCalledExactlyOnceWith(id);
    expect(organizations.findById).toHaveBeenCalledExactlyOnceWith(id);
    expect(cache.set).toHaveBeenCalledTimes(2);

    const storedUser = entries.get(`kiritsu:cache:v1:users:${id}`);
    expect(JSON.parse(storedUser ?? 'null')).toEqual({
      id,
      username: 'vitor',
      email: 'vitor@example.com',
      systemRole: SystemRole.USER,
      createdAt: initialDate.toISOString(),
      updatedAt: initialDate.toISOString(),
    });
  });

  it('invalidates user details after an update or delete and skips caching 404s', async () => {
    const path = `/users/${id}`;
    await http.get(path).expect(200);
    const updated = await http
      .patch(path)
      .send({ username: 'novo' })
      .expect(200);
    await http.get(path).expect(200, updated.body);

    await http.delete(path).expect(200);
    await http.get(path).expect(404);
    await http.get(path).expect(404);
    expect(cache.set).toHaveBeenCalledTimes(2);
    expect(users.findById).toHaveBeenCalledTimes(6);
  });

  it('refreshes organization details after adding a member or renaming, and invalidates on delete', async () => {
    const path = `/organizations/${id}`;
    await http.get(path).expect(200);
    await http.post(`${path}/members`).send({ userId: id }).expect(201);

    const withMember = await http.get(path).expect(200);
    expect(withMember.body).toMatchObject({
      updatedAt: organization?.updatedAt.toISOString(),
    });
    expect(withMember.body).not.toMatchObject({
      updatedAt: initialDate.toISOString(),
    });

    const renamed = await http
      .patch(path)
      .send({ name: 'Novo nome' })
      .expect(200);
    await http.get(path).expect(200, renamed.body);
    await http.delete(path).expect(200);
    await http.get(path).expect(404);
    expect(cache.set).toHaveBeenCalledTimes(3);
  });

  it.each(['/users', '/organizations'])(
    'queries %s on every list request',
    async (path) => {
      await http.get(path).expect(200);
      await http.get(path).expect(200);
      const repository = path === '/users' ? users : organizations;

      expect(repository.findAll).toHaveBeenCalledTimes(2);
      expect(cache.get).not.toHaveBeenCalled();
      expect(cache.set).not.toHaveBeenCalled();
    },
  );
});
