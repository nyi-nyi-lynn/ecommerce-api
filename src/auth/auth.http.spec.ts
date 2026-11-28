import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import request from 'supertest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { CategoriesController } from '../categories/categories.controller.js';
import { CategoriesService } from '../categories/categories.service.js';
import { PermissionsGuard } from '../rbac/permissions.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { GlobalExceptionFilter } from '../common/http/global-exception.filter.js';
import { ResponseInterceptor } from '../common/http/response.interceptor.js';

vi.mock('bcrypt', () => ({
  hash: vi.fn().mockResolvedValue('hashed-password'),
  compare: vi.fn().mockResolvedValue(true),
}));

describe('Auth and Categories HTTP integration (isolated Prisma)', () => {
  const ROLE_ADMIN = '00000000-0000-4000-8000-000000000001';
  const ROLE_CUSTOMER = '00000000-0000-4000-8000-000000000002';
  const CUSTOMER_ID = '00000000-0000-4000-8000-000000000020';
  const ADMIN_ID = '00000000-0000-4000-8000-000000000010';
  const NEW_USER_ID = '00000000-0000-4000-8000-000000000030';
  const CATEGORY_1 = '00000000-0000-4000-8000-000000000001';
  const CATEGORY_2 = '00000000-0000-4000-8000-000000000002';

  let app: INestApplication;
  let prisma: any;
  let refreshRows: Map<string, any>;
  let assignedPermissions: Map<string, string[]>;
  const customer = {
    id: CUSTOMER_ID,
    name: 'HTTP Customer',
    email: 'customer@example.test',
    phone: null,
    passwordHash: 'hashed-password',
    roleId: ROLE_CUSTOMER,
    role: { name: 'CUSTOMER' },
    isActive: true,
    emailVerifiedAt: new Date('2025-01-03T00:00:00Z'),
    createdAt: new Date('2025-01-01T00:00:00Z'),
    updatedAt: new Date('2025-01-02T00:00:00Z'),
  };
  const admin = {
    ...customer,
    id: ADMIN_ID,
    name: 'HTTP Admin',
    email: 'admin@example.test',
    roleId: ROLE_ADMIN,
    role: { name: 'ADMIN' },
  };

  beforeEach(async () => {
    refreshRows = new Map();
    assignedPermissions = new Map([
      [ROLE_ADMIN, ['category:create', 'category:update', 'category:delete']],
      [ROLE_CUSTOMER, []],
    ]);
    customer.isActive = true;
    const findUser = (where: { id?: string; email?: string }) => {
      if (where.id === admin.id || where.email === admin.email) return admin;
      if (where.id === customer.id || where.email === customer.email)
        return customer;
      return null;
    };
    const refreshToken = {
      create: vi.fn(async ({ data }) => {
        refreshRows.set(data.id, {
          createdAt: new Date(),
          revokedAt: null,
          replacedByTokenId: null,
          ...data,
        });
        return data;
      }),
      findUnique: vi.fn(async ({ where, include }) => {
        const row = refreshRows.get(where.id);
        if (!row) return null;
        const selectedUser = [admin, customer].find(
          (candidate) => candidate.id === row.userId,
        );
        return include?.user ? { ...row, user: selectedUser } : { ...row };
      }),
      updateMany: vi.fn(async ({ where, data }) => {
        let count = 0;
        for (const row of refreshRows.values()) {
          const matches =
            (where.id === undefined || row.id === where.id) &&
            (where.userId === undefined || row.userId === where.userId) &&
            (where.familyId === undefined || row.familyId === where.familyId) &&
            (where.revokedAt === undefined ||
              row.revokedAt === where.revokedAt) &&
            (where.replacedByTokenId === undefined ||
              row.replacedByTokenId === where.replacedByTokenId) &&
            (where.expiresAt?.gt === undefined ||
              row.expiresAt > where.expiresAt.gt);
          if (matches) {
            Object.assign(row, data);
            count++;
          }
        }
        return { count };
      }),
    };
    const category = {
      findMany: vi
        .fn()
        .mockResolvedValue([
          { id: CATEGORY_1, name: 'Public', slug: 'public', isActive: true },
        ]),
      findFirst: vi.fn().mockResolvedValue({
        id: CATEGORY_1,
        name: 'Public',
        slug: 'public',
        isActive: true,
      }),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn(async ({ data }) => ({ id: CATEGORY_2, ...data })),
      update: vi.fn(async ({ where, data }) => ({ id: where.id, ...data })),
      delete: vi.fn(async ({ where }) => ({ id: where.id })),
    };
    prisma = {
      user: {
        findUnique: vi.fn(async ({ where, select, include }) => {
          const found = findUser(where);
          if (!found) return null;
          if (select?.role?.select?.permissions) {
            const permissions = (
              assignedPermissions.get(found.roleId) ?? []
            ).map((code) => ({ permission: { code } }));
            const selected = Object.fromEntries(
              Object.entries(select)
                .filter(([key, include]) => key !== 'role' && include === true)
                .map(([key]) => [key, (found as Record<string, unknown>)[key]]),
            );
            return {
              ...selected,
              role: {
                ...(select.role.select.name ? { name: found.role.name } : {}),
                permissions,
              },
            };
          }
          if (include?.role?.select?.permissions) {
            return {
              ...found,
              role: {
                name: found.role.name,
                permissions: (assignedPermissions.get(found.roleId) ?? []).map(
                  (code) => ({ permission: { code } }),
                ),
              },
            };
          }
          return found;
        }),
        create: vi.fn(async ({ data }) => ({
          id: NEW_USER_ID,
          name: data.name,
          email: data.email,
          phone: data.phone ?? null,
          role: { name: 'CUSTOMER' },
          createdAt: new Date(),
        })),
      },
      role: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ id: ROLE_CUSTOMER, name: 'CUSTOMER' }),
      },
      refreshToken,
      category,
      $transaction: vi.fn(async (callback) => {
        const snapshot = new Map(
          [...refreshRows].map(([key, value]) => [key, { ...value }]),
        );
        try {
          return await callback(prisma);
        } catch (error) {
          refreshRows = snapshot;
          throw error;
        }
      }),
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'isolated-test-secret',
          signOptions: { expiresIn: '15m' },
        }),
      ],
      controllers: [AuthController, CategoriesController],
      providers: [
        AuthService,
        CategoriesService,
        JwtAuthGuard,
        PermissionsGuard,
        Reflector,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: (key: string) =>
              key === 'JWT_REFRESH_TOKEN_TTL_SECONDS'
                ? 604800
                : 'isolated-test-secret',
          },
        },
        { provide: APP_FILTER, useClass: GlobalExceptionFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => app.close());

  async function login(email = customer.email) {
    return request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email, password: 'password123' });
  }

  it('keeps registration fields available under the response envelope', async () => {
    const registration = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'New Customer',
        email: 'new-customer@example.test',
        password: 'password123',
      })
      .expect(201);
    expect(registration.body.data).toMatchObject({
      user: {
        name: 'New Customer',
        role: 'CUSTOMER',
        emailVerifiedAt: null,
        isEmailVerified: false,
      },
      message: expect.stringContaining('verify your email'),
    });
    expect(registration.body.data).not.toHaveProperty('accessToken');
    expect(registration.body.data).not.toHaveProperty('refreshToken');
  });

  it('logs in, rotates over HTTP, rejects the old token, and logs out with 204', async () => {
    const loggedIn = await login();
    expect(loggedIn.status).toBe(201);
    expect(loggedIn.body.data).toMatchObject({
      user: { email: customer.email },
      permissions: [],
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });

    const refreshed = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: loggedIn.body.data.refreshToken });
    expect(refreshed.status, JSON.stringify(refreshed.body)).toBe(201);
    expect(refreshed.body.data.refreshToken).not.toBe(
      loggedIn.body.data.refreshToken,
    );
    expect(refreshed.body.data.accessToken).toEqual(expect.any(String));

    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: loggedIn.body.data.refreshToken })
      .expect(401);
    const logout = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(204);
    expect(logout.text).toBe('');
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401);
  });

  it('logs out one session family without revoking another device', async () => {
    const first = await login();
    const second = await login();
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .send({ refreshToken: first.body.data.refreshToken })
      .expect(204);
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: second.body.data.refreshToken })
      .expect(201);
  });

  it('rejects malformed refresh tokens and preserves bearer /me authentication', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .send({ refreshToken: 'malformed' })
      .expect(401);
    const loggedIn = await login();
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.data.accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data.user.email).toBe(customer.email);
        expect(body.data.user.roleId).toBe(ROLE_CUSTOMER);
        expect(body.data.permissions).toEqual([]);
        expect(body.data.user).not.toHaveProperty('passwordHash');
      });

    const jwtService = app.get(JwtService);
    prisma.user.findUnique.mockClear();
    for (const invalidPayload of [
      { sub: 20, email: customer.email, role: 'CUSTOMER' },
      { email: customer.email, role: 'CUSTOMER' },
      { sub: 'not-a-uuid', email: customer.email, role: 'CUSTOMER' },
      { sub: { id: CUSTOMER_ID }, email: customer.email, role: 'CUSTOMER' },
    ]) {
      const invalidToken = await jwtService.signAsync(invalidPayload);
      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${invalidToken}`)
        .expect(401);
    }
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('returns login permissions from current RolePermission assignments', async () => {
    assignedPermissions.set(ROLE_CUSTOMER, ['order:read', 'cart:read']);

    const loggedIn = await login();

    expect(loggedIn.body.data.permissions).toEqual(['cart:read', 'order:read']);
    expect(loggedIn.body.data.user.role).toBe('CUSTOMER');
    expect(loggedIn.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('reflects permission changes on /me without trusting JWT role or permissions', async () => {
    assignedPermissions.set(ROLE_CUSTOMER, ['order:read']);
    const loggedIn = await login();
    assignedPermissions.set(ROLE_CUSTOMER, ['cart:read']);

    const current = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.data.accessToken}`)
      .expect(200);

    expect(current.body.data.permissions).toEqual(['cart:read']);
    expect(current.body.data.permissions).not.toContain('order:read');
  });

  it('rejects inactive and missing users on /me even with a valid access token', async () => {
    const loggedIn = await login();
    customer.isActive = false;
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.data.accessToken}`)
      .expect(401);
    customer.isActive = true;

    const missingUserToken = await app.get(JwtService).signAsync({
      sub: '00000000-0000-4000-8000-000000000099',
      email: 'missing@example.test',
      role: 'CUSTOMER',
    });
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${missingUserToken}`)
      .expect(401);
  });

  it('keeps category reads public and protects writes with database permissions', async () => {
    await request(app.getHttpServer()).get('/api/categories').expect(200);
    await request(app.getHttpServer())
      .post('/api/categories')
      .send({ name: 'HTTP Category', slug: 'http-category' })
      .expect(401);

    const customerLogin = await login();
    await request(app.getHttpServer())
      .post('/api/categories')
      .set('Authorization', `Bearer ${customerLogin.body.data.accessToken}`)
      .send({ name: 'HTTP Category', slug: 'http-category' })
      .expect(403);

    const adminLogin = await login(admin.email);
    await request(app.getHttpServer())
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminLogin.body.data.accessToken}`)
      .send({ name: 'HTTP Category', slug: 'http-category' })
      .expect(201);
    expect(prisma.category.create).toHaveBeenCalledTimes(1);
  });
});
