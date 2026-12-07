import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import {
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  UserStatus,
} from '../generated/prisma/client.js';
import {
  DashboardService,
  REVENUE_ORDER_WHERE,
} from './dashboard.service.js';
import { SalesPeriod } from './dto/dashboard-query.dto.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('DashboardService', () => {
  let service: DashboardService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      order: {
        aggregate: vi.fn().mockResolvedValue({
          _sum: { totalAmount: null },
          _count: { _all: 0 },
        }),
        count: vi.fn().mockResolvedValue(0),
        groupBy: vi.fn().mockResolvedValue([]),
        findMany: vi.fn().mockResolvedValue([]),
      },
      orderItem: {
        groupBy: vi.fn().mockResolvedValue([]),
      },
      product: {
        count: vi.fn().mockResolvedValue(0),
        groupBy: vi.fn().mockResolvedValue([]),
        findMany: vi.fn().mockResolvedValue([]),
      },
      category: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      user: {
        count: vi.fn().mockResolvedValue(0),
        findMany: vi.fn().mockResolvedValue([]),
      },
      paymentAttempt: {
        count: vi.fn().mockResolvedValue(0),
        groupBy: vi.fn().mockResolvedValue([]),
      },
      $queryRaw: vi.fn().mockResolvedValue([]),
    };

    service = new DashboardService(prisma as unknown as PrismaService);
  });

  describe('Overview Metrics & Revenue Rules', () => {
    it('computes overview KPIs using only PAID non-CANCELLED orders for revenue', async () => {
      prisma.order.aggregate.mockResolvedValueOnce({
        _sum: { totalAmount: new Prisma.Decimal('450000.50') },
      });
      prisma.order.count
        .mockResolvedValueOnce(25) // totalOrders
        .mockResolvedValueOnce(4); // pendingOrders
      prisma.user.count.mockResolvedValueOnce(12);
      prisma.product.count
        .mockResolvedValueOnce(40) // totalProducts
        .mockResolvedValueOnce(6) // lowStockProducts
        .mockResolvedValueOnce(2); // outOfStockProducts

      const result = await service.getOverview({ lowStockThreshold: 5 });

      expect(result).toEqual({
        totalRevenue: '450000.50',
        totalOrders: 25,
        totalCustomers: 12,
        totalProducts: 40,
        pendingOrders: 4,
        lowStockProducts: 6,
        outOfStockProducts: 2,
        lowStockThreshold: 5,
      });

      expect(prisma.order.aggregate).toHaveBeenCalledWith({
        where: {
          paymentStatus: OrderPaymentStatus.PAID,
          status: { not: OrderStatus.CANCELLED },
        },
        _sum: { totalAmount: true },
      });
    });

    it('returns sensible zero values on an empty database', async () => {
      const overview = await service.getOverview();
      expect(overview).toEqual({
        totalRevenue: '0.00',
        totalOrders: 0,
        totalCustomers: 0,
        totalProducts: 0,
        pendingOrders: 0,
        lowStockProducts: 0,
        outOfStockProducts: 0,
        lowStockThreshold: 5,
      });

      const sales = await service.getSalesAnalytics({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      });
      expect(sales.summary).toEqual({
        totalRevenue: '0.00',
        paidOrderCount: 0,
        totalOrderCount: 0,
        averageOrderValue: '0.00',
      });
      expect(sales.series).toEqual([]);

      const products = await service.getProductAnalytics();
      expect(products.bestSellingProducts).toEqual([]);
      expect(products.topProductsByRevenue).toEqual([]);
      expect(products.byCategory).toEqual([]);

      const customers = await service.getCustomerAnalytics({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      });
      expect(customers.totalCustomers).toBe(0);
      expect(customers.recentCustomers).toEqual([]);
      expect(customers.topCustomers).toEqual([]);
    });
  });

  describe('Sales Analytics & Date Boundaries', () => {
    it('computes sales series, highlights, and previous-period comparison with UTC date-only bounds', async () => {
      prisma.order.aggregate
        .mockResolvedValueOnce({
          _sum: { totalAmount: new Prisma.Decimal('300000.00') },
          _count: { _all: 10 },
        }) // current period
        .mockResolvedValueOnce({
          _sum: { totalAmount: new Prisma.Decimal('200000.00') },
          _count: { _all: 8 },
        }) // previous period
        .mockResolvedValueOnce({
          _sum: { totalAmount: new Prisma.Decimal('30000.00') },
        }) // daily
        .mockResolvedValueOnce({
          _sum: { totalAmount: new Prisma.Decimal('120000.00') },
        }) // weekly
        .mockResolvedValueOnce({
          _sum: { totalAmount: new Prisma.Decimal('300000.00') },
        }); // monthly
      prisma.order.count.mockResolvedValueOnce(14);
      prisma.$queryRaw.mockResolvedValueOnce([
        {
          bucket: new Date('2026-11-01T00:00:00.000Z'),
          revenue: new Prisma.Decimal('150000.00'),
          paid_orders: 5n,
          total_orders: 7n,
        },
        {
          bucket: new Date('2026-11-02T00:00:00.000Z'),
          revenue: new Prisma.Decimal('150000.00'),
          paid_orders: 5n,
          total_orders: 7n,
        },
      ]);

      const result = await service.getSalesAnalytics({
        startDate: '2026-11-01',
        endDate: '2026-11-10',
        period: SalesPeriod.DAILY,
      });

      expect(result.range).toEqual({
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-11-10T23:59:59.999Z',
      });
      expect(result.summary).toEqual({
        totalRevenue: '300000.00',
        paidOrderCount: 10,
        totalOrderCount: 14,
        averageOrderValue: '30000.00',
      });
      expect(result.previousPeriod.revenueChangeAmount).toBe('100000.00');
      expect(result.previousPeriod.revenueChangePercent).toBe(50);
      expect(result.highlights).toEqual({
        dailyRevenue: '30000.00',
        weeklyRevenue: '120000.00',
        monthlyRevenue: '300000.00',
      });
      expect(result.series).toEqual([
        {
          bucket: '2026-11-01T00:00:00.000Z',
          revenue: '150000.00',
          paidOrders: 5,
          totalOrders: 7,
        },
        {
          bucket: '2026-11-02T00:00:00.000Z',
          revenue: '150000.00',
          paidOrders: 5,
          totalOrders: 7,
        },
      ]);
    });

    it('rejects inverted or oversized date ranges', () => {
      expect(() =>
        service.resolveDateRange('2026-12-10', '2026-12-01'),
      ).toThrow(BadRequestException);

      expect(() =>
        service.resolveDateRange('2025-01-01', '2026-12-31'),
      ).toThrow(BadRequestException);
    });
  });

  describe('Order Analytics', () => {
    it('returns all OrderStatus buckets with zero-fill and recent orders', async () => {
      prisma.order.groupBy.mockResolvedValueOnce([
        {
          status: OrderStatus.PENDING,
          _count: { _all: 3 },
          _sum: { totalAmount: new Prisma.Decimal('60000.00') },
        },
        {
          status: OrderStatus.DELIVERED,
          _count: { _all: 5 },
          _sum: { totalAmount: new Prisma.Decimal('250000.00') },
        },
        {
          status: OrderStatus.CANCELLED,
          _count: { _all: 2 },
          _sum: { totalAmount: new Prisma.Decimal('40000.00') },
        },
      ]);
      prisma.order.aggregate
        .mockResolvedValueOnce({
          _count: { _all: 10 },
          _sum: { totalAmount: new Prisma.Decimal('350000.00') },
        })
        .mockResolvedValueOnce({
          _count: { _all: 5 },
          _sum: { totalAmount: new Prisma.Decimal('250000.00') },
        });
      prisma.order.findMany.mockResolvedValueOnce([
        {
          id: 'ord-1',
          orderNumber: 'ORD-001',
          status: OrderStatus.DELIVERED,
          paymentMethod: PaymentMethod.COD,
          paymentStatus: OrderPaymentStatus.PAID,
          totalAmount: new Prisma.Decimal('50000.00'),
          shippingName: 'Aye Aye',
          createdAt: new Date('2026-11-10T10:00:00.000Z'),
          user: { id: 'u-1', name: 'Aye Aye', email: 'ayeaye@example.test' },
          _count: { items: 2 },
        },
      ]);

      const result = await service.getOrderAnalytics({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      });

      expect(result.totals).toEqual({
        totalOrders: 10,
        totalOrderAmount: '350000.00',
        paidOrders: 5,
        paidRevenue: '250000.00',
      });
      expect(result.byStatus).toHaveLength(6);
      expect(result.byStatus.find((s) => s.status === OrderStatus.SHIPPED)).toEqual({
        status: OrderStatus.SHIPPED,
        count: 0,
        totalAmount: '0.00',
      });
      expect(result.recentOrders).toHaveLength(1);
      expect(result.recentOrders[0].itemCount).toBe(2);
    });
  });

  describe('Product Analytics', () => {
    it('aggregates best-selling, top-revenue, stock health, and categories with batched queries', async () => {
      prisma.product.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(8) // active
        .mockResolvedValueOnce(2) // inactive
        .mockResolvedValueOnce(3) // lowStock
        .mockResolvedValueOnce(1); // outOfStock
      prisma.orderItem.groupBy
        .mockResolvedValueOnce([
          {
            productId: 'p-1',
            _sum: { quantity: 15, subtotal: new Prisma.Decimal('150000.00') },
          },
        ])
        .mockResolvedValueOnce([
          {
            productId: 'p-2',
            _sum: { quantity: 2, subtotal: new Prisma.Decimal('400000.00') },
          },
        ]);
      prisma.product.groupBy.mockResolvedValueOnce([
        { categoryId: 'c-1', _count: { _all: 6 } },
        { categoryId: 'c-2', _count: { _all: 4 } },
      ]);
      prisma.product.findMany.mockResolvedValueOnce([
        {
          id: 'p-1',
          name: 'USB Cable',
          sku: 'USB-1',
          slug: 'usb-cable',
          price: new Prisma.Decimal('10000.00'),
          isActive: true,
          stock: { quantity: 25 },
        },
        {
          id: 'p-2',
          name: 'Mechanical Keyboard',
          sku: 'KB-1',
          slug: 'mech-kb',
          price: new Prisma.Decimal('200000.00'),
          isActive: true,
          stock: { quantity: 3 },
        },
      ]);
      prisma.category.findMany.mockResolvedValueOnce([
        { id: 'c-1', name: 'Accessories', slug: 'accessories' },
        { id: 'c-2', name: 'Keyboards', slug: 'keyboards' },
      ]);

      const result = await service.getProductAnalytics({ limit: 5 });

      expect(result.summary).toEqual({
        totalProducts: 10,
        activeProducts: 8,
        inactiveProducts: 2,
        lowStockProducts: 3,
        outOfStockProducts: 1,
        lowStockThreshold: 5,
      });
      expect(result.bestSellingProducts[0]).toMatchObject({
        productId: 'p-1',
        unitsSold: 15,
        revenue: '150000.00',
      });
      expect(result.topProductsByRevenue[0]).toMatchObject({
        productId: 'p-2',
        unitsSold: 2,
        revenue: '400000.00',
      });
      // Batched single lookup for all product IDs across both rankings (no N+1)
      expect(prisma.product.findMany).toHaveBeenCalledTimes(1);
      expect(result.byCategory).toEqual([
        {
          categoryId: 'c-1',
          categoryName: 'Accessories',
          categorySlug: 'accessories',
          productCount: 6,
        },
        {
          categoryId: 'c-2',
          categoryName: 'Keyboards',
          categorySlug: 'keyboards',
          productCount: 4,
        },
      ]);
    });
  });

  describe('Customer Analytics', () => {
    it('returns customer totals, recent customers, and top spenders without exposing passwordHash', async () => {
      prisma.user.count
        .mockResolvedValueOnce(20)
        .mockResolvedValueOnce(4);
      prisma.user.findMany
        .mockResolvedValueOnce([
          {
            id: 'u-1',
            name: 'Aye Aye',
            email: 'ayeaye@example.test',
            status: UserStatus.ACTIVE,
            isActive: true,
            createdAt: new Date('2026-11-18T00:00:00.000Z'),
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'u-1',
            name: 'Aye Aye',
            email: 'ayeaye@example.test',
            status: UserStatus.ACTIVE,
            createdAt: new Date('2026-11-18T00:00:00.000Z'),
          },
        ]);
      prisma.order.groupBy.mockResolvedValueOnce([
        {
          userId: 'u-1',
          _count: { _all: 3 },
          _sum: { totalAmount: new Prisma.Decimal('210000.00') },
        },
      ]);

      const result = await service.getCustomerAnalytics({
        startDate: '2026-11-01',
        endDate: '2026-11-30',
      });

      expect(result.totalCustomers).toBe(20);
      expect(result.newCustomersInRange).toBe(4);
      expect(result.topCustomers).toEqual([
        {
          userId: 'u-1',
          name: 'Aye Aye',
          email: 'ayeaye@example.test',
          status: UserStatus.ACTIVE,
          orderCount: 3,
          totalSpent: '210000.00',
        },
      ]);
      expect(JSON.stringify(result)).not.toContain('passwordHash');
    });
  });

  describe('Payment Analytics & Multi-Attempt Revenue Deduplication', () => {
    it('counts multiple payment attempts accurately without duplicating order revenue', async () => {
      // Scenario: 1 MANUAL order of 100,000 had 2 REJECTED attempts + 1 PAID attempt (3 attempts total).
      // Revenue must be 100,000 (from Order), NOT summed across attempts!
      prisma.paymentAttempt.count
        .mockResolvedValueOnce(4) // totalAttempts
        .mockResolvedValueOnce(1); // pendingProofReviewCount (MANUAL + UNDER_REVIEW)
      prisma.paymentAttempt.groupBy
        .mockResolvedValueOnce([
          {
            status: PaymentStatus.REJECTED,
            _count: { _all: 2 },
            _sum: { amount: new Prisma.Decimal('200000.00') },
          },
          {
            status: PaymentStatus.PAID,
            _count: { _all: 1 },
            _sum: { amount: new Prisma.Decimal('100000.00') },
          },
          {
            status: PaymentStatus.UNDER_REVIEW,
            _count: { _all: 1 },
            _sum: { amount: new Prisma.Decimal('50000.00') },
          },
        ])
        .mockResolvedValueOnce([
          { method: PaymentMethod.MANUAL, _count: { _all: 4 } },
        ]);
      prisma.order.groupBy.mockResolvedValueOnce([
        {
          paymentMethod: PaymentMethod.MANUAL,
          _count: { _all: 1 },
          _sum: { totalAmount: new Prisma.Decimal('100000.00') },
        },
      ]);

      const result = await service.getPaymentAnalytics();

      expect(result.totalAttempts).toBe(4);
      expect(result.pendingProofReviewCount).toBe(1);
      expect(result.byStatus).toHaveLength(6);

      const manualMethod = result.byMethod.find(
        (m) => m.method === PaymentMethod.MANUAL,
      );
      expect(manualMethod).toEqual({
        method: PaymentMethod.MANUAL,
        attemptCount: 4,
        paidOrderCount: 1,
        paidRevenue: '100000.00',
      });

      // Verify order revenue breakdown uses REVENUE_ORDER_WHERE
      expect(prisma.order.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ['paymentMethod'],
          where: expect.objectContaining(REVENUE_ORDER_WHERE),
        }),
      );
    });
  });
});
