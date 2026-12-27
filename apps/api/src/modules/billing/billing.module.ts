import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  PAYMENT_GATEWAY_STRATEGIES,
  type PaymentGatewayPort,
} from '../../common/ports/payment-gateway.port.js';
import { AuthModule } from '../auth/auth.module.js';
import { BillingAdminController } from './billing-admin.controller.js';
import { BillingController } from './billing.controller.js';
import { BillingMapper } from './billing.mapper.js';
import { BillingService } from './billing.service.js';
import { BillingWebhooksController } from './billing-webhooks.controller.js';
import { BillingWebhooksService } from './billing-webhooks.service.js';
import { EFacturaMapper } from './efactura.mapper.js';
import { PaymentWebhookEventEntity } from './entities/payment-webhook-event.entity.js';
import { PlanEntity } from './entities/plan.entity.js';
import { SubscriptionEntity } from './entities/subscription.entity.js';
import { BillingFeatureGuard } from './guards/billing-feature.guard.js';
import { SubscriptionOwnershipPolicy } from './policies/subscription-ownership.policy.js';
import { PaymentWebhookEventRepository } from './repositories/payment-webhook-event.repository.js';
import { PlanRepository } from './repositories/plan.repository.js';
import { SubscriptionRepository } from './repositories/subscription.repository.js';
import { EuPlatescGatewayStrategy } from './strategies/euplatesc-gateway.strategy.js';
import { NetopiaGatewayStrategy } from './strategies/netopia-gateway.strategy.js';
import { PaymentGatewayRegistry } from './strategies/payment-gateway.registry.js';
import { StripeGatewayStrategy } from './strategies/stripe-gateway.strategy.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PlanEntity, SubscriptionEntity, PaymentWebhookEventEntity]),
    AuthModule,
  ],
  controllers: [BillingController, BillingWebhooksController, BillingAdminController],
  providers: [
    PlanRepository,
    SubscriptionRepository,
    PaymentWebhookEventRepository,
    BillingMapper,
    EFacturaMapper,
    BillingFeatureGuard,
    SubscriptionOwnershipPolicy,
    StripeGatewayStrategy,
    NetopiaGatewayStrategy,
    EuPlatescGatewayStrategy,
    {
      provide: PAYMENT_GATEWAY_STRATEGIES,
      useFactory: (
        stripe: StripeGatewayStrategy,
        netopia: NetopiaGatewayStrategy,
        euplatesc: EuPlatescGatewayStrategy,
      ): readonly PaymentGatewayPort[] => [stripe, netopia, euplatesc],
      inject: [StripeGatewayStrategy, NetopiaGatewayStrategy, EuPlatescGatewayStrategy],
    },
    PaymentGatewayRegistry,
    BillingService,
    BillingWebhooksService,
  ],
  exports: [BillingService, PaymentGatewayRegistry],
})
export class BillingModule {}
