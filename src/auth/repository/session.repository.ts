import { Session } from "inspector";
import { Repository } from "../../shared/domain/repository/repository.contract.js";

export interface SessionRepository extends Repository<Session>{
  findById(id: string) : string;
}