import { Inject, Injectable } from '@nestjs/common';
import type { AppEnv, NodeEnv } from './env.schema.js';

export const APP_ENV_TOKEN = Symbol('APP_ENV_TOKEN');

@Injectable()
export class AppConfigService {
  public constructor(@Inject(APP_ENV_TOKEN) private readonly env: AppEnv) {}

  public get nodeEnv(): NodeEnv {
    return this.env.NODE_ENV;
  }

  public get isDevelopment(): boolean {
    return this.env.NODE_ENV === 'development';
  }

  public get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  public get isTest(): boolean {
    return this.env.NODE_ENV === 'test';
  }

  public get port(): number {
    return this.env.PORT;
  }

  public get databaseUrl(): string {
    return this.env.DATABASE_URL;
  }

  public get dbSsl(): boolean {
    return this.env.DB_SSL;
  }

  public get dbPoolMax(): number {
    return this.env.DB_POOL_MAX;
  }

  public get corsOrigins(): readonly string[] {
    return this.env.CORS_ORIGINS;
  }

  public get trustProxy(): boolean | number {
    return this.env.TRUST_PROXY;
  }

  public get logLevel(): AppEnv['LOG_LEVEL'] {
    return this.env.LOG_LEVEL;
  }

  public get requestTimeoutMs(): number {
    return this.env.REQUEST_TIMEOUT_MS;
  }

  public get throttleDefault(): { readonly ttl: number; readonly limit: number } {
    return {
      ttl: this.env.THROTTLE_DEFAULT_TTL_MS,
      limit: this.env.THROTTLE_DEFAULT_LIMIT,
    };
  }

  public get throttlePublic(): { readonly ttl: number; readonly limit: number } {
    return {
      ttl: this.env.THROTTLE_PUBLIC_TTL_MS,
      limit: this.env.THROTTLE_PUBLIC_LIMIT,
    };
  }

  public get throttleAuth(): { readonly ttl: number; readonly limit: number } {
    return {
      ttl: this.env.THROTTLE_AUTH_TTL_MS,
      limit: this.env.THROTTLE_AUTH_LIMIT,
    };
  }

  public get jwtAccessSecret(): string {
    return this.env.JWT_ACCESS_SECRET;
  }

  public get jwtRefreshSecret(): string {
    return this.env.JWT_REFRESH_SECRET;
  }

  public get jwtIssuer(): string {
    return this.env.JWT_ISSUER;
  }

  public get jwtAudience(): string {
    return this.env.JWT_AUDIENCE;
  }

  public get jwtAccessTtlSeconds(): number | null {
    return this.isDevelopment ? null : this.env.JWT_ACCESS_TTL_SECONDS;
  }

  public get jwtRefreshTtlSeconds(): number {
    return this.env.JWT_REFRESH_TTL_SECONDS;
  }

  public get authPublicBaseUrl(): string {
    return this.env.AUTH_PUBLIC_BASE_URL;
  }

  public get authPasswordResetTtlSeconds(): number {
    return this.env.AUTH_PASSWORD_RESET_TTL_SECONDS;
  }

  public get authEmailVerificationTtlSeconds(): number {
    return this.env.AUTH_EMAIL_VERIFICATION_TTL_SECONDS;
  }

  public get authAdminInviteTtlSeconds(): number {
    return this.env.AUTH_ADMIN_INVITE_TTL_SECONDS;
  }

  public get mediaStorageProvider(): AppEnv['MEDIA_STORAGE_PROVIDER'] {
    return this.env.MEDIA_STORAGE_PROVIDER;
  }

  public get mediaBucket(): string {
    return this.env.MEDIA_S3_BUCKET;
  }

  public get mediaRegion(): string {
    return this.env.MEDIA_S3_REGION;
  }

  public get mediaPublicBaseUrl(): string {
    return this.env.MEDIA_PUBLIC_BASE_URL;
  }

  public get mediaUploadBaseUrl(): string {
    return this.env.MEDIA_UPLOAD_BASE_URL;
  }

  public get mediaPresignTtlSeconds(): number {
    return this.env.MEDIA_PRESIGN_TTL_SECONDS;
  }

