import { Repository } from '../../../shared/domain/repository/repository.contract.js';
import { User } from '../entities/user.entity.js';

export const USER_REPOSITORY = Symbol('UserRepository');

export interface UserRepository extends Repository<User> {
  findAll(): Promise<User[]>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}
