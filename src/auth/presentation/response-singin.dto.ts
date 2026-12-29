import { User } from "../../users/domain/entities/user.entity.js";

export class ResponseSingInDto {
  constructor(
  private readonly id: string,
  private readonly username: string,
  private readonly systemRole: string,
  ){}
  
  from(user: User) : ResponseSingInDto{
    return new ResponseSingInDto(
      user.id,
      user.username,
      user.systemRole
    )
  }
}