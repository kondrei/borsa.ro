import {
  PaymentProviderParamSchema,
  PaymentWebhookRequestSchema,
  type PaymentProviderParam,
  type PaymentWebhookRequest,
  type WebhookAckResponse,
} from '@borsa/shared';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import { BillingWebhooksService } from './billing-webhooks.service.js';
import { BillingFeatureGuard, RequireBillingFeature } from './guards/billing-feature.guard.js';

interface RequestWithRawBody extends RequestWithCorrelationId {
  readonly rawBody?: Buffer;
}

@ApiTags('billing webhooks')
@Controller('billing/webhooks')
@UseGuards(BillingFeatureGuard)
@RequireBillingFeature('webhooks')
export class BillingWebhooksController {
  public constructor(private readonly webhooksService: BillingWebhooksService) {}

  @Public()
  @Throttle({ default: { limit: 120, ttl: 60000 } })
  @Post(':provider')
  @HttpCode(HttpStatus.OK)
  public receiveWebhook(
    @Param({ schema: PaymentProviderParamSchema }) params: PaymentProviderParam,
    @Body({ schema: PaymentWebhookRequestSchema }) body: PaymentWebhookRequest,
    @Req() request: RequestWithRawBody,
  ): Promise<WebhookAckResponse> {
    const rawBody = request.rawBody ?? Buffer.from(JSON.stringify(body), 'utf8');
    return this.webhooksService.handleWebhook({
      provider: params.provider,
      payload: body,
      rawBody,
      headers: request.headers,
      correlationId: extractCorrelationId(request),
    });
  }
}
