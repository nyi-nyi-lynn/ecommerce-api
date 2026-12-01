import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { isUUID } from 'class-validator';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  OrderPaymentStatus,
  Prisma,
} from '../generated/prisma/client.js';
import {
  buildPaginatedResponse,
  resolvePaginationParams,
} from '../common/pagination/pagination.util.js';
import {
  isOpenAttemptStatus,
  ORDER_PAYMENT_STATUS,
  orderPaymentStatusAfterCancel,
} from '../payments/payment-status.rules.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { INTERACTIVE_TRANSACTION_OPTIONS } from '../prisma/prisma.transaction-options.js';
import { StockService } from '../stock/stock.service.js';
import { MailingService } from '../modules/mailing/mailing.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { CheckoutOrderDto } from './dto/checkout-order.dto.js';
import { QueryAdminOrdersDto, QueryOrdersDto } from './dto/query-orders.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';

const MAX_INT = 2_147_483_647;
const MAX_ORDER_TOTAL = new Prisma.Decimal('9999999999.99');

export const ORDER_CANCELLED_PAYMENT_EVENT = 'ORDER_CANCELLED';

const orderDetailSelect = {
  id: true,
  orderNumber: true,
  userId: true,
  totalAmount: true,
  status: true,
  paymentMethod: true,
  paymentStatus: true,
  shippingName: true,
  shippingPhone: true,
  shippingAddress: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  items: {
    select: {
      id: true,
      productId: true,
      productName: true,
      unitPrice: true,
      quantity: true,
      subtotal: true,
    },
  },
} satisfies Prisma.OrderSelect;

const orderFullDetailSelect = {
  id: true,
  orderNumber: true,
  userId: true,
  totalAmount: true,
  status: true,
  paymentMethod: true,
  paymentStatus: true,
  shippingName: true,
  shippingPhone: true,
  shippingAddress: true,
  note: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: { id: true, name: true, email: true, phone: true },
  },
  items: {
    select: {
      id: true,
      productId: true,
      productName: true,
      unitPrice: true,
      quantity: true,
      subtotal: true,
      product: { select: { sku: true, slug: true, imageUrl: true } },
    },
  },
  paymentAttempts: {
    orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
    select: {
      id: true,
      method: true,
      status: true,
      amount: true,
      currency: true,
      transactionReference: true,
      proofUrl: true,
      submittedAt: true,
      reviewedAt: true,
      paidAt: true,
      createdAt: true,
      updatedAt: true,
      events: {
        orderBy: [{ createdAt: 'asc' as const }, { id: 'asc' as const }],
        select: {
          id: true,
          eventType: true,
          previousStatus: true,
          newStatus: true,
          reason: true,
          createdAt: true,
          actor: { select: { id: true, name: true } },
        },
      },
    },
  },
} satisfies Prisma.OrderSelect;

type FullOrderDetail = Prisma.OrderGetPayload<{
  select: typeof orderFullDetailSelect;
}>;

const allowedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

type OrderLine = { productId: string; quantity: number };
type OrderShipping = Pick<
  CheckoutOrderDto,
  | 'shippingName'
  | 'shippingPhone'
  | 'shippingAddress'
  | 'note'
  | 'paymentMethod'
>;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stock: StockService,
    @Optional() private readonly mailing?: MailingService,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    this.validatePaymentMethod(dto.paymentMethod);
    const requested = dto.items ?? [];
    this.validateOrderLines(requested);

    const order = await this.prisma.$transaction(async (tx) => {
      return this.createOrderInTransaction(tx, userId, requested, dto);
    }, INTERACTIVE_TRANSACTION_OPTIONS);
    await this.notifyOrderCreated(order);
    return order;
  }

  async checkout(userId: string, dto: CheckoutOrderDto) {
    this.validatePaymentMethod(dto.paymentMethod);
    const order = await this.prisma.$transaction(async (tx) => {
      // Serialize checkout and Cart writes for this owner. The next statement
      // reads CartItems after any preceding checkout has committed.
      const carts = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "Cart" WHERE "userId" = ${userId}::uuid FOR UPDATE
      `;
      const cart = carts[0];
      if (!cart) throw new BadRequestException('Cart is empty.');

      const cartItems = await tx.cartItem.findMany({
        where: { cartId: cart.id },
        select: { productId: true, quantity: true },
        orderBy: { productId: 'asc' },
      });
      if (cartItems.length === 0) {
        throw new BadRequestException('Cart is empty.');
      }

      this.validateOrderLines(cartItems);
      const created = await this.createOrderInTransaction(
        tx,
        userId,
        cartItems,
        dto,
      );

      // Keep the Cart intact unless the Order and every stock movement succeed.
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return created;
    }, INTERACTIVE_TRANSACTION_OPTIONS);
    await this.notifyOrderCreated(order);
    return order;
  }

  private validatePaymentMethod(method?: PaymentMethod) {
    if (
      method !== undefined &&
      method !== PaymentMethod.COD &&
      method !== PaymentMethod.MANUAL
    ) {
      throw new BadRequestException('Unsupported payment method.');
    }
  }

  private validateOrderLines(requested: OrderLine[]) {
    if (requested.length < 1 || requested.length > 50) {
      throw new BadRequestException(
        'An order must contain between 1 and 50 items.',
      );
    }
    if (
      requested.some(
        (item) =>
          typeof item.productId !== 'string' ||
          !isUUID(item.productId) ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > MAX_INT,
      )
    ) {
      throw new BadRequestException(
        'Each item must have a valid product ID and positive integer quantity.',
      );
    }
    const productIds = requested.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new BadRequestException(
        'An order cannot contain duplicate product IDs.',
      );
    }
  }

  private async createOrderInTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
    requested: OrderLine[],
    dto: OrderShipping,
  ) {
    const productIds = requested.map((item) => item.productId);
    // Pricing policy: snapshot the active catalogue name and price read inside
    // this transaction; the persisted OrderItem snapshot remains authoritative.
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, name: true, price: true },
    });
    if (products.length !== productIds.length) {
      throw new UnprocessableEntityException(
        'One or more products are unavailable.',
      );
    }
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    const itemSnapshots = requested.map((item) => {
      const product = productById.get(item.productId)!;
      const unitPrice = new Prisma.Decimal(product.price.toString());
      const subtotal = unitPrice.mul(item.quantity);
      if (subtotal.gt(MAX_ORDER_TOTAL)) {
        throw new UnprocessableEntityException(
          'An item subtotal exceeds the supported order amount.',
        );
      }
      return {
        productId: product.id,
        productName: product.name,
        unitPrice,
        quantity: item.quantity,
        subtotal,
      };
    });
    const totalAmount = itemSnapshots.reduce(
      (total, item) => total.plus(item.subtotal),
      new Prisma.Decimal(0),
    );
    if (totalAmount.gt(MAX_ORDER_TOTAL)) {
      throw new UnprocessableEntityException(
        'The order total exceeds the supported amount.',
      );
    }

    const order = await tx.order.create({
      data: {
        orderNumber: `ORD-${randomUUID()}`,
        userId,
        totalAmount,
        status: OrderStatus.PENDING,
        paymentMethod: dto.paymentMethod ?? PaymentMethod.COD,
        paymentStatus: ORDER_PAYMENT_STATUS.UNPAID,
        shippingName: dto.shippingName.trim(),
        shippingPhone: dto.shippingPhone.trim(),
        shippingAddress: dto.shippingAddress.trim(),
        note: dto.note?.trim() || null,
        items: { create: itemSnapshots },
      },
      select: { id: true },
    });

    // Stable order prevents avoidable deadlocks when concurrent orders share products.
    for (const item of [...requested].sort((left, right) =>
      left.productId.localeCompare(right.productId),
    )) {
      await this.stock.consumeForOrder(
        tx,
        item.productId,
        item.quantity,
        userId,
        order.id,
      );
    }

    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      select: orderDetailSelect,
    });
  }

  async listMine(userId: string, query: QueryOrdersDto) {
    const { page, limit, skip } = resolvePaginationParams(query);
    const where: Prisma.OrderWhereInput = { userId };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: orderDetailSelect,
      }),
      this.prisma.order.count({ where }),
    ]);
    return buildPaginatedResponse(items, total, page, limit);
  }

  async findMine(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      select: orderFullDetailSelect,
    });
    if (!order) throw new NotFoundException('Order not found.');
    return this.toFullOrderDetail(order);
  }

  async listAll(query: QueryAdminOrdersDto) {
    const { page, limit, skip } = resolvePaginationParams(query);
    const where: Prisma.OrderWhereInput = {
      ...(query.status !== undefined && { status: query.status }),
    };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: orderDetailSelect,
      }),
      this.prisma.order.count({ where }),
    ]);
    return buildPaginatedResponse(items, total, page, limit);
  }

  async findById(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: orderFullDetailSelect,
    });
    if (!order) throw new NotFoundException('Order not found.');
    return this.toFullOrderDetail(order);
  }

  private toFullOrderDetail(order: FullOrderDetail) {
    const subtotal = order.items.reduce(
      (total, item) => total.plus(item.subtotal),
      new Prisma.Decimal(0),
    );
    const attempts = order.paymentAttempts;
    const latestAttempt = attempts[0];
    const paymentAttempts = attempts.map(({ events: _events, ...attempt }) => attempt);

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      userId: order.userId,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      customer: order.user,
      shipping: {
        name: order.shippingName,
        phone: order.shippingPhone,
        address: order.shippingAddress,
      },
      items: order.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        sku: item.product?.sku ?? null,
        slug: item.product?.slug ?? null,
        imageUrl: item.product?.imageUrl ?? null,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        subtotal: item.subtotal,
      })),
      payment: {
        method: order.paymentMethod,
        status: order.paymentStatus,
        amount: latestAttempt?.amount ?? order.totalAmount,
        transactionReference: latestAttempt?.transactionReference ?? null,
        proofUrl: latestAttempt?.proofUrl ?? null,
        paidAt: latestAttempt?.paidAt ?? null,
        attempts: paymentAttempts,
      },
      summary: {
        subtotal,
        totalAmount: order.totalAmount,
      },
      history: attempts
        .flatMap((attempt) => attempt.events)
        .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
        .map((event) => ({
          id: event.id,
          eventType: event.eventType,
          status: event.newStatus,
          previousStatus: event.previousStatus,
          note: event.reason ?? null,
          actor: event.actor,
          createdAt: event.createdAt,
        })),
      note: order.note,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  async cancelMine(userId: string, orderId: string) {
    const updatedOrder = await this.prisma.$transaction(
      async (tx) => {
        await this.lockOrder(tx, orderId, userId);
        const order = await tx.order.findFirst({
          where: { id: orderId, userId },
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            items: { select: { productId: true, quantity: true } },
          },
        });
        if (!order) throw new NotFoundException('Order not found.');
        if (order.status !== OrderStatus.PENDING) {
          throw new ConflictException(
            'Customers may cancel only pending orders.',
          );
        }
        await this.cancelAndRestore(tx, order, userId, {
          userId,
          status: OrderStatus.PENDING,
        });
        return tx.order.findUniqueOrThrow({
          where: { id: orderId },
          select: orderDetailSelect,
        });
      },
      {
        ...INTERACTIVE_TRANSACTION_OPTIONS,
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );

    await this.notifyOrderStatusUpdated(updatedOrder, OrderStatus.PENDING);
    return updatedOrder;
  }

  async updateStatus(
    orderId: string,
    dto: UpdateOrderStatusDto,
    actorId: string,
  ) {
    let previousStatus: OrderStatus | undefined;
    const updatedOrder = await this.prisma.$transaction(
      async (tx) => {
        await this.lockOrder(tx, orderId);
        const order = await tx.order.findUnique({
          where: { id: orderId },
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            items: { select: { productId: true, quantity: true } },
          },
        });
        if (!order) throw new NotFoundException('Order not found.');
        previousStatus = order.status;
        if (!allowedTransitions[order.status].includes(dto.status)) {
          throw new ConflictException(
            `Cannot transition an order from ${order.status} to ${dto.status}.`,
          );
        }

        if (dto.status === OrderStatus.CANCELLED) {
          await this.cancelAndRestore(tx, order, actorId, {
            status: order.status,
          });
        } else {
          const updated = await tx.order.updateMany({
            where: { id: orderId, status: order.status },
            data: { status: dto.status },
          });
          if (updated.count !== 1) {
            throw new ConflictException(
              'The order status changed concurrently. Reload and retry.',
            );
          }
        }

        return tx.order.findUniqueOrThrow({
          where: { id: orderId },
          select: orderDetailSelect,
        });
      },
      {
        ...INTERACTIVE_TRANSACTION_OPTIONS,
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );

    await this.notifyOrderStatusUpdated(updatedOrder, previousStatus);
    return updatedOrder;
  }

  private async lockOrder(
    tx: Prisma.TransactionClient,
    orderId: string,
    userId?: string,
  ) {
    // READ COMMITTED gives each query after FOR UPDATE a fresh snapshot, so a
    // waiter can observe the payment or order state committed by a concurrent transaction.
    const rows =
      userId === undefined
        ? await tx.$queryRaw<
            Array<{ id: string }>
          >`SELECT "id" FROM "Order" WHERE "id" = ${orderId}::uuid FOR UPDATE`
        : await tx.$queryRaw<
            Array<{ id: string }>
          >`SELECT "id" FROM "Order" WHERE "id" = ${orderId}::uuid AND "userId" = ${userId}::uuid FOR UPDATE`;
    if (!rows[0]) throw new NotFoundException('Order not found.');
  }

  private async cancelAndRestore(
    tx: Prisma.TransactionClient,
    order: {
      id: string;
      status: OrderStatus;
      paymentStatus: OrderPaymentStatus;
      items: Array<{ productId: string; quantity: number }>;
    },
    actorId: string,
    ownerFilter: {
      userId?: string;
      status: OrderStatus;
    },
  ) {
    const attempts = await tx.paymentAttempt.findMany({
      where: { orderId: order.id },
      select: { id: true, status: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    // One rule for every cancellation path: a settled payment blocks
    // cancellation, whether it is recorded on the Order or on an attempt.
    if (
      order.paymentStatus === ORDER_PAYMENT_STATUS.PAID ||
      attempts.some((attempt) => attempt.status === PaymentStatus.PAID)
    ) {
      throw new ConflictException(
        'Paid orders cannot be cancelled without refund support.',
      );
    }

    const updated = await tx.order.updateMany({
      where: {
        id: order.id,
        ...ownerFilter,
        paymentStatus: { not: ORDER_PAYMENT_STATUS.PAID },
      },
      data: {
        status: OrderStatus.CANCELLED,
        paymentStatus: orderPaymentStatusAfterCancel(order.paymentStatus),
      },
    });
    if (updated.count !== 1) {
      throw new ConflictException(
        'The order status changed concurrently. Reload and retry.',
      );
    }

    for (const attempt of attempts) {
      if (!isOpenAttemptStatus(attempt.status)) {
        continue;
      }
      const updatedAttempt = await tx.paymentAttempt.updateMany({
        where: {
          id: attempt.id,
          orderId: order.id,
          status: attempt.status,
        },
        data: {
          status: PaymentStatus.CANCELLED,
        },
      });
      if (updatedAttempt.count !== 1) {
        throw new ConflictException(
          'The payment attempt status changed concurrently. Reload and retry.',
        );
      }
      await tx.paymentEvent.create({
        data: {
          paymentAttemptId: attempt.id,
          eventType: ORDER_CANCELLED_PAYMENT_EVENT,
          previousStatus: attempt.status,
          newStatus: PaymentStatus.CANCELLED,
          actorId,
          reason: 'Order cancelled',
        },
      });
    }

    const items = [...order.items].sort((left, right) =>
      left.productId.localeCompare(right.productId),
    );
    for (const item of items) {
      await this.stock.restoreForOrder(
        tx,
        item.productId,
        item.quantity,
        actorId,
        order.id,
      );
    }
  }

  private async notifyOrderCreated(order: {
    id: string;
    orderNumber: string;
    userId: string;
    totalAmount: Prisma.Decimal | string | number;
    paymentMethod: PaymentMethod;
    shippingName: string;
    shippingPhone: string;
    shippingAddress: string;
    items: Array<{
      productName: string;
      quantity: number;
      unitPrice: Prisma.Decimal | string | number;
      subtotal: Prisma.Decimal | string | number;
    }>;
  }): Promise<void> {
    if (!this.mailing) return;
    try {
      const recipient = await this.findNotificationRecipient(order.userId);
      if (!recipient) return;
      await this.mailing.sendOrderConfirmation(
        recipient.email,
        {
          recipientName: recipient.name,
          orderNumber: order.orderNumber,
          totalAmount: String(order.totalAmount),
          paymentMethod: order.paymentMethod,
          shippingName: order.shippingName,
          shippingPhone: order.shippingPhone,
          shippingAddress: order.shippingAddress,
          items: order.items.map((item) => ({
            productName: item.productName,
            quantity: item.quantity,
            unitPrice: String(item.unitPrice),
            subtotal: String(item.subtotal),
          })),
          orderUrl: this.mailing.buildFrontendUrl(`/orders/${order.id}`),
        },
        `order:confirmed:${order.id}`,
      );
    } catch {
      this.logger.warn(
        `Order confirmation notification failed for order ${order.id}.`,
      );
    }
  }

  private async notifyOrderStatusUpdated(
    order: {
      id: string;
      orderNumber: string;
      userId: string;
      status: OrderStatus;
      totalAmount: Prisma.Decimal | string | number;
    },
    previousStatus?: OrderStatus,
  ): Promise<void> {
    if (!this.mailing) return;
    try {
      const recipient = await this.findNotificationRecipient(order.userId);
      if (!recipient) return;
      await this.mailing.sendOrderStatusUpdate(
        recipient.email,
        {
          recipientName: recipient.name,
          orderNumber: order.orderNumber,
          previousStatus,
          newStatus: order.status,
          totalAmount: String(order.totalAmount),
          orderUrl: this.mailing.buildFrontendUrl(`/orders/${order.id}`),
        },
        `order:status:${order.id}:${previousStatus ?? 'UNKNOWN'}:${order.status}`,
      );
    } catch {
      this.logger.warn(
        `Order status notification failed for order ${order.id}.`,
      );
    }
  }

  private async findNotificationRecipient(
    userId: string,
  ): Promise<{ email: string; name: string } | null> {
    if (!this.prisma.user?.findUnique) return null;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    });
    return user?.email ? { email: user.email, name: user.name } : null;
  }
}
