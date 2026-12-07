import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { APP_FILTER, APP_INTERCEPTOR, Reflector } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../rbac/permissions.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GlobalExceptionFilter } from '../common/http/global-exception.filter.js';
import { ResponseInterceptor } from '../common/http/response.interceptor.js';
import { UserStatus } from '../generated/prisma/client.js';

describe('DashboardController HTTP & RBAC integration', () => {
  const ADMIN_ID = '00000000-0000-4000-8000-000000000010';
  const CUSTOMER_ID = '00000000-0000-4000-8000-000000000020';

  let app: INestApplication;
  let jwtService: JwtService;
  let dashboardService: Record<string, ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    dashboardService = {
      getOverview: vi.fn().mockResolvedValue({
        totalRevenue: '100000.00',
        totalOrders: 5,
        totalCustomers: 3,
        totalProducts: 10,
        pendingOrders: 1,
        lowStockProducts: 2,
        outOfStockProducts: 1,
        lowStockThreshold: 5,
      }),
      getSalesAnalytics: vi.fn().mockResolvedValue({
        period: 'daily',
        range: {
          startDate: '2026-11-01T00:00:00.000Z',
          endDate: '2026-11-30T23:59:59.999Z',
        },
        summary: {
          totalRevenue: '100000.00',
          paidOrderCount: 4,
          totalOrderCount: 5,
          averageOrderValue: '25000.00',
        },
        previousPeriod: {
          startDate: '2026-10-02T00:00:00.000Z',
          endDate: '2026-10-31T23:59:59.999Z',
          totalRevenue: '50000.00',
          paidOrderCount: 2,
          revenueChangeAmount: '50000.00',
          revenueChangePercent: 100,
        },
        highlights: {
          dailyRevenue: '10000.00',
          weeklyRevenue: '50000.00',
          monthlyRevenue: '100000.00',
        },
        series: [],
      }),
      getOrderAnalytics: vi.fn().mockResolvedValue({
        range: {
          startDate: '2026-11-01T00:00:00.000Z',
          endDate: '2026-11-30T23:59:59.999Z',
        },
        totals: {
          totalOrders: 5,
          totalOrderAmount: '120000.00',
          paidOrders: 4,
          paidRevenue: '100000.00',
        },
        byStatus: [],
        recentOrders: [],
      }),
      getRecentOrders: vi.fn().mockResolvedValue({ items: [], limit: 10 }),
      getProductAnalytics: vi.fn().mockResolvedValue({
        summary: {
          totalProducts: 10,
          activeProducts: 9,
          inactiveProducts: 1,
          lowStockProducts: 2,
          outOfStockProducts: 1,
          lowStockThreshold: 5,
        },
        bestSellingProducts: [],
        topProductsByRevenue: [],
        byCategory: [],
      }),
      getCustomerAnalytics: vi.fn().mockResolvedValue({
        range: {
          startDate: '2026-11-01T00:00:00.000Z',
          endDate: '2026-11-30T23:59:59.999Z',
        },
        totalCustomers: 3,
        newCustomersInRange: 1,
        recentCustomers: [],
        topCustomers: [],
      }),
      getPaymentAnalytics: vi.fn().mockResolvedValue({
        totalAttempts: 4,
        pendingProofReviewCount: 1,
        byStatus: [],
        byMethod: [],
      }),
    };

    const prismaMock = {
      user: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
          if (where.id === ADMIN_ID) {
            return {
              isActive: true,
              status: UserStatus.ACTIVE,
              role: {
                permissions: [
                  'order:read',
                  'payment:read',
                  'product:read',
                  'stock:read',
                  'user:read',
                ].map((code) => ({ permission: { code } })),
              },
            };
          }
          if (where.id === CUSTOMER_ID) {
            return {
              isActive: true,
              status: UserStatus.ACTIVE,
              role: {
                permissions: ['product:read', 'category:read'].map((code) => ({
                  permission: { code },
                })),
              },
            };
          }
          return null;
        }),
      },
    };

    const moduleRef = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'test-dashboard-jwt-secret',
          signOptions: { expiresIn: '1h' },
        }),
      ],
      controllers: [DashboardController],
      providers: [
        { provide: DashboardService, useValue: dashboardService },
        { provide: PrismaService, useValue: prismaMock },
        JwtAuthGuard,
        PermissionsGuard,
        Reflector,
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

    jwtService = moduleRef.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app.getHttpServer()).get(
      '/api/admin/dashboard/overview',
    );
    expect(res.status).toBe(401);
  });

  it('rejects non-admin customer access with 403 across dashboard endpoints', async () => {
    const customerToken = await jwtService.signAsync({
      sub: CUSTOMER_ID,
      email: 'customer@example.test',
      role: 'CUSTOMER',
    });

    const endpoints = [
      '/api/admin/dashboard/overview',
      '/api/admin/dashboard/sales',
      '/api/admin/dashboard/orders',
      '/api/admin/dashboard/products',
      '/api/admin/dashboard/customers',
      '/api/admin/dashboard/payments',
      '/api/admin/dashboard/recent-orders',
    ];

    for (const endpoint of endpoints) {
      const res = await request(app.getHttpServer())
        .get(endpoint)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    }
  });

  it('allows authorized admin access and wraps responses in the global envelope', async () => {
    const adminToken = await jwtService.signAsync({
      sub: ADMIN_ID,
      email: 'admin@example.test',
      role: 'ADMIN',
    });

    const overviewRes = await request(app.getHttpServer())
      .get('/api/admin/dashboard/overview?lowStockThreshold=10')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(overviewRes.status).toBe(200);
    expect(overviewRes.body.success).toBe(true);
    expect(overviewRes.body.data.totalRevenue).toBe('100000.00');
    expect(dashboardService.getOverview).toHaveBeenCalledWith({
      lowStockThreshold: 10,
    });

    const salesRes = await request(app.getHttpServer())
      .get(
        '/api/admin/dashboard/sales?startDate=2026-11-01&endDate=2026-11-30&period=weekly',
      )
      .set('Authorization', `Bearer ${adminToken}`);
    expect(salesRes.status).toBe(200);
    expect(dashboardService.getSalesAnalytics).toHaveBeenCalledWith({
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      period: 'weekly',
    });
  });

  it('validates query DTO parameters and rejects invalid values with 400', async () => {
    const adminToken = await jwtService.signAsync({
      sub: ADMIN_ID,
      email: 'admin@example.test',
      role: 'ADMIN',
    });

    const badPeriod = await request(app.getHttpServer())
      .get('/api/admin/dashboard/sales?period=yearly')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badPeriod.status).toBe(400);

    const badLimit = await request(app.getHttpServer())
      .get('/api/admin/dashboard/recent-orders?limit=999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badLimit.status).toBe(400);
  });
});
