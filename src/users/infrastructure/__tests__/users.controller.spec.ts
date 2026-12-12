import { Test, type TestingModule } from '@nestjs/testing';
import { UsersController } from '../users.controller.js';
import { UsersService } from '../users.service.js';

const userId = '01900000-0000-7000-8000-000000000000';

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

  describe('create', () => {
    it('delegates the body to the service and returns its result', async () => {
      const dto = {
        username: 'vitor',
        email: 'vitor@kiritsu.dev',
        password: 'super-secret-123',
      };
      const response = { id: userId };
      service.create.mockResolvedValue(response);

      await expect(controller.create(dto)).resolves.toBe(response);
      expect(service.create).toHaveBeenCalledWith(dto);
    });
  });

  describe('findAll', () => {
    it('delegates to the service and returns its result', async () => {
      const response = [{ id: userId }];
      service.findAll.mockResolvedValue(response);

      await expect(controller.findAll()).resolves.toBe(response);
      expect(service.findAll).toHaveBeenCalledOnce();
    });
  });

  describe('findOne', () => {
    it('passes the id through as a string, without numeric coercion', async () => {
      const response = { id: userId };
      service.findOne.mockResolvedValue(response);

      await expect(controller.findOne(userId)).resolves.toBe(response);
      expect(service.findOne).toHaveBeenCalledWith(userId);
    });
  });

  describe('update', () => {
    it('passes the id and body through and returns the service result', async () => {
      const dto = { username: 'novo' };
      const response = { id: userId, username: 'novo' };
      service.update.mockResolvedValue(response);

      await expect(controller.update(userId, dto)).resolves.toBe(response);
      expect(service.update).toHaveBeenCalledWith(userId, dto);
    });
  });

  describe('remove', () => {
    it('passes the id through and returns the service promise', async () => {
      service.remove.mockResolvedValue(undefined);

      await expect(controller.remove(userId)).resolves.toBeUndefined();
      expect(service.remove).toHaveBeenCalledWith(userId);
    });
  });
});
