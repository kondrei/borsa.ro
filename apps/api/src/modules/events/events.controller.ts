import { ROLE_GROUPS, USER_ROLE } from '@borsa/shared';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CheckPolicies, CurrentUser, Public, Roles } from '../../common/decorators/index.js';
import {
  extractCorrelationId,
  type RequestWithCorrelationId,
} from '../../common/middleware/correlation-id.middleware.js';
import type { AuthenticatedUser } from '../../common/ports/user-read.port.js';
import {
  type CreateEventRequest,
  CreateEventRequestSchema,
  type DeleteEventResponse,
  type EventLocaleQuery,
  EventLocaleQuerySchema,
  type EventResponse,
  type IdParam,
  IdParamSchema,
  type ListEventsQuery,
  ListEventsQuerySchema,
  type ManageListEventsQuery,
  ManageListEventsQuerySchema,
  type PaginatedResult,
  type SlugParam,
  SlugParamSchema,
  type ThisWeekendEventsQuery,
  ThisWeekendEventsQuerySchema,
  type TransitionEventStatusRequest,
  TransitionEventStatusRequestSchema,
  type UpdateEventRequest,
  UpdateEventRequestSchema,
} from './events.dto.js';
import { EventsService } from './events.service.js';
import { EventOwnershipPolicy } from './policies/event-ownership.policy.js';

const EVENT_CREATOR_ROLES = [...ROLE_GROUPS.EDITORIAL, USER_ROLE.BUSINESS_OWNER] as const;

@ApiTags('events')
@Controller('events')
export class EventsController {
  public constructor(private readonly eventsService: EventsService) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'List published events with category, date-range, place, featured, and locale filters',
  })
  public listPublished(
    @Query({ schema: ListEventsQuerySchema }) query: ListEventsQuery,
  ): Promise<PaginatedResult<EventResponse>> {
    return this.eventsService.listPublished(query);
  }

  @Public()
  @Get('this-weekend')
  @ApiOperation({
    summary: 'List published events overlapping this weekend in Europe/Bucharest timezone',
  })
  public listThisWeekend(
    @Query({ schema: ThisWeekendEventsQuerySchema }) query: ThisWeekendEventsQuery,
  ): Promise<PaginatedResult<EventResponse>> {
    return this.eventsService.listThisWeekend(query);
  }

  @Public()
  @Get('by-slug/:slug')
  @ApiOperation({ summary: 'Get a published event by slug with locale fallback' })
  public getPublishedBySlug(
    @Param({ schema: SlugParamSchema }) params: SlugParam,
    @Query({ schema: EventLocaleQuerySchema }) query: EventLocaleQuery,
  ): Promise<EventResponse> {
    return this.eventsService.getPublishedBySlug(params.slug, query.locale);
  }

  @Roles(...ROLE_GROUPS.MODERATION)
  @Get('manage')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List all events across statuses with search and date-range filters (moderator/admin)',
  })
  public listManage(
    @Query({ schema: ManageListEventsQuerySchema }) query: ManageListEventsQuery,
  ): Promise<PaginatedResult<EventResponse>> {
    return this.eventsService.listAll(query);
  }

  @CheckPolicies(EventOwnershipPolicy)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get an event by ID (organizer or moderation access)' })
  public getById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Query({ schema: EventLocaleQuerySchema }) query: EventLocaleQuery,
  ): Promise<EventResponse> {
    return this.eventsService.getById(params.id, query.locale);
  }

  @Roles(...EVENT_CREATOR_ROLES)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new draft event with translations' })
  public create(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: CreateEventRequestSchema }) body: CreateEventRequest,
  ): Promise<EventResponse> {
    return this.eventsService.create(user, body);
  }

  @CheckPolicies(EventOwnershipPolicy)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update an event (organizer or moderation access)' })
  public update(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @Body({ schema: UpdateEventRequestSchema }) body: UpdateEventRequest,
  ): Promise<EventResponse> {
    return this.eventsService.update(params.id, body);
  }

  @CheckPolicies(EventOwnershipPolicy)
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Transition event status (draft -> published -> cancelled | archived)',
  })
  public transitionStatus(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: TransitionEventStatusRequestSchema }) body: TransitionEventStatusRequest,
    @Req() request: RequestWithCorrelationId,
  ): Promise<EventResponse> {
    return this.eventsService.transitionStatus(
      params.id,
      body,
      user,
      extractCorrelationId(request),
    );
  }

  @CheckPolicies(EventOwnershipPolicy)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-delete an event (organizer or moderation access)' })
  public deleteById(
    @Param({ schema: IdParamSchema }) params: IdParam,
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: RequestWithCorrelationId,
  ): Promise<DeleteEventResponse> {
    return this.eventsService.deleteById(params.id, user, extractCorrelationId(request));
  }
}