  public get mediaMaxUploadBytes(): number {
    return this.env.MEDIA_MAX_UPLOAD_BYTES;
  }

  public get conditionsCacheTtlSeconds(): number {
    return this.env.CONDITIONS_CACHE_TTL_SECONDS;
  }

  public get conditionsSchedulerEnabled(): boolean {
    return this.env.CONDITIONS_SCHEDULER_ENABLED;
  }

  public get conditionsWeatherApiUrl(): string {
    return this.env.CONDITIONS_WEATHER_API_URL;
  }

  public get conditionsWeatherLatitude(): number {
    return this.env.CONDITIONS_WEATHER_LATITUDE;
  }

  public get conditionsWeatherLongitude(): number {
    return this.env.CONDITIONS_WEATHER_LONGITUDE;
  }

  public get conditionsSnowLatitude(): number {
    return this.env.CONDITIONS_SNOW_LATITUDE;
  }

  public get conditionsSnowLongitude(): number {
    return this.env.CONDITIONS_SNOW_LONGITUDE;
  }

  public get conditionsPrislopLatitude(): number {
    return this.env.CONDITIONS_PRISLOP_LATITUDE;
  }

  public get conditionsPrislopLongitude(): number {
    return this.env.CONDITIONS_PRISLOP_LONGITUDE;
  }

  public get conditionsWeatherTimeoutMs(): number {
    return this.env.CONDITIONS_WEATHER_TIMEOUT_MS;
  }

  public get mailProvider(): AppEnv['MAIL_PROVIDER'] {
    return this.env.MAIL_PROVIDER;
  }

  public get mailFromAddress(): string {
    return this.env.MAIL_FROM_ADDRESS;
  }

  public get newsletterPublicBaseUrl(): string {
    return this.env.NEWSLETTER_PUBLIC_BASE_URL;
  }

  public get newsletterConfirmTtlSeconds(): number {
    return this.env.NEWSLETTER_CONFIRM_TTL_SECONDS;
  }

  public get communityMonthlySmallAdLimit(): number {
    return this.env.COMMUNITY_MONTHLY_SMALL_AD_LIMIT;
  }

  public get billingEnabled(): boolean {
    return this.env.BILLING_ENABLED;
  }

  public get billingWebhooksEnabled(): boolean {
    return this.env.BILLING_WEBHOOKS_ENABLED;
  }

  public get billingDefaultProvider(): AppEnv['BILLING_DEFAULT_PROVIDER'] {
    return this.env.BILLING_DEFAULT_PROVIDER;
  }

  public get billingPublicBaseUrl(): string {
    return this.env.BILLING_PUBLIC_BASE_URL;
  }

  public get billingStripeWebhookSecret(): string {
    return this.env.BILLING_STRIPE_WEBHOOK_SECRET;
  }

  public get billingNetopiaWebhookSecret(): string {
    return this.env.BILLING_NETOPIA_WEBHOOK_SECRET;
  }

  public get billingEuPlatescWebhookSecret(): string {
    return this.env.BILLING_EUPLATESC_WEBHOOK_SECRET;
  }

  public get billingWebhookToleranceSeconds(): number {
    return this.env.BILLING_WEBHOOK_TOLERANCE_SECONDS;
  }

  public get billingSupplier(): {
    readonly legalName: string;
    readonly cui: string;
    readonly regCom: string;
    readonly address: string;
    readonly city: string;
    readonly county: string;
    readonly countryCode: string;
    readonly iban: string;
    readonly bankName: string;
    readonly email: string;
  } {
    return {
      legalName: this.env.BILLING_SUPPLIER_NAME,
      cui: this.env.BILLING_SUPPLIER_CUI,
      regCom: this.env.BILLING_SUPPLIER_REG_COM,
      address: this.env.BILLING_SUPPLIER_ADDRESS,
      city: this.env.BILLING_SUPPLIER_CITY,
      county: this.env.BILLING_SUPPLIER_COUNTY,
      countryCode: 'RO',
      iban: this.env.BILLING_SUPPLIER_IBAN,
      bankName: this.env.BILLING_SUPPLIER_BANK,
      email: this.env.BILLING_SUPPLIER_EMAIL,
    };
  }
}
