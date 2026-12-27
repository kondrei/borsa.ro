import type { EFacturaParty, EFacturaPayloadResponse } from '@borsa/shared';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../core/config/app-config.service.js';
import type { PlanEntity } from './entities/plan.entity.js';
import type { SubscriptionEntity } from './entities/subscription.entity.js';

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

@Injectable()
export class EFacturaMapper {
  public constructor(private readonly config: AppConfigService) {}

  public toEFacturaPayload(
    subscription: SubscriptionEntity,
    plan: PlanEntity,
    customerFallback: { readonly displayName: string; readonly email: string },
  ): EFacturaPayloadResponse {
    const issueDate = subscription.currentPeriodStart ?? subscription.createdAt;
    const dueDate = new Date(issueDate.getTime() + 15 * 24 * 60 * 60 * 1000);
    const year = issueDate.getUTCFullYear();
    const invoiceNumber = `BRS-${year}-${String(subscription.id).padStart(6, '0')}`;

    const grossMinor = plan.amountMinor;
    const vatRateBps = plan.vatRateBps;
    const netMinor = Math.round((grossMinor * 10000) / (10000 + vatRateBps));
    const vatMinor = grossMinor - netMinor;
    const vatRatePercent = Number((vatRateBps / 100).toFixed(2));

    const supplierConfig = this.config.billingSupplier;
    const supplier: EFacturaParty = {
      legalName: supplierConfig.legalName,
      cui: supplierConfig.cui,
      regCom: supplierConfig.regCom,
      address: supplierConfig.address,
      city: supplierConfig.city,
      county: supplierConfig.county,
      countryCode: supplierConfig.countryCode,
      iban: supplierConfig.iban,
      bankName: supplierConfig.bankName,
      email: supplierConfig.email,
    };

    const details = subscription.billingDetails;
    const customer: EFacturaParty = details
      ? {
          legalName: details.legalName,
          cui: details.cui ?? null,
          regCom: details.regCom ?? null,
          address: details.address,
          city: details.city,
          county: details.county,
          countryCode: details.countryCode,
          email: details.email ?? customerFallback.email,
        }
      : {
          legalName: customerFallback.displayName,
          cui: null,
          regCom: null,
          address: 'N/A',
          city: 'Borsa',
          county: 'Maramures',
          countryCode: 'RO',
          email: customerFallback.email,
        };

    return {
      standard: 'RO_CIUS_UBL_2_1',
      invoiceNumber,
      issueDate: formatIsoDate(issueDate),
      dueDate: formatIsoDate(dueDate),
      currency: plan.currency,
      subscriptionId: subscription.id,
      provider: subscription.provider,
      supplier,
      customer,
      lines: [
        {
          lineNumber: 1,
          itemCode: plan.code,
          description: `${plan.name} (${plan.interval})`,
          quantity: 1,
          unitCode: 'C62',
          unitPriceNetMinor: netMinor,
          lineNetMinor: netMinor,
          vatRatePercent,
          vatAmountMinor: vatMinor,
          lineGrossMinor: grossMinor,
        },
      ],
      totals: {
        netMinor,
        vatMinor,
        grossMinor,
      },
    };
  }
}
