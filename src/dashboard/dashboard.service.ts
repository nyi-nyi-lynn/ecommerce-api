import { BadRequestException, Injectable } from '@nestjs/common';
import {
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DashboardCustomersQueryDto,
  DashboardDateRangeQueryDto,
  DashboardOrdersQueryDto,
  DashboardOverviewQueryDto,
  DashboardProductsQueryDto,
  DashboardRecentOrdersQueryDto,
  DashboardSalesQueryDto,
  SalesPeriod,
} from './dto/dashboard-query.dto.js';

export const DEFAULT_LOW_STOCK_THRESHOLD = 5;
export const DEFAULT_DASHBOARD_LIMIT = 10;
export const DEFAULT_RANGE_DAYS = 30;
const MAX_RANGE_DAYS = 366;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Authoritative revenue filter:
 * - `Order.paymentStatus === PAID` (settled via manual approval or COD collection)
 * - `Order.status !== CANCELLED`
 * Aggregating directly on `Order.totalAmount` guarantees orders with multiple
 * `PaymentAttempt` records are never double-counted.
 */
export const REVENUE_ORDER_WHERE: Prisma.OrderWhereInput = {
  paymentStatus: OrderPaymentStatus.PAID,
  status: { not: OrderStatus.CANCELLED },
};

const ALL_ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
];

const ALL_PAYMENT_STATUSES: readonly PaymentStatus[] = [
  PaymentStatus.PENDING,
  PaymentStatus.UNDER_REVIEW,
  PaymentStatus.PAID,
  PaymentStatus.REJECTED,
  PaymentStatus.FAILED,
  PaymentStatus.CANCELLED,
];

const ALL_PAYMENT_METHODS: readonly PaymentMethod[] = [
  PaymentMethod.COD,
  PaymentMethod.MANUAL,
  PaymentMethod.GATEWAY,
];

type ResolvedDateRange = {
  start: Date;
  end: Date;
};

type SalesSeriesRow = {
  bucket: Date | string;
  revenue: Prisma.Decimal | string | number | null;
  paid_orders: bigint | number | string;
  total_orders: bigint | number | string;
};

function decimalToString(
  value: Prisma.Decimal | string | number | null | undefined,
): string {
  if (value === null || value === undefined) return '0.00';
  if (value instanceof Prisma.Decimal) return value.toFixed(2);
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}

