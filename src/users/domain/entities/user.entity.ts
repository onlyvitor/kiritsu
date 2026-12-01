import { NotNullException } from '../exceptions/notNullParam.exception.js';
import { TooLongException } from '../exceptions/tooLong.exception.js';
import { OrganizationRole, SystemRole } from './userRole.enum.js';

type CreateUserProps = {
  email: string;
  username: string;
  organizationRole: OrganizationRole;
  systemRole: SystemRole;
  passwordHash: string;
};

export class User {
  // attributes
  constructor(
    private readonly email: string,
    private readonly username: string,
    private readonly organizationRole: OrganizationRole,
    private readonly systemRole: SystemRole,
    private readonly passwordHash: string,
    private readonly createdAt: Date,
    private readonly updatedAt: Date,
  ) {}

  static create(props: CreateUserProps): User {
    if (!props.email) throw new NotNullException('email is required');
    if (!props.username) throw new NotNullException('username is required');
    if (props.username.length > 30) {
      throw new TooLongException('username couldnt be more than 30 characters');
    }
    if (!props.organizationRole) {
      throw new NotNullException('organizationRole is invalid');
    }
    if (!props.systemRole) {
      throw new NotNullException('systemRole is invalid');
    }
    if (!props.passwordHash)
      throw new NotNullException('passwordHash is required');

    const now = new Date();

    return new User(
      props.email,
      props.username,
      OrganizationRole.MEMBER,
      SystemRole.USER,
      props.passwordHash,
      now,
      now,
    );
  }
}
