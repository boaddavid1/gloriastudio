import nodemailer, { Transporter, TransportOptions } from 'nodemailer';
import { env } from '../config/env';

function isConfiguredValue(val?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !lower.startsWith('your_') && !lower.includes('placeholder');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailDeliveryResult {
  sent: boolean;
  provider: 'resend' | 'smtp' | 'none';
}

export class EmailService {
  private smtpTransporter: Transporter | null = null;

  public isResendConfigured(): boolean {
    return isConfiguredValue(env.RESEND_API_KEY);
  }

  public isSmtpConfigured(): boolean {
    return Boolean(
      isConfiguredValue(env.SMTP_HOST) &&
        isConfiguredValue(env.SMTP_USER) &&
        isConfiguredValue(env.SMTP_PASS)
    );
  }

  public isConfigured(): boolean {
    return this.isResendConfigured() || this.isSmtpConfigured();
  }

  private stripOuterQuotes(val: string): string {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      return trimmed.slice(1, -1).trim();
    }
    return trimmed;
  }

  private getSmtpPassword(): string {
    const raw = this.stripOuterQuotes(env.SMTP_PASS || '');
    const host = (env.SMTP_HOST || '').trim().toLowerCase();
    const compact = raw.replace(/\s+/g, '');
    if (host.includes('gmail') && compact.length === 16) {
      return compact;
    }
    return raw;
  }

  private getFromAddress(): string {
    const smtpUser = isConfiguredValue(env.SMTP_USER)
      ? this.stripOuterQuotes(env.SMTP_USER!)
      : '';
    const smtpHost = (env.SMTP_HOST || '').trim().toLowerCase();

    if (isConfiguredValue(env.EMAIL_FROM)) {
      const configuredFrom = this.stripOuterQuotes(env.EMAIL_FROM!);
      // Gmail SMTP rejects or drops messages when From domain doesn't match authenticated Gmail user
      if (this.isSmtpConfigured() && smtpHost.includes('gmail') && smtpUser) {
        if (!configuredFrom.toLowerCase().includes(smtpUser.toLowerCase())) {
          return `Vanguard Studio <${smtpUser}>`;
        }
      }
      return configuredFrom;
    }
    if (this.isSmtpConfigured() && smtpUser) {
      return `Vanguard Studio <${smtpUser}>`;
    }
    return 'Vanguard Studio <onboarding@resend.dev>';
  }

  private createSmtpTransport(port: number, secure: boolean): Transporter {
    return nodemailer.createTransport({
      host: this.stripOuterQuotes(env.SMTP_HOST!),
      port,
      secure,
      family: 4,
      auth: {
        user: this.stripOuterQuotes(env.SMTP_USER!),
        pass: this.getSmtpPassword(),
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    } as TransportOptions);
  }

  public getSmtpTransporter(): Transporter {
    if (this.smtpTransporter) {
      return this.smtpTransporter;
    }

    const port = env.SMTP_PORT || 465;
    const secure = env.SMTP_SECURE !== undefined ? env.SMTP_SECURE : port === 465;
    this.smtpTransporter = this.createSmtpTransport(port, secure);
    return this.smtpTransporter;
  }

  public async sendMail(options: SendMailOptions): Promise<EmailDeliveryResult> {
    if (process.env.NODE_ENV === 'test') {
      return { sent: false, provider: 'none' };
    }

    const from = this.getFromAddress();

    if (this.isResendConfigured()) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.stripOuterQuotes(env.RESEND_API_KEY!)}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from,
            to: [options.to],
            subject: options.subject,
            html: options.html,
            text: options.text,
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          console.warn(`[EmailService] Resend API returned HTTP ${res.status}: ${errBody}`);
          return { sent: false, provider: 'resend' };
        }
        return { sent: true, provider: 'resend' };
      } catch (err) {
        console.warn('[EmailService] Resend delivery failed:', (err as Error).message);
        return { sent: false, provider: 'resend' };
      }
    }

    if (this.isSmtpConfigured()) {
      const primaryPort = env.SMTP_PORT || 465;
      const primarySecure =
        env.SMTP_SECURE !== undefined ? env.SMTP_SECURE : primaryPort === 465;

      try {
        const transporter = this.getSmtpTransporter();
        await transporter.sendMail({
          from,
          to: options.to,
          subject: options.subject,
          html: options.html,
          text: options.text,
        });
        return { sent: true, provider: 'smtp' };
      } catch (err) {
        const errMsg = (err as Error).message;
        const errCode = (err as { code?: string }).code || '';
        console.warn(
          `[EmailService] Primary SMTP (${primaryPort}) failed (${errCode}): ${errMsg}`
        );

        // Fallback between 465 (SMTPS) and 587 (STARTTLS) on network/connection failures
        const isConnectionErr =
          ['ETIMEDOUT', 'ECONNREFUSED', 'ESOCKET', 'ECONNECTION'].includes(errCode) ||
          /timeout|connection/i.test(errMsg);
        if (isConnectionErr && (primaryPort === 465 || primaryPort === 587)) {
          const fallbackPort = primaryPort === 465 ? 587 : 465;
          const fallbackSecure = fallbackPort === 465;
          try {
            const fallbackTransport = this.createSmtpTransport(fallbackPort, fallbackSecure);
            await fallbackTransport.sendMail({
              from,
              to: options.to,
              subject: options.subject,
              html: options.html,
              text: options.text,
            });
            this.smtpTransporter = fallbackTransport;
            return { sent: true, provider: 'smtp' };
          } catch (fallbackErr) {
            console.warn(
              `[EmailService] Fallback SMTP (${fallbackPort}) failed:`,
              (fallbackErr as Error).message
            );
          }
        }
        return { sent: false, provider: 'smtp' };
      }
    }

    console.warn(
      `[EmailService] Email not sent to ${options.to} (${options.subject}): configure RESEND_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS in environment variables.`
    );
    return { sent: false, provider: 'none' };
  }

  public async sendWelcomeEmail(params: {
    to: string;
    fullName: string;
    loginUrl?: string;
    authProvider?: 'local' | 'google';
  }): Promise<EmailDeliveryResult> {
    const safeName = escapeHtml(params.fullName.trim() || 'Learner');
    const targetUrl =
      params.loginUrl ||
      `${(env.FRONTEND_URL || env.CORS_ORIGIN.split(',')[0] || 'http://localhost:5173').trim().replace(/\/+$/, '')}/login`;
    const safeUrl = escapeHtml(targetUrl);
    const signInNote =
      params.authProvider === 'google'
        ? 'Your account was created using Google Sign-In. You can enter your workspace anytime using the Google button.'
        : 'Your student account is now active. You can sign in anytime using your academic email and password.';

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0d0d0d; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px;">
        <div style="margin-bottom: 20px;">
          <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background: #0d0d0d; color: #d4fb52; font-size: 11px; font-weight: 700; letter-spacing: 0.08em;">VANGUARD STUDIO</span>
        </div>
        <h1 style="font-size: 22px; margin: 0 0 12px;">Welcome to Vanguard Studio, ${safeName}!</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
          ${escapeHtml(signInNote)}
        </p>
        <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 24px;">
          Explore interactive courses, browser-native coding sandboxes, AI learning tools, and verifiable completion certificates.
        </p>
        <a href="${safeUrl}" style="display: inline-block; padding: 12px 22px; background: #0d0d0d; color: #d4fb52; text-decoration: none; border-radius: 999px; font-size: 13px; font-weight: 700;">
          Open Your Workspace &rarr;
        </a>
        <p style="font-size: 12px; color: #64748b; margin-top: 28px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          If you did not create this account, please ignore this email or contact platform support.
        </p>
      </div>
    `;

    const text = [
      `Welcome to Vanguard Studio, ${params.fullName.trim() || 'Learner'}!`,
      '',
      signInNote,
      '',
      `Open your workspace: ${targetUrl}`,
    ].join('\n');

    return this.sendMail({
      to: params.to,
      subject: 'Welcome to Vanguard Studio — Your Account is Ready',
      html,
      text,
    });
  }

  public async sendPasswordResetEmail(params: {
    to: string;
    fullName: string;
    resetUrl: string;
  }): Promise<EmailDeliveryResult> {
    const safeName = escapeHtml(params.fullName.trim() || 'Learner');
    const safeUrl = escapeHtml(params.resetUrl);

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0d0d0d; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 16px;">
        <div style="margin-bottom: 20px;">
          <span style="display: inline-block; padding: 4px 10px; border-radius: 999px; background: #0d0d0d; color: #d4fb52; font-size: 11px; font-weight: 700; letter-spacing: 0.08em;">VANGUARD STUDIO</span>
        </div>
        <h1 style="font-size: 22px; margin: 0 0 12px;">Reset Your Password</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 16px;">
          Hello ${safeName}, we received a request to reset your Vanguard Studio account password. Click the button below within <strong>15 minutes</strong> to choose a new password:
        </p>
        <a href="${safeUrl}" style="display: inline-block; padding: 12px 22px; background: #0d0d0d; color: #d4fb52; text-decoration: none; border-radius: 999px; font-size: 13px; font-weight: 700; margin-bottom: 20px;">
          Reset Password &rarr;
        </a>
        <p style="font-size: 12px; line-height: 1.5; color: #64748b; word-break: break-all;">
          Or copy and paste this link into your browser:<br />
          <a href="${safeUrl}" style="color: #2f8cf0;">${safeUrl}</a>
        </p>
        <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 16px;">
          If you did not request a password reset, you can safely ignore this message—your password will remain unchanged.
        </p>
      </div>
    `;

    const text = [
      `Hello ${params.fullName.trim() || 'Learner'},`,
      '',
      'We received a request to reset your Vanguard Studio account password.',
      'Open this link within 15 minutes to set a new password:',
      params.resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n');

    return this.sendMail({
      to: params.to,
      subject: 'Reset Your Vanguard Studio Password',
      html,
      text,
    });
  }
}

export const emailService = new EmailService();
