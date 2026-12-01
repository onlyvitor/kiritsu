import { IsEmail, IsNotEmpty, Length, Min } from 'class-validator';

export class CreateUserDto {
  @IsNotEmpty()
  @Length(30)
  username: string;

  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsNotEmpty()
  @Min(8)
  password: string;
}
