import type { ResponseSignInDto } from '../presentation/response-signin.dto.js';

export interface AuthStrategy<Credentials> {
  login(credentials: Credentials): Promise<ResponseSignInDto>;
}
