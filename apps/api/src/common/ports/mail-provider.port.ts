export const MAIL_PROVIDER_PORT = Symbol('MAIL_PROVIDER_PORT');

export interface SendMailInput {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface SendMailResult {
  readonly messageId: string;
  readonly acceptedAt: Date;
}

export interface MailProviderPort {
  sendMail(input: SendMailInput): Promise<SendMailResult>;
}
