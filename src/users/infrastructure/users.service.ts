import { Inject, Injectable } from '@nestjs/common';
import { UserNotFoundException } from '../domain/exceptions/userNotFound.exception.js';
import { User } from '../domain/entities/user.entity.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../domain/password-hasher.js';
import {
  USER_REPOSITORY,
  type UserRepository,
} from '../domain/repository/user.repository.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ResponseUserDTO } from './dto/response-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { EmailAlreadyInUseException } from './exceptions/emailAlreadyInUse.exception.js';
import { InvalidUserIdException } from './exceptions/invalidUserId.exception.js';
import { UsersCachingProxy } from './users-caching.proxy.js';

const UUID_V7_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
    private readonly cache: UsersCachingProxy,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<ResponseUserDTO> {
    await this.ensureEmailIsFree(createUserDto.email);

    const user = await User.create(createUserDto, this.passwordHasher);

    const created = await this.userRepository.create(user);
    return ResponseUserDTO.from(created);
  }

  async findAll(): Promise<ResponseUserDTO[]> {
    const users = await this.userRepository.findAll();
    return users.map((user) => ResponseUserDTO.from(user));
  }

  async findOne(id: string): Promise<ResponseUserDTO> {
    this.assertValidId(id);
    return this.cache.findOne(id, async () => {
      const user = await this.getUserOrFail(id);
      return ResponseUserDTO.from(user);
    });
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<ResponseUserDTO> {
    this.assertValidId(id);
    const user = await this.getUserOrFail(id);

    if (
      updateUserDto.email !== undefined &&
      updateUserDto.email !== user.email
    ) {
      await this.ensureEmailIsFree(updateUserDto.email);
    }

    if (updateUserDto.email !== undefined) {
      user.changeEmail(updateUserDto.email);
    }
    if (updateUserDto.username !== undefined) {
      user.changeUsername(updateUserDto.username);
    }
    if (updateUserDto.password !== undefined) {
      await user.changePassword(updateUserDto.password, this.passwordHasher);
    }

    await this.userRepository.update(user);
    await this.cache.invalidate(user.id);
    return ResponseUserDTO.from(user);
  }

  async remove(id: string): Promise<void> {
    this.assertValidId(id);
    const user = await this.getUserOrFail(id);
    await this.userRepository.delete(user);
    await this.cache.invalidate(user.id);
  }

  private assertValidId(id: string): void {
    if (!UUID_V7_PATTERN.test(id)) {
      throw new InvalidUserIdException(id);
    }
  }

  private async getUserOrFail(id: string): Promise<User> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new UserNotFoundException(id);
    }
    return user;
  }

  private async ensureEmailIsFree(email: string): Promise<void> {
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new EmailAlreadyInUseException(email);
    }
  }
}
