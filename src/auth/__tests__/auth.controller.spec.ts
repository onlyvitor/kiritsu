import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request, Response } from 'express';
import type { SessionData } from 'express-session';
import { AuthController } from '../auth.controller.js';
import { AuthService } from '../auth.service.js';
import { ResponseSignInDto } from '../presentation/response-signin.dto.js';

type SessionCallback = (error?: Error) => void;

function sessionMock(data: Pick<SessionData, 'userId' | 'role'> = {}) {
  return {
    ...data,
    regenerate: vi.fn((done: SessionCallback) => done()),
    save: vi.fn((done: SessionCallback) => done()),
    destroy: vi.fn((done: SessionCallback) => done()),
  };
}

describe('AuthController', () => {
  const credentials = { email: 'user@example.com', password: 'test-password' };
  const payload = new ResponseSignInDto('user-id', 'test-user', 'USER');
  const authService = { signin: vi.fn<AuthService['signin']>() };
  const clearCookie = vi.fn();
  const response = { clearCookie } as unknown as Response;
  let controller: AuthController;
  let session: ReturnType<typeof sessionMock>;
  let request: Request;

  beforeEach(async () => {
    authService.signin.mockReset().mockResolvedValue(payload);
    clearCookie.mockClear();
    session = sessionMock();
    request = { session } as unknown as Request;

    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();
    controller = module.get(AuthController);
  });

  describe('signin', () => {
    it('validates credentials and saves the user in the regenerated session', async () => {
      const regenerated = sessionMock();
      session.regenerate.mockImplementation((done) => {
        request.session = regenerated as unknown as Request['session'];
        done();
      });
      regenerated.save.mockImplementation((done) => {
        expect(regenerated.userId).toBe(payload.id);
        expect(regenerated.role).toBe(payload.systemRole);
        done();
      });

      await expect(controller.signin(credentials, request)).resolves.toBe(
        payload,
      );

      expect(authService.signin).toHaveBeenCalledExactlyOnceWith(credentials);
      expect(session.regenerate).toHaveBeenCalledOnce();
      expect(authService.signin).toHaveBeenCalledBefore(session.regenerate);
      expect(session.userId).toBeUndefined();
      expect(session.role).toBeUndefined();
      expect(session.save).not.toHaveBeenCalled();
      expect(regenerated.save).toHaveBeenCalledOnce();
    });

    it('leaves the current session intact when credentials are rejected', async () => {
      const error = new UnauthorizedException('Invalid credentials');
      session.userId = 'current-user-id';
      authService.signin.mockRejectedValue(error);

      await expect(controller.signin(credentials, request)).rejects.toBe(error);

      expect(session.userId).toBe('current-user-id');
      expect(session.regenerate).not.toHaveBeenCalled();
      expect(session.save).not.toHaveBeenCalled();
    });

    it('propagates a regeneration error before writing session data', async () => {
      const error = new Error('Could not regenerate the session');
      session.regenerate.mockImplementation((done) => done(error));

      await expect(controller.signin(credentials, request)).rejects.toBe(error);

      expect(session.userId).toBeUndefined();
      expect(session.role).toBeUndefined();
      expect(session.save).not.toHaveBeenCalled();
    });

    it('propagates a session save error instead of reporting a successful login', async () => {
      const error = new Error('Could not save the session');
      session.save.mockImplementation((done) => done(error));

      await expect(controller.signin(credentials, request)).rejects.toBe(error);
    });
  });

  describe('signout', () => {
    it('destroys the session and then clears the sid cookie', async () => {
      session.userId = payload.id;

      await expect(
        controller.signout(request, response),
      ).resolves.toBeUndefined();

      expect(session.destroy).toHaveBeenCalledOnce();
      expect(clearCookie).toHaveBeenCalledExactlyOnceWith('sid');
      expect(session.destroy).toHaveBeenCalledBefore(clearCookie);
    });

    it('propagates a destruction error before clearing the cookie', async () => {
      const error = new Error('Could not destroy the session');
      session.destroy.mockImplementation((done) => done(error));

      await expect(controller.signout(request, response)).rejects.toBe(error);

      expect(clearCookie).not.toHaveBeenCalled();
    });
  });
});
