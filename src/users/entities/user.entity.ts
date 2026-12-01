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
    if (!props.email) throw new Error('email is required');
    if (!props.username) throw new Error('username is required');
    if (props.username.length > 30) {
      throw new Error('username couldnt be more than 30 characters');
    }
    if (!props.organizationRole) {
      throw new Error('organizationRole is invalid');
    }
    if (!props.systemRole) {
      throw new Error('systemRole is invalid');
    }
    if (!props.passwordHash) throw new Error('passwordHash is required');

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
