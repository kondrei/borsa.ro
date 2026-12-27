import type { PaymentProvider } from '@borsa/shared';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  PAYMENT_GATEWAY_STRATEGIES,
  type PaymentGatewayPort,
} from '../../../common/ports/payment-gateway.port.js';

@Injectable()
export class PaymentGatewayRegistry {
  private readonly strategies = new Map<PaymentProvider, PaymentGatewayPort>();

  public constructor(
    @Inject(PAYMENT_GATEWAY_STRATEGIES)
    strategies: readonly PaymentGatewayPort[],
  ) {
    for (const strategy of strategies) {
      this.strategies.set(strategy.provider, strategy);
    }
  }

  public get(provider: PaymentProvider): PaymentGatewayPort {
    const strategy = this.strategies.get(provider);
    if (!strategy) {
      throw new BadRequestException(`Unsupported payment provider "${provider}".`);
    }
    return strategy;
  }

  public listProviders(): readonly PaymentProvider[] {
    return Array.from(this.strategies.keys());
  }
}
