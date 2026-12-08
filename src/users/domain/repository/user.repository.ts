import { Repository } from '../../../shared/domain/repository.contract.js';
import { User } from '../entities/user.entity.js';

export interface UserRepository extends Repository<User> {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}
