import type { User } from '../../domain/entities/user.entity.js';
import type { SystemRole } from '../../domain/entities/userRole.enum.js';

type UserResponseFields = Pick<
  User,
  'id' | 'username' | 'email' | 'systemRole'
> & {
  createdAt: Date | string;
  updatedAt: Date | string;
};

export class ResponseUserDTO {
  constructor(
    private readonly id: string,
    private readonly username: string,
    private readonly email: string,
    private readonly systemRole: SystemRole,
    private readonly createdAt: Date,
    private readonly updatedAt: Date,
  ) {}

  static from(user: UserResponseFields): ResponseUserDTO {
    return new ResponseUserDTO(
      user.id,
      user.username,
      user.email,
      user.systemRole,
      new Date(user.createdAt),
      new Date(user.updatedAt),
    );
  }

  static deserialize(this: void, value: string): ResponseUserDTO {
    return ResponseUserDTO.from(JSON.parse(value) as UserResponseFields);
  }
}
