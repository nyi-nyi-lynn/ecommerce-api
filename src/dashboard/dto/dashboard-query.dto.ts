import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { OrderStatus } from '../../generated/prisma/client.js';

export enum SalesPeriod {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
}

export class DashboardOverviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  @ApiPropertyOptional({
    description:
      'Inclusive upper bound for positive stock quantity to be counted as low-stock.',
    default: 5,
    minimum: 1,
    maximum: 1000,
    example: 5,
  })
  lowStockThreshold?: number;
}

export class DashboardDateRangeQueryDto {
  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({
    description:
      'Inclusive start date in ISO-8601 format (UTC). Date-only strings default to 00:00:00.000Z.',
    example: '2026-11-01',
  })
  startDate?: string;

  @IsOptional()
  @IsDateString()
  @ApiPropertyOptional({
    description:
      'Inclusive end date in ISO-8601 format (UTC). Date-only strings default to 23:59:59.999Z.',
    example: '2026-11-30',
  })
  endDate?: string;
}

export class DashboardSalesQueryDto extends DashboardDateRangeQueryDto {
  @IsOptional()
  @IsEnum(SalesPeriod)
  @ApiPropertyOptional({
    description: 'Time-series aggregation granularity.',
    enum: SalesPeriod,
    default: SalesPeriod.DAILY,
    example: SalesPeriod.DAILY,
  })
  period?: SalesPeriod;
}

export class DashboardOrdersQueryDto extends DashboardDateRangeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @ApiPropertyOptional({
    description: 'Maximum number of recent orders to return.',
    default: 10,
    minimum: 1,
    maximum: 50,
    example: 10,
  })
  recentLimit?: number;
}

export class DashboardRecentOrdersQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @ApiPropertyOptional({
    description: 'Maximum number of recent orders to return.',
    default: 10,
    minimum: 1,
    maximum: 50,
    example: 10,
  })
  limit?: number;

  @IsOptional()
  @IsEnum(OrderStatus)
  @ApiPropertyOptional({
    description: 'Optional filter by order lifecycle status.',
    enum: OrderStatus,
    example: OrderStatus.PENDING,
  })
  status?: OrderStatus;
}

export class DashboardProductsQueryDto extends DashboardDateRangeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @ApiPropertyOptional({
    description: 'Maximum number of top products to return per ranking.',
    default: 10,
    minimum: 1,
    maximum: 50,
    example: 10,
  })
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  @ApiPropertyOptional({
    description:
      'Inclusive upper bound for positive stock quantity to be counted as low-stock.',
    default: 5,
    minimum: 1,
    maximum: 1000,
    example: 5,
  })
  lowStockThreshold?: number;
}

export class DashboardCustomersQueryDto extends DashboardDateRangeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @ApiPropertyOptional({
    description: 'Maximum number of recent and top customers to return.',
    default: 10,
    minimum: 1,
    maximum: 50,
    example: 10,
  })
  limit?: number;
}
