import { IsEmail, IsNotEmpty } from "class-validator";

export class SingInDTO {
  @IsEmail()
  @IsNotEmpty()
  email: string;
  
  @IsNotEmpty()
  password: string;
}