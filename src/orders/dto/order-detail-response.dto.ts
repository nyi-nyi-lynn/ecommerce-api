import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../generated/prisma/client.js';

export class OrderDetailCustomerDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() email!: string;
  @ApiPropertyOptional({ nullable: true }) phone!: string | null;
}

export class OrderDetailShippingDto {
  @ApiProperty() name!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() address!: string;
}

export class OrderDetailItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty() productName!: string;
  @ApiPropertyOptional({ nullable: true }) sku!: string | null;
  @ApiPropertyOptional({ nullable: true }) slug!: string | null;
  @ApiPropertyOptional({ nullable: true }) imageUrl!: string | null;
  @ApiProperty({ type: String, example: '365000.00' }) unitPrice!: string;
  @ApiProperty() quantity!: number;
  @ApiProperty({ type: String, example: '365000.00' }) subtotal!: string;
}

export class OrderPaymentAttemptDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: PaymentMethod }) method!: PaymentMethod;
  @ApiProperty({ enum: PaymentStatus }) status!: PaymentStatus;
  @ApiProperty({ type: String, example: '365000.00' }) amount!: string;
  @ApiProperty() currency!: string;
  @ApiPropertyOptional({ nullable: true }) transactionReference!: string | null;
  @ApiPropertyOptional({ nullable: true }) proofUrl!: string | null;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' }) paidAt!: Date | null;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' }) submittedAt!: Date | null;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' }) reviewedAt!: Date | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ format: 'date-time' }) updatedAt!: Date;
}

export class OrderDetailPaymentDto {
  @ApiProperty({ enum: PaymentMethod }) method!: PaymentMethod;
  @ApiProperty({ enum: OrderPaymentStatus }) status!: OrderPaymentStatus;
  @ApiProperty({ type: String, example: '365000.00' }) amount!: string;
  @ApiPropertyOptional({ nullable: true }) transactionReference!: string | null;
  @ApiPropertyOptional({ nullable: true }) proofUrl!: string | null;
  @ApiPropertyOptional({ nullable: true, format: 'date-time' }) paidAt!: Date | null;
  @ApiProperty({ type: () => [OrderPaymentAttemptDto] }) attempts!: OrderPaymentAttemptDto[];
}

export class OrderDetailHistoryActorDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
}

export class OrderDetailHistoryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() eventType!: string;
  @ApiProperty({ enum: PaymentStatus }) status!: PaymentStatus;
  @ApiPropertyOptional({ enum: PaymentStatus, nullable: true }) previousStatus!: PaymentStatus | null;
  @ApiPropertyOptional({ nullable: true }) note!: string | null;
  @ApiPropertyOptional({ type: () => OrderDetailHistoryActorDto, nullable: true }) actor!: OrderDetailHistoryActorDto | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
}

export class OrderDetailSummaryDto {
  @ApiProperty({ type: String, example: '365000.00' }) subtotal!: string;
  @ApiProperty({ type: String, example: '365000.00' }) totalAmount!: string;
}

export class OrderDetailResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() orderNumber!: string;
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty({ enum: OrderStatus }) status!: OrderStatus;
  @ApiProperty({ enum: PaymentMethod }) paymentMethod!: PaymentMethod;
  @ApiProperty({ enum: OrderPaymentStatus }) paymentStatus!: OrderPaymentStatus;
  @ApiProperty({ type: () => OrderDetailCustomerDto }) customer!: OrderDetailCustomerDto;
  @ApiProperty({ type: () => OrderDetailShippingDto }) shipping!: OrderDetailShippingDto;
  @ApiProperty({ type: () => [OrderDetailItemDto] }) items!: OrderDetailItemDto[];
  @ApiProperty({ type: () => OrderDetailPaymentDto }) payment!: OrderDetailPaymentDto;
  @ApiProperty({ type: () => OrderDetailSummaryDto }) summary!: OrderDetailSummaryDto;
  @ApiProperty({ type: () => [OrderDetailHistoryDto] }) history!: OrderDetailHistoryDto[];
  @ApiPropertyOptional({ nullable: true }) note!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ format: 'date-time' }) updatedAt!: Date;
}

export const ORDER_DETAIL_RESPONSE_MODELS = [
  OrderDetailResponseDto,
  OrderDetailCustomerDto,
  OrderDetailShippingDto,
  OrderDetailItemDto,
  OrderDetailPaymentDto,
  OrderPaymentAttemptDto,
  OrderDetailSummaryDto,
  OrderDetailHistoryDto,
  OrderDetailHistoryActorDto,
];
