import {
  ConfirmNewsletterRequestSchema,
  NewsletterActionResponseSchema,
  SubscribeNewsletterRequestSchema,
  SubscriberResponseSchema,
  UnsubscribeNewsletterRequestSchema,
  UpdateNewsletterPreferencesRequestSchema,
  type ConfirmNewsletterRequest,
  type NewsletterActionResponse,
  type SubscribeNewsletterRequest,
  type SubscriberResponse,
  type UnsubscribeNewsletterRequest,
  type UpdateNewsletterPreferencesRequest,
} from '@borsa/shared';
import { apiFetch } from './client';

export async function subscribeToNewsletter(
  payload: SubscribeNewsletterRequest,
): Promise<NewsletterActionResponse> {
  const validated = SubscribeNewsletterRequestSchema.parse(payload);
  const result = await apiFetch<NewsletterActionResponse>('/api/v1/newsletter/subscribe', {
    method: 'POST',
    body: validated,
    cache: 'no-store',
    schema: NewsletterActionResponseSchema,
  });
  return result.data;
}

export async function confirmNewsletterSubscription(
  payload: ConfirmNewsletterRequest,
): Promise<NewsletterActionResponse> {
  const validated = ConfirmNewsletterRequestSchema.parse(payload);
  const result = await apiFetch<NewsletterActionResponse>('/api/v1/newsletter/confirm', {
    method: 'POST',
    body: validated,
    cache: 'no-store',
    schema: NewsletterActionResponseSchema,
  });
  return result.data;
}

export async function updateNewsletterPreferences(
  payload: UpdateNewsletterPreferencesRequest,
): Promise<SubscriberResponse> {
  const validated = UpdateNewsletterPreferencesRequestSchema.parse(payload);
  const result = await apiFetch<SubscriberResponse>('/api/v1/newsletter/preferences', {
    method: 'PATCH',
    body: validated,
    cache: 'no-store',
    schema: SubscriberResponseSchema,
  });
  return result.data;
}

export async function unsubscribeFromNewsletter(
  payload: UnsubscribeNewsletterRequest,
): Promise<NewsletterActionResponse> {
  const validated = UnsubscribeNewsletterRequestSchema.parse(payload);
  const result = await apiFetch<NewsletterActionResponse>('/api/v1/newsletter/unsubscribe', {
    method: 'POST',
    body: validated,
    cache: 'no-store',
    schema: NewsletterActionResponseSchema,
  });
  return result.data;
}
