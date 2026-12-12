import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates create and findAll to the service', async () => {
    const dto = {
      username: 'vitor',
      email: 'vitor@kiritsu.dev',
      password: 'super-secret-123',
    };

    await controller.create(dto);
    expect(service.create).toHaveBeenCalledWith(dto);

    await controller.findAll();
    expect(service.findAll).toHaveBeenCalledOnce();
  });

  it('passes the id through as a string, without numeric coercion', async () => {
    const id = '01900000-0000-7000-8000-000000000000';

    await controller.findOne(id);
    expect(service.findOne).toHaveBeenCalledWith(id);

    await controller.update(id, { username: 'novo' });
    expect(service.update).toHaveBeenCalledWith(id, { username: 'novo' });

    await controller.remove(id);
    expect(service.remove).toHaveBeenCalledWith(id);
  });
});
