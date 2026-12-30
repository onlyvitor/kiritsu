import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import session from 'express-session';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { ResponseSignInDto } from '../src/auth/presentation/response-signin.dto.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(AuthService)
      .useValue({
        signin: vi
          .fn()
          .mockResolvedValue(
            new ResponseSignInDto('user-id', 'test-user', 'USER'),
          ),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(
      session({
        name: 'sid',
        secret: 'local-e2e-tests-only',
        resave: false,
        saveUninitialized: false,
      }),
    );
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('rotates the session on sign-in and invalidates it on sign-out', async () => {
    const http = request(app.getHttpServer());
    const credentials = {
      email: 'user@example.com',
      password: 'test-password',
    };

    await http.post('/auth/signout').expect(401);

    const first = await http.post('/auth/signin').send(credentials).expect(200);
    const [firstCookie] = first.get('Set-Cookie') ?? [];
    expect(firstCookie).toMatch(/^sid=/);
    const firstSid = firstCookie.split(';')[0];

    const second = await http
      .post('/auth/signin')
      .set('Cookie', firstSid)
      .send(credentials)
      .expect(200);
    const [secondCookie] = second.get('Set-Cookie') ?? [];
    expect(secondCookie).toMatch(/^sid=/);
    const secondSid = secondCookie.split(';')[0];

    expect(secondSid).not.toBe(firstSid);
    await http.post('/auth/signout').set('Cookie', firstSid).expect(401);

    const signout = await http
      .post('/auth/signout')
      .set('Cookie', secondSid)
      .expect(204);
    const [clearedCookie] = signout.get('Set-Cookie') ?? [];
    expect(clearedCookie).toMatch(/^sid=;/);
    await http.post('/auth/signout').set('Cookie', secondSid).expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
