import { ROLE_GROUPS } from '@borsa/shared';
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/decorators/index.js';
import {
  type ConfirmNewsletterRequest,
  ConfirmNewsletterRequestSchema,
  type ListSubscribersQuery,
  ListSubscribersQuerySchema,
  type NewsletterActionResponse,
  type PaginatedResult,
  type SubscribeNewsletterRequest,
  SubscribeNewsletterRequestSchema,
  type SubscriberResponse,
  type UnsubscribeNewsletterQuery,
  UnsubscribeNewsletterQuerySchema,
  type UnsubscribeNewsletterRequest,
  UnsubscribeNewsletterRequestSchema,
  type UpdateNewsletterPreferencesRequest,
  UpdateNewsletterPreferencesRequestSchema,
} from './newsletter.dto.js';
import { NewsletterService } from './newsletter.service.js';

@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  public constructor(private readonly newsletterService: NewsletterService) {}

  @Public()
  @Post('subscribe')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Subscribe an email address with GDPR consent and double opt-in confirmation',
  })
  public subscribe(
    @Body({ schema: SubscribeNewsletterRequestSchema }) body: SubscribeNewsletterRequest,
  ): Promise<NewsletterActionResponse> {
    return this.newsletterService.subscribe(body);
  }

  @Public()
  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Confirm a pending newsletter subscription using the double opt-in token',
  })
  public confirm(
    @Body({ schema: ConfirmNewsletterRequestSchema }) body: ConfirmNewsletterRequest,
  ): Promise<NewsletterActionResponse> {
    return this.newsletterService.confirm(body);
  }

  @Public()
  @Post('unsubscribe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'One-click unsubscribe (RFC 8058 POST) using the subscriber unsubscribe token',
  })
  public unsubscribePost(
    @Body({ schema: UnsubscribeNewsletterRequestSchema }) body: UnsubscribeNewsletterRequest,
  ): Promise<NewsletterActionResponse> {
    return this.newsletterService.unsubscribe(body.token);
  }

  @Public()
  @Get('unsubscribe')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'One-click unsubscribe (email link GET) using the subscriber unsubscribe token',
  })
  public unsubscribeGet(
    @Query({ schema: UnsubscribeNewsletterQuerySchema }) query: UnsubscribeNewsletterQuery,
  ): Promise<NewsletterActionResponse> {
    return this.newsletterService.unsubscribe(query.token);
  }

  @Public()
  @Patch('preferences')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update subscriber topic preferences and locale using the subscriber token',
  })
  public updatePreferences(
    @Body({ schema: UpdateNewsletterPreferencesRequestSchema })
    body: UpdateNewsletterPreferencesRequest,
  ): Promise<SubscriberResponse> {
    return this.newsletterService.updatePreferences(body);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('subscribers')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List newsletter subscribers with status, topic, and locale filters (moderator/admin)',
  })
  public listSubscribers(
    @Query({ schema: ListSubscribersQuerySchema }) query: ListSubscribersQuery,
  ): Promise<PaginatedResult<SubscriberResponse>> {
    return this.newsletterService.listSubscribers(query);
  }
}
