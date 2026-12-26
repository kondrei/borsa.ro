import { Injectable } from '@nestjs/common';
import type { SubscriberEntity } from './entities/subscriber.entity.js';
import type { NewsletterPreferenceResponse, SubscriberResponse } from './newsletter.dto.js';

@Injectable()
export class NewsletterMapper {
  public toSubscriberResponse(entity: SubscriberEntity): SubscriberResponse {
    const preferences: NewsletterPreferenceResponse[] = (entity.preferences ?? [])
      .map((pref) => ({
        topic: pref.topic,
        enabled: pref.enabled,
      }))
      .sort((a, b) => a.topic.localeCompare(b.topic));

    return {
      id: entity.id,
      email: entity.email,
      locale: entity.locale,
      status: entity.status,
      consentSource: entity.consentSource,
      consentGivenAt: entity.consentGivenAt.toISOString(),
      confirmedAt: entity.confirmedAt ? entity.confirmedAt.toISOString() : null,
      unsubscribedAt: entity.unsubscribedAt ? entity.unsubscribedAt.toISOString() : null,
      preferences,
      createdAt: entity.createdAt.toISOString(),
      updatedAt: entity.updatedAt.toISOString(),
    };
  }
}
