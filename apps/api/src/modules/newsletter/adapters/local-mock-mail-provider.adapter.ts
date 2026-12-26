import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type {
  MailProviderPort,
  SendMailInput,
  SendMailResult,
} from '../../../common/ports/mail-provider.port.js';
import { AppConfigService } from '../../../core/config/app-config.service.js';

export interface CapturedMailMessage extends SendMailInput {
  readonly from: string;
  readonly messageId: string;
  readonly acceptedAt: Date;
}

const MAX_CAPTURED_MESSAGES = 100;

@Injectable()
export class LocalMockMailProviderAdapter implements MailProviderPort {
  private readonly logger = new Logger(LocalMockMailProviderAdapter.name);
  private readonly captured: CapturedMailMessage[] = [];

  public constructor(private readonly config: AppConfigService) {}

  public async sendMail(input: SendMailInput): Promise<SendMailResult> {
    const messageId = `mock-${randomUUID()}@borsa.ro`;
    const acceptedAt = new Date();
    const record: CapturedMailMessage = {
      ...input,
      from: this.config.mailFromAddress,
      messageId,
      acceptedAt,
    };

    this.captured.push(record);
    if (this.captured.length > MAX_CAPTURED_MESSAGES) {
      this.captured.shift();
    }

    this.logger.log({
      event: 'mail.mock_dispatched',
      provider: this.config.mailProvider,
      messageId,
      to: input.to,
      subject: input.subject,
    });

    return { messageId, acceptedAt };
  }

  public getSentMessages(): readonly CapturedMailMessage[] {
    return [...this.captured];
  }

  public clearSentMessages(): void {
    this.captured.length = 0;
  }
}