function toSafeNumber(value: bigint | number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'bigint') return Number(value);
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(query: DashboardOverviewQueryDto = {}) {
    const lowStockThreshold =
      query.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;

    const [
      revenueAgg,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders,
      lowStockProducts,
      outOfStockProducts,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: REVENUE_ORDER_WHERE,
        _sum: { totalAmount: true },
      }),
      this.prisma.order.count(),
      this.prisma.user.count({
        where: { role: { name: 'CUSTOMER' } },
      }),
      this.prisma.product.count(),
      this.prisma.order.count({
        where: { status: OrderStatus.PENDING },
      }),
      this.prisma.product.count({
        where: {
          stock: {
            is: {
              quantity: { gt: 0, lte: lowStockThreshold },
            },
          },
        },
      }),
      this.prisma.product.count({
        where: {
          OR: [
            { stock: { is: null } },
            { stock: { is: { quantity: { lte: 0 } } } },
          ],
        },
      }),
    ]);

    return {
      totalRevenue: decimalToString(revenueAgg._sum.totalAmount),
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders,
      lowStockProducts,
      outOfStockProducts,
      lowStockThreshold,
    };
  }

  async getSalesAnalytics(query: DashboardSalesQueryDto = {}) {
    const period = query.period ?? SalesPeriod.DAILY;
    const range = this.resolveDateRange(query.startDate, query.endDate);
    const previousRange = this.computePreviousRange(range);

    const now = new Date();
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const weekStart = new Date(todayStart);
    const utcDay = weekStart.getUTCDay();
    const daysSinceMonday = utcDay === 0 ? 6 : utcDay - 1;
    weekStart.setUTCDate(weekStart.getUTCDate() - daysSinceMonday);
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );

    const [
      currentPaidAgg,
      currentTotalOrders,
      previousPaidAgg,
      dailyAgg,
      weeklyAgg,
      monthlyAgg,
      seriesRows,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: {
          ...REVENUE_ORDER_WHERE,
          createdAt: { gte: range.start, lte: range.end },
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      this.prisma.order.count({
        where: { createdAt: { gte: range.start, lte: range.end } },
      }),
      this.prisma.order.aggregate({
        where: {
          ...REVENUE_ORDER_WHERE,
          createdAt: { gte: previousRange.start, lte: previousRange.end },
        },
        _sum: { totalAmount: true },
        _count: { _all: true },
      }),
      this.prisma.order.aggregate({
        where: {
          ...REVENUE_ORDER_WHERE,
          createdAt: { gte: todayStart, lte: now },
        },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.aggregate({
        where: {
          ...REVENUE_ORDER_WHERE,
          createdAt: { gte: weekStart, lte: now },
        },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.aggregate({
        where: {
          ...REVENUE_ORDER_WHERE,
          createdAt: { gte: monthStart, lte: now },
        },
        _sum: { totalAmount: true },
      }),
      this.fetchSalesSeries(period, range),
    ]);

    const currentRevenue = new Prisma.Decimal(
      decimalToString(currentPaidAgg._sum.totalAmount),
    );
    const paidOrderCount = currentPaidAgg._count._all;
    const averageOrderValue =
      paidOrderCount > 0
        ? currentRevenue.div(paidOrderCount).toFixed(2)
        : '0.00';

    const previousRevenue = new Prisma.Decimal(
      decimalToString(previousPaidAgg._sum.totalAmount),
    );
    const revenueChangeAmount = currentRevenue.minus(previousRevenue);
    const revenueChangePercent = previousRevenue.gt(0)
      ? Number(revenueChangeAmount.div(previousRevenue).mul(100).toFixed(2))
      : currentRevenue.gt(0)
        ? 100
        : 0;

    return {
      period,
      range: {
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
      },
      summary: {
        totalRevenue: currentRevenue.toFixed(2),
        paidOrderCount,
        totalOrderCount: currentTotalOrders,
        averageOrderValue,
      },
      previousPeriod: {
        startDate: previousRange.start.toISOString(),
        endDate: previousRange.end.toISOString(),
        totalRevenue: previousRevenue.toFixed(2),
        paidOrderCount: previousPaidAgg._count._all,
        revenueChangeAmount: revenueChangeAmount.toFixed(2),
        revenueChangePercent,
      },
      highlights: {
        dailyRevenue: decimalToString(dailyAgg._sum.totalAmount),
        weeklyRevenue: decimalToString(weeklyAgg._sum.totalAmount),
        monthlyRevenue: decimalToString(monthlyAgg._sum.totalAmount),
      },
      series: seriesRows.map((row) => ({
        bucket:
          row.bucket instanceof Date
            ? row.bucket.toISOString()
            : new Date(row.bucket).toISOString(),
        revenue: decimalToString(row.revenue),
        paidOrders: toSafeNumber(row.paid_orders),
        totalOrders: toSafeNumber(row.total_orders),
      })),
    };
  }

  async getOrderAnalytics(query: DashboardOrdersQueryDto = {}) {
    const range = this.resolveDateRange(query.startDate, query.endDate);
    const recentLimit = query.recentLimit ?? DEFAULT_DASHBOARD_LIMIT;
    const dateWhere: Prisma.OrderWhereInput = {
      createdAt: { gte: range.start, lte: range.end },
    };

    const [groupedStatuses, rangeTotals, paidTotals, recentOrders] =
      await Promise.all([
        this.prisma.order.groupBy({
          by: ['status'],
          where: dateWhere,
          _count: { _all: true },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: dateWhere,
          _count: { _all: true },
          _sum: { totalAmount: true },
        }),
        this.prisma.order.aggregate({
          where: { ...dateWhere, ...REVENUE_ORDER_WHERE },
          _count: { _all: true },
          _sum: { totalAmount: true },
        }),
        this.queryRecentOrders(recentLimit, undefined, dateWhere),
      ]);

    const statusMap = new Map(
      groupedStatuses.map((row) => [
        row.status,
        {
          count: row._count._all,
          totalAmount: decimalToString(row._sum.totalAmount),
        },
      ]),
    );

    const byStatus = ALL_ORDER_STATUSES.map((status) => ({
      status,
      count: statusMap.get(status)?.count ?? 0,
      totalAmount: statusMap.get(status)?.totalAmount ?? '0.00',
    }));

    return {
      range: {
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
      },
      totals: {
        totalOrders: rangeTotals._count._all,
        totalOrderAmount: decimalToString(rangeTotals._sum.totalAmount),
        paidOrders: paidTotals._count._all,
        paidRevenue: decimalToString(paidTotals._sum.totalAmount),
      },
      byStatus,
      recentOrders,
    };
  }

  async getRecentOrders(query: DashboardRecentOrdersQueryDto = {}) {
    const limit = query.limit ?? DEFAULT_DASHBOARD_LIMIT;
    const items = await this.queryRecentOrders(limit, query.status);
    return { items, limit };
  }

  async getProductAnalytics(query: DashboardProductsQueryDto = {}) {
    const limit = query.limit ?? DEFAULT_DASHBOARD_LIMIT;
    const lowStockThreshold =
      query.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
    const range =
      query.startDate || query.endDate
        ? this.resolveDateRange(query.startDate, query.endDate)
        : undefined;

    const orderItemWhere: Prisma.OrderItemWhereInput = {
      order: {
        ...REVENUE_ORDER_WHERE,
        ...(range && { createdAt: { gte: range.start, lte: range.end } }),
      },
    };

    const [
      totalProducts,
      activeProducts,
      inactiveProducts,
      lowStockProducts,
      outOfStockProducts,
      bestSellingGroups,
      topRevenueGroups,
      categoryGroups,
    ] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.product.count({ where: { isActive: true } }),
      this.prisma.product.count({ where: { isActive: false } }),
      this.prisma.product.count({
        where: {
          stock: {
            is: {
              quantity: { gt: 0, lte: lowStockThreshold },
            },
          },
        },
      }),
      this.prisma.product.count({
        where: {
          OR: [
            { stock: { is: null } },
            { stock: { is: { quantity: { lte: 0 } } } },
          ],
        },
      }),
      this.prisma.orderItem.groupBy({
        by: ['productId'],
        where: orderItemWhere,
        _sum: { quantity: true, subtotal: true },
        orderBy: [{ _sum: { quantity: 'desc' } }, { productId: 'asc' }],
        take: limit,
      }),
      this.prisma.orderItem.groupBy({
        by: ['productId'],
        where: orderItemWhere,
        _sum: { quantity: true, subtotal: true },
        orderBy: [{ _sum: { subtotal: 'desc' } }, { productId: 'asc' }],
        take: limit,
      }),
      this.prisma.product.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
      }),
    ]);

    const productIds = [
      ...new Set([
        ...bestSellingGroups.map((g) => g.productId),
        ...topRevenueGroups.map((g) => g.productId),
      ]),
    ];
    const categoryIds = categoryGroups.map((g) => g.categoryId);

    const [products, categories] = await Promise.all([
      productIds.length > 0
        ? this.prisma.product.findMany({
            where: { id: { in: productIds } },
            select: {
              id: true,
              name: true,
              sku: true,
              slug: true,
              price: true,
              isActive: true,
              stock: { select: { quantity: true } },
            },
          })
        : Promise.resolve([]),
      categoryIds.length > 0
        ? this.prisma.category.findMany({
            where: { id: { in: categoryIds } },
            select: { id: true, name: true, slug: true },
          })
        : Promise.resolve([]),
    ]);

    const productMap = new Map(products.map((p) => [p.id, p]));
    const categoryMap = new Map(categories.map((c) => [c.id, c]));

    const mapProductRank = (
      groups: Array<{
        productId: string;
        _sum: { quantity: number | null; subtotal: Prisma.Decimal | null };
      }>,
    ) =>
      groups.map((group) => {
        const product = productMap.get(group.productId);
        return {
          productId: group.productId,
          name: product?.name ?? 'Unknown Product',
          sku: product?.sku ?? null,
          slug: product?.slug ?? null,
          price: product ? decimalToString(product.price) : '0.00',
          isActive: product?.isActive ?? false,
          stockQuantity: product?.stock?.quantity ?? 0,
          unitsSold: group._sum.quantity ?? 0,
          revenue: decimalToString(group._sum.subtotal),
        };
      });

    const byCategory = categoryGroups
      .map((group) => {
        const category = categoryMap.get(group.categoryId);
        return {
          categoryId: group.categoryId,
          categoryName: category?.name ?? 'Unknown Category',
          categorySlug: category?.slug ?? null,
          productCount: group._count._all,
        };
      })
      .sort(
        (a, b) =>
          b.productCount - a.productCount ||
          a.categoryName.localeCompare(b.categoryName),
      );

    return {
      ...(range && {
        range: {
          startDate: range.start.toISOString(),
          endDate: range.end.toISOString(),
        },
      }),
      summary: {
        totalProducts,
        activeProducts,
        inactiveProducts,
        lowStockProducts,
        outOfStockProducts,
        lowStockThreshold,
      },
      bestSellingProducts: mapProductRank(bestSellingGroups),
      topProductsByRevenue: mapProductRank(topRevenueGroups),
      byCategory,
    };
  }

  async getCustomerAnalytics(query: DashboardCustomersQueryDto = {}) {
    const range = this.resolveDateRange(query.startDate, query.endDate);
    const limit = query.limit ?? DEFAULT_DASHBOARD_LIMIT;

    const customerWhere: Prisma.UserWhereInput = {
      role: { name: 'CUSTOMER' },
    };

    const [totalCustomers, newCustomersInRange, recentCustomers, topGroups] =
      await Promise.all([
        this.prisma.user.count({ where: customerWhere }),
        this.prisma.user.count({
          where: {
            ...customerWhere,
            createdAt: { gte: range.start, lte: range.end },
          },
        }),
        this.prisma.user.findMany({
          where: customerWhere,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: limit,
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
            isActive: true,
            createdAt: true,
          },
        }),
        this.prisma.order.groupBy({
          by: ['userId'],
          where: {
            ...REVENUE_ORDER_WHERE,
            createdAt: { gte: range.start, lte: range.end },
            user: customerWhere,
          },
          _count: { _all: true },
          _sum: { totalAmount: true },
          orderBy: [
            { _sum: { totalAmount: 'desc' } },
            { _count: { userId: 'desc' } },
          ],
          take: limit,
        }),
      ]);

    const topUserIds = topGroups.map((g) => g.userId);
    const topUsers =
      topUserIds.length > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: topUserIds } },
            select: {
              id: true,
              name: true,
              email: true,
              status: true,
              createdAt: true,
            },
          })
        : [];
    const userMap = new Map(topUsers.map((u) => [u.id, u]));

    const topCustomers = topGroups.map((group) => {
      const customer = userMap.get(group.userId);
      return {
        userId: group.userId,
        name: customer?.name ?? 'Unknown Customer',
        email: customer?.email ?? null,
        status: customer?.status ?? null,
        orderCount: group._count._all,
        totalSpent: decimalToString(group._sum.totalAmount),
      };
    });

    return {
      range: {
        startDate: range.start.toISOString(),
        endDate: range.end.toISOString(),
      },
      totalCustomers,
      newCustomersInRange,
      recentCustomers,
      topCustomers,
    };
  }

  async getPaymentAnalytics(query: DashboardDateRangeQueryDto = {}) {
    const range =
      query.startDate || query.endDate
        ? this.resolveDateRange(query.startDate, query.endDate)
        : undefined;
    const attemptDateWhere: Prisma.PaymentAttemptWhereInput = range
      ? { createdAt: { gte: range.start, lte: range.end } }
      : {};
    const orderDateWhere: Prisma.OrderWhereInput = range
      ? { createdAt: { gte: range.start, lte: range.end } }
      : {};

    const [
      totalAttempts,
      pendingProofReviewCount,
      attemptsByStatus,
      attemptsByMethod,
      paidOrdersByMethod,
    ] = await Promise.all([
      this.prisma.paymentAttempt.count({ where: attemptDateWhere }),
      this.prisma.paymentAttempt.count({
        where: {
          ...attemptDateWhere,
          method: PaymentMethod.MANUAL,
          status: PaymentStatus.UNDER_REVIEW,
        },
      }),
      this.prisma.paymentAttempt.groupBy({
        by: ['status'],
        where: attemptDateWhere,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      this.prisma.paymentAttempt.groupBy({
        by: ['method'],
        where: attemptDateWhere,
        _count: { _all: true },
      }),
      this.prisma.order.groupBy({
        by: ['paymentMethod'],
        where: { ...orderDateWhere, ...REVENUE_ORDER_WHERE },
        _count: { _all: true },
        _sum: { totalAmount: true },
      }),
    ]);

    const statusMap = new Map(
      attemptsByStatus.map((row) => [
        row.status,
        {
          count: row._count._all,
          totalAmount: decimalToString(row._sum.amount),
        },
      ]),
    );

    const attemptMethodMap = new Map(
      attemptsByMethod.map((row) => [row.method, row._count._all]),
    );

    const paidOrderMethodMap = new Map(
      paidOrdersByMethod.map((row) => [
        row.paymentMethod,
        {
          paidOrderCount: row._count._all,
          paidRevenue: decimalToString(row._sum.totalAmount),
        },
      ]),
    );

    return {
      ...(range && {
        range: {
          startDate: range.start.toISOString(),
          endDate: range.end.toISOString(),
        },
      }),
      totalAttempts,
      pendingProofReviewCount,
      byStatus: ALL_PAYMENT_STATUSES.map((status) => ({
        status,
        count: statusMap.get(status)?.count ?? 0,
        totalAmount: statusMap.get(status)?.totalAmount ?? '0.00',
      })),
      byMethod: ALL_PAYMENT_METHODS.map((method) => ({
        method,
        attemptCount: attemptMethodMap.get(method) ?? 0,
        paidOrderCount: paidOrderMethodMap.get(method)?.paidOrderCount ?? 0,
        paidRevenue: paidOrderMethodMap.get(method)?.paidRevenue ?? '0.00',
      })),
    };
  }

  private async queryRecentOrders(
    limit: number,
    status?: OrderStatus,
    extraWhere?: Prisma.OrderWhereInput,
  ) {
    const orders = await this.prisma.order.findMany({
      where: {
        ...extraWhere,
        ...(status !== undefined && { status }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentMethod: true,
        paymentStatus: true,
        totalAmount: true,
        shippingName: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: { items: true },
        },
      },
    });

    return orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: decimalToString(order.totalAmount),
      shippingName: order.shippingName,
      customer: {
        id: order.user.id,
        name: order.user.name,
        email: order.user.email,
      },
      itemCount: order._count.items,
      createdAt: order.createdAt,
    }));
  }

  private async fetchSalesSeries(
    period: SalesPeriod,
    range: ResolvedDateRange,
  ): Promise<SalesSeriesRow[]> {
    const truncUnit =
      period === SalesPeriod.MONTHLY
        ? 'month'
        : period === SalesPeriod.WEEKLY
          ? 'week'
          : 'day';

    return this.prisma.$queryRaw<SalesSeriesRow[]>`
      SELECT
        date_trunc(${truncUnit}, "createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' AS bucket,
        COALESCE(
          SUM(
            CASE
              WHEN "paymentStatus" = 'PAID'::"OrderPaymentStatus"
               AND "status" <> 'CANCELLED'::"OrderStatus"
              THEN "totalAmount"
              ELSE 0
            END
          ),
          0
        ) AS revenue,
        COUNT(*) FILTER (
          WHERE "paymentStatus" = 'PAID'::"OrderPaymentStatus"
            AND "status" <> 'CANCELLED'::"OrderStatus"
        ) AS paid_orders,
        COUNT(*) AS total_orders
      FROM "Order"
      WHERE "createdAt" >= ${range.start}
        AND "createdAt" <= ${range.end}
      GROUP BY 1
      ORDER BY 1 ASC
    `;
  }

  resolveDateRange(startDate?: string, endDate?: string): ResolvedDateRange {
    const now = new Date();
    const end = endDate ? this.parseDateBound(endDate, 'end') : now;
    const start = startDate
      ? this.parseDateBound(startDate, 'start')
      : new Date(end.getTime() - DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);

    if (start.getTime() > end.getTime()) {
      throw new BadRequestException(
        'startDate must be earlier than or equal to endDate.',
      );
    }

    const diffDays = (end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000);
    if (diffDays > MAX_RANGE_DAYS) {
      throw new BadRequestException(
        `Date range cannot exceed ${MAX_RANGE_DAYS} days.`,
      );
    }

    return { start, end };
  }

  private parseDateBound(raw: string, bound: 'start' | 'end'): Date {
    const trimmed = raw.trim();
    const iso = DATE_ONLY_PATTERN.test(trimmed)
      ? `${trimmed}T${bound === 'start' ? '00:00:00.000Z' : '23:59:59.999Z'}`
      : trimmed;
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException(`Invalid ${bound}Date value.`);
    }
    return parsed;
  }

  private computePreviousRange(range: ResolvedDateRange): ResolvedDateRange {
    const durationMs = Math.max(1, range.end.getTime() - range.start.getTime());
    const prevEnd = new Date(range.start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - durationMs);
    return { start: prevStart, end: prevEnd };
  }
}
