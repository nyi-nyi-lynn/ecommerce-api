import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RequirePermissions } from '../rbac/permissions.decorator.js';
import { PermissionsGuard } from '../rbac/permissions.guard.js';
import {
  ApiDocumentEndpoint,
  DYNAMIC_RBAC_DESCRIPTION,
} from '../common/swagger/swagger.decorators.js';
import { DashboardService } from './dashboard.service.js';
import {
  DashboardCustomersQueryDto,
  DashboardDateRangeQueryDto,
  DashboardOrdersQueryDto,
  DashboardOverviewQueryDto,
  DashboardProductsQueryDto,
  DashboardRecentOrdersQueryDto,
  DashboardSalesQueryDto,
} from './dto/dashboard-query.dto.js';

@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiTags('Admin Dashboard')
@ApiBearerAuth()
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('overview')
  @RequirePermissions(
    'order:read',
    'payment:read',
    'product:read',
    'stock:read',
    'user:read',
  )
  @ApiDocumentEndpoint({
    summary: 'Get dashboard overview metrics',
    description: `Returns headline KPIs across revenue (paid, non-cancelled orders), orders, customers, products, and inventory health. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/overview',
    errors: [400, 401, 403, 500],
    successExample: {
      totalRevenue: '1250000.00',
      totalOrders: 42,
      totalCustomers: 18,
      totalProducts: 44,
      pendingOrders: 6,
      lowStockProducts: 5,
      outOfStockProducts: 3,
      lowStockThreshold: 5,
    },
  })
  getOverview(@Query() query: DashboardOverviewQueryDto) {
    return this.dashboard.getOverview(query);
  }

  @Get('sales')
  @RequirePermissions('order:read', 'payment:read')
  @ApiDocumentEndpoint({
    summary: 'Get sales analytics',
    description: `Returns paid revenue and order count time series (daily, weekly, or monthly in UTC), current day/week/month highlights, and previous-period comparison. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/sales',
    errors: [400, 401, 403, 500],
    successExample: {
      period: 'daily',
      range: {
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-11-30T23:59:59.999Z',
      },
      summary: {
        totalRevenue: '450000.00',
        paidOrderCount: 15,
        totalOrderCount: 20,
        averageOrderValue: '30000.00',
      },
      previousPeriod: {
        startDate: '2026-10-02T00:00:00.000Z',
        endDate: '2026-10-31T23:59:59.999Z',
        totalRevenue: '300000.00',
        paidOrderCount: 10,
        revenueChangeAmount: '150000.00',
        revenueChangePercent: 50,
      },
      highlights: {
        dailyRevenue: '45000.00',
        weeklyRevenue: '180000.00',
        monthlyRevenue: '450000.00',
      },
      series: [
        {
          bucket: '2026-11-01T00:00:00.000Z',
          revenue: '60000.00',
          paidOrders: 2,
          totalOrders: 3,
        },
      ],
    },
  })
  getSales(@Query() query: DashboardSalesQueryDto) {
    return this.dashboard.getSalesAnalytics(query);
  }

  @Get('orders')
  @RequirePermissions('order:read')
  @ApiDocumentEndpoint({
    summary: 'Get order analytics',
    description: `Returns order counts and totals grouped by OrderStatus along with recent orders within the selected date range. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/orders',
    errors: [400, 401, 403, 500],
    successExample: {
      range: {
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-11-30T23:59:59.999Z',
      },
      totals: {
        totalOrders: 20,
        totalOrderAmount: '520000.00',
        paidOrders: 15,
        paidRevenue: '450000.00',
      },
      byStatus: [
        { status: 'PENDING', count: 3, totalAmount: '50000.00' },
        { status: 'CONFIRMED', count: 2, totalAmount: '40000.00' },
        { status: 'PROCESSING', count: 2, totalAmount: '60000.00' },
        { status: 'SHIPPED', count: 3, totalAmount: '90000.00' },
        { status: 'DELIVERED', count: 8, totalAmount: '260000.00' },
        { status: 'CANCELLED', count: 2, totalAmount: '20000.00' },
      ],
      recentOrders: [],
    },
  })
  getOrders(@Query() query: DashboardOrdersQueryDto) {
    return this.dashboard.getOrderAnalytics(query);
  }

  @Get('recent-orders')
  @RequirePermissions('order:read')
  @ApiDocumentEndpoint({
    summary: 'Get recent orders',
    description: `Returns the latest orders with safe customer summary metadata, optionally filtered by status. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/recent-orders',
    errors: [400, 401, 403, 500],
    successExample: {
      limit: 10,
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          orderNumber: 'ORD-20261119-001',
          status: 'PENDING',
          paymentMethod: 'MANUAL',
          paymentStatus: 'PENDING',
          totalAmount: '35000.00',
          shippingName: 'Aye Aye',
          customer: {
            id: '660e8400-e29b-41d4-a716-446655440001',
            name: 'Aye Aye',
            email: 'ayeaye@example.com',
          },
          itemCount: 2,
          createdAt: '2026-11-19T10:00:00.000Z',
        },
      ],
    },
  })
  getRecentOrders(@Query() query: DashboardRecentOrdersQueryDto) {
    return this.dashboard.getRecentOrders(query);
  }

  @Get('products')
  @RequirePermissions('product:read', 'stock:read', 'order:read')
  @ApiDocumentEndpoint({
    summary: 'Get product analytics',
    description: `Returns active/inactive and stock health counts, best-selling products, top products by paid revenue, and product counts grouped by category. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/products',
    errors: [400, 401, 403, 500],
    successExample: {
      summary: {
        totalProducts: 44,
        activeProducts: 41,
        inactiveProducts: 3,
        lowStockProducts: 5,
        outOfStockProducts: 3,
        lowStockThreshold: 5,
      },
      bestSellingProducts: [
        {
          productId: '880e8400-e29b-41d4-a716-446655440003',
          name: 'Mechanical Keyboard',
          sku: 'KB-MECH-001',
          slug: 'mechanical-keyboard',
          price: '129000.00',
          isActive: true,
          stockQuantity: 12,
          unitsSold: 14,
          revenue: '1806000.00',
        },
      ],
      topProductsByRevenue: [],
      byCategory: [
        {
          categoryId: '770e8400-e29b-41d4-a716-446655440002',
          categoryName: 'Keyboards',
          categorySlug: 'keyboards',
          productCount: 8,
        },
      ],
    },
  })
  getProducts(@Query() query: DashboardProductsQueryDto) {
    return this.dashboard.getProductAnalytics(query);
  }

  @Get('customers')
  @RequirePermissions('user:read', 'order:read')
  @ApiDocumentEndpoint({
    summary: 'Get customer analytics',
    description: `Returns total customers, new customers in the selected date range, recent customers, and top customers by paid spending and order count. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/customers',
    errors: [400, 401, 403, 500],
    successExample: {
      range: {
        startDate: '2026-11-01T00:00:00.000Z',
        endDate: '2026-11-30T23:59:59.999Z',
      },
      totalCustomers: 18,
      newCustomersInRange: 5,
      recentCustomers: [
        {
          id: '660e8400-e29b-41d4-a716-446655440001',
          name: 'Aye Aye',
          email: 'ayeaye@example.com',
          status: 'ACTIVE',
          isActive: true,
          createdAt: '2026-11-15T08:00:00.000Z',
        },
      ],
      topCustomers: [
        {
          userId: '660e8400-e29b-41d4-a716-446655440001',
          name: 'Aye Aye',
          email: 'ayeaye@example.com',
          status: 'ACTIVE',
          orderCount: 4,
          totalSpent: '320000.00',
        },
      ],
    },
  })
  getCustomers(@Query() query: DashboardCustomersQueryDto) {
    return this.dashboard.getCustomerAnalytics(query);
  }

  @Get('payments')
  @RequirePermissions('payment:read')
  @ApiDocumentEndpoint({
    summary: 'Get payment analytics',
    description: `Returns payment attempt counts grouped by PaymentStatus, pending manual payment-proof review count, and payment method breakdown with deduplicated order revenue. ${DYNAMIC_RBAC_DESCRIPTION}`,
    path: '/api/admin/dashboard/payments',
    errors: [400, 401, 403, 500],
    successExample: {
      totalAttempts: 18,
      pendingProofReviewCount: 2,
      byStatus: [
        { status: 'PENDING', count: 1, totalAmount: '15000.00' },
        { status: 'UNDER_REVIEW', count: 2, totalAmount: '60000.00' },
        { status: 'PAID', count: 12, totalAmount: '420000.00' },
        { status: 'REJECTED', count: 2, totalAmount: '50000.00' },
        { status: 'FAILED', count: 0, totalAmount: '0.00' },
        { status: 'CANCELLED', count: 1, totalAmount: '20000.00' },
      ],
      byMethod: [
        {
          method: 'COD',
          attemptCount: 5,
          paidOrderCount: 5,
          paidRevenue: '150000.00',
        },
        {
          method: 'MANUAL',
          attemptCount: 13,
          paidOrderCount: 7,
          paidRevenue: '270000.00',
        },
        {
          method: 'GATEWAY',
          attemptCount: 0,
          paidOrderCount: 0,
          paidRevenue: '0.00',
        },
      ],
    },
  })
  getPayments(@Query() query: DashboardDateRangeQueryDto) {
    return this.dashboard.getPaymentAnalytics(query);
  }
}
