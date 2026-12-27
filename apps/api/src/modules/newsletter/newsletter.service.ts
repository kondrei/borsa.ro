import { createHash, randomBytes } from 'node:crypto';
import {
  type ContentLocale,
  NEWSLETTER_TOPIC,
  type NewsletterTopic,
  SUBSCRIBER_STATUS,
} from '@borsa/shared';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  createPaginatedResult,
  type PaginatedResult,
} from '../../common/pagination/paginated-result.js';
import {
  MAIL_PROVIDER_PORT,
  type MailProviderPort,
} from '../../common/ports/mail-provider.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';
import type {
  ConfirmNewsletterRequest,
  ListSubscribersQuery,
  NewsletterActionResponse,
  SubscribeNewsletterRequest,
  SubscriberResponse,
  UpdateNewsletterPreferencesRequest,
} from './newsletter.dto.js';
import { NewsletterMapper } from './newsletter.mapper.js';
import { assertSubscriberStatusTransition } from './newsletter-state-machine.js';
import { SubscriberRepository } from './repositories/subscriber.repository.js';

const DEFAULT_TOPICS: readonly NewsletterTopic[] = [NEWSLETTER_TOPIC.WEEKLY_DIGEST];

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function generateOpaqueToken(): string {
  return randomBytes(32).toString('hex');
}

function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

function buildConfirmationEmail(params: {
  readonly locale: ContentLocale;
  readonly confirmUrl: string;
  readonly unsubscribeUrl: string;
}): { readonly subject: string; readonly text: string; readonly html: string } {
  if (params.locale === 'en') {
    return {
      subject: 'Confirm your Borșa.ro newsletter subscription',
      text: `Please confirm your subscription: ${params.confirmUrl}\n\nUnsubscribe anytime: ${params.unsubscribeUrl}`,
      html: `<p>Please confirm your Borșa.ro newsletter subscription:</p><p><a href="${params.confirmUrl}">Confirm subscription</a></p><p><a href="${params.unsubscribeUrl}">Unsubscribe</a></p>`,
    };
  }
  if (params.locale === 'it') {
    return {
      subject: 'Conferma la tua iscrizione alla newsletter Borșa.ro',
      text: `Conferma la tua iscrizione: ${params.confirmUrl}\n\nDisiscriviti: ${params.unsubscribeUrl}`,
      html: `<p>Conferma la tua iscrizione alla newsletter Borșa.ro:</p><p><a href="${params.confirmUrl}">Conferma iscrizione</a></p><p><a href="${params.unsubscribeUrl}">Disiscriviti</a></p>`,
    };
  }
  return {
    subject: 'Confirmă abonarea la newsletter-ul Borșa.ro',
    text: `Te rugăm să confirmi abonarea: ${params.confirmUrl}\n\nDezabonează-te oricând: ${params.unsubscribeUrl}`,
    html: `<p>Te rugăm să confirmi abonarea la newsletter-ul Borșa.ro:</p><p><a href="${params.confirmUrl}">Confirmă abonarea</a></p><p><a href="${params.unsubscribeUrl}">Dezabonare</a></p>`,
  };
}

@Injectable()
export class NewsletterService {
  public constructor(
    private readonly dataSource: DataSource,
    private readonly subscriberRepository: SubscriberRepository,
    private readonly newsletterMapper: NewsletterMapper,
    private readonly config: AppConfigService,
    @Inject(MAIL_PROVIDER_PORT)
    private readonly mailProvider: MailProviderPort,
  ) {}

  public async subscribe(input: SubscribeNewsletterRequest): Promise<NewsletterActionResponse> {
    const email = normalizeEmail(input.email);
    const topics = input.topics ?? DEFAULT_TOPICS;
    const now = new Date();
    const confirmToken = generateOpaqueToken();
    const unsubscribeToken = generateOpaqueToken();
    const confirmTokenHash = hashToken(confirmToken);
    const unsubscribeTokenHash = hashToken(unsubscribeToken);
    const confirmTokenExpiresAt = new Date(
      now.getTime() + this.config.newsletterConfirmTtlSeconds * 1000,
    );

    let shouldSendConfirmation = false;
    let effectiveLocale: ContentLocale = input.locale;

    await this.dataSource.transaction(async (manager) => {
      const existing = await this.subscriberRepository.findByEmail(email, manager);

      if (existing && existing.status === SUBSCRIBER_STATUS.CONFIRMED) {
        shouldSendConfirmation = false;
        return;
      }

      if (existing) {
        if (existing.status === SUBSCRIBER_STATUS.UNSUBSCRIBED) {
          assertSubscriberStatusTransition(existing.status, SUBSCRIBER_STATUS.PENDING_CONFIRMATION);
        }

        existing.locale = input.locale;
        existing.status = SUBSCRIBER_STATUS.PENDING_CONFIRMATION;
        existing.consentSource = input.consentSource;
        existing.consentGivenAt = now;
        existing.confirmedAt = null;
        existing.unsubscribedAt = null;
        existing.confirmTokenHash = confirmTokenHash;
        existing.confirmTokenExpiresAt = confirmTokenExpiresAt;
        existing.unsubscribeTokenHash = unsubscribeTokenHash;

        const saved = await this.subscriberRepository.saveSubscriber(existing, manager);
        await this.subscriberRepository.upsertPreferences(
          saved.id,
          topics.map((topic) => ({ topic, enabled: true })),
          manager,
        );
        effectiveLocale = saved.locale;
        shouldSendConfirmation = true;
        return;
      }

      const created = this.subscriberRepository.createSubscriber(
        {
          email,
          locale: input.locale,
          status: SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
          consentSource: input.consentSource,
          consentGivenAt: now,
          confirmedAt: null,
          unsubscribedAt: null,
          confirmTokenHash,
          confirmTokenExpiresAt,
          unsubscribeTokenHash,
        },
        manager,
      );

      const saved = await this.subscriberRepository.saveSubscriber(created, manager);
      await this.subscriberRepository.upsertPreferences(
        saved.id,
        topics.map((topic) => ({ topic, enabled: true })),
        manager,
      );
      effectiveLocale = saved.locale;
      shouldSendConfirmation = true;
    });

    if (!shouldSendConfirmation) {
      return {
        status: SUBSCRIBER_STATUS.CONFIRMED,
        message: 'Email address is already subscribed to the Borșa.ro newsletter.',
      };
    }

    const baseUrl = this.config.newsletterPublicBaseUrl.replace(/\/+$/, '');
    const confirmUrl = `${baseUrl}/newsletter/confirm?token=${encodeURIComponent(confirmToken)}`;
    const unsubscribeUrl = `${baseUrl}/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
    const content = buildConfirmationEmail({
      locale: effectiveLocale,
      confirmUrl,
      unsubscribeUrl,
    });

    await this.mailProvider.sendMail({
      to: email,
      subject: content.subject,
      text: content.text,
      html: content.html,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    });

    return {
      status: SUBSCRIBER_STATUS.PENDING_CONFIRMATION,
      message: 'Confirmation email dispatched. Please confirm your subscription.',
    };
  }

  public async confirm(input: ConfirmNewsletterRequest): Promise<NewsletterActionResponse> {
    const tokenHash = hashToken(input.token);
    const subscriber = await this.subscriberRepository.findByConfirmTokenHash(tokenHash);
    if (!subscriber) {
      throw new NotFoundException('Invalid or already used confirmation token');
    }

    assertSubscriberStatusTransition(subscriber.status, SUBSCRIBER_STATUS.CONFIRMED);

    const now = new Date();
    if (
      !subscriber.confirmTokenExpiresAt ||
      subscriber.confirmTokenExpiresAt.getTime() < now.getTime()
    ) {
      throw new BadRequestException('Confirmation token has expired');
    }

    const confirmedSubscriber = await this.dataSource.transaction(async (manager) => {
      const confirmed = await this.subscriberRepository.confirmPendingAtomically(
        subscriber.id,
        tokenHash,
        now,
        manager,
      );
      if (!confirmed) {
        throw new NotFoundException('Invalid or already used confirmation token');
      }

      const reloaded = await this.subscriberRepository.findById(subscriber.id, manager);
      return reloaded ?? subscriber;
    });

    return {
      status: SUBSCRIBER_STATUS.CONFIRMED,
      message: 'Newsletter subscription confirmed.',
      subscriber: this.newsletterMapper.toSubscriberResponse(confirmedSubscriber),
    };
  }

  public async unsubscribe(rawToken: string): Promise<NewsletterActionResponse> {
    const tokenHash = hashToken(rawToken);
    const subscriber = await this.subscriberRepository.findByUnsubscribeTokenHash(tokenHash);
    if (!subscriber) {
      throw new NotFoundException('Invalid unsubscribe token');
    }

    if (subscriber.status === SUBSCRIBER_STATUS.UNSUBSCRIBED) {
      return {
        status: SUBSCRIBER_STATUS.UNSUBSCRIBED,
        message: 'You are already unsubscribed from the Borșa.ro newsletter.',
        subscriber: this.newsletterMapper.toSubscriberResponse(subscriber),
      };
    }

    assertSubscriberStatusTransition(subscriber.status, SUBSCRIBER_STATUS.UNSUBSCRIBED);

    subscriber.status = SUBSCRIBER_STATUS.UNSUBSCRIBED;
    subscriber.unsubscribedAt = new Date();
    subscriber.confirmTokenHash = null;
    subscriber.confirmTokenExpiresAt = null;

    const saved = await this.subscriberRepository.saveSubscriber(subscriber);
    const reloaded = await this.subscriberRepository.findById(saved.id);

    return {
      status: SUBSCRIBER_STATUS.UNSUBSCRIBED,
      message: 'You have been unsubscribed from the Borșa.ro newsletter.',
      subscriber: this.newsletterMapper.toSubscriberResponse(reloaded ?? saved),
    };
  }

  public async updatePreferences(
    input: UpdateNewsletterPreferencesRequest,
  ): Promise<SubscriberResponse> {
    const tokenHash = hashToken(input.token);

    const updated = await this.dataSource.transaction(async (manager) => {
      const subscriber = await this.subscriberRepository.findByUnsubscribeTokenHash(
        tokenHash,
        manager,
      );
      if (!subscriber) {
        throw new NotFoundException('Invalid subscriber preference token');
      }

      if (subscriber.status === SUBSCRIBER_STATUS.UNSUBSCRIBED) {
        throw new ConflictException(
          'Cannot update preferences for an unsubscribed email address; please re-subscribe first',
        );
      }

      if (input.locale !== undefined) {
        subscriber.locale = input.locale;
        await this.subscriberRepository.saveSubscriber(subscriber, manager);
      }

      await this.subscriberRepository.upsertPreferences(subscriber.id, input.preferences, manager);

      const reloaded = await this.subscriberRepository.findById(subscriber.id, manager);
      return reloaded ?? subscriber;
    });

    return this.newsletterMapper.toSubscriberResponse(updated);
  }

  public async listSubscribers(
    query: ListSubscribersQuery,
  ): Promise<PaginatedResult<SubscriberResponse>> {
    const { items, total } = await this.subscriberRepository.findPaginated(query);
    const mapped = items.map((item) => this.newsletterMapper.toSubscriberResponse(item));
    return createPaginatedResult(mapped, total, {
      page: query.page,
      limit: query.limit,
    });
  }
}
