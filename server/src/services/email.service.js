import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.service.js';

let smtpTransport = null;

function getSmtpTransport() {
  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth:
        env.SMTP_USER && env.SMTP_PASS
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
    });
  }
  return smtpTransport;
}

async function sendViaResend({ to, subject, html, text }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Resend email delivery failed (${response.status}): ${bodyText}`);
  }
  return response.json();
}

export async function sendEmail({ to, subject, html, text }) {
  try {
    if (env.EMAIL_PROVIDER === 'mock' || env.isTest) {
      logger.info(
        { provider: 'mock', to, subject, previewText: text },
        'Mock email dispatched'
      );
      return { delivered: true, provider: 'mock' };
    }

    if (env.EMAIL_PROVIDER === 'resend') {
      if (!env.RESEND_API_KEY) {
        logger.warn({ to, subject }, 'RESEND_API_KEY missing; falling back to mock log');
        return { delivered: false, provider: 'mock-fallback' };
      }
      await sendViaResend({ to, subject, html, text });
      return { delivered: true, provider: 'resend' };
    }

    if (env.EMAIL_PROVIDER === 'smtp') {
      if (!env.SMTP_HOST) {
        logger.warn({ to, subject }, 'SMTP_HOST missing; falling back to mock log');
        return { delivered: false, provider: 'mock-fallback' };
      }
      const transporter = getSmtpTransport();
      await transporter.sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        html,
        text,
      });
      return { delivered: true, provider: 'smtp' };
    }

    return { delivered: false, provider: 'unknown' };
  } catch (error) {
    logger.error({ err: error, to, subject }, 'Email delivery failed');
    return { delivered: false, error: error.message };
  }
}

export async function sendVerificationEmail({ to, firstName, verifyUrl }) {
  const subject = 'Verify your SmartHire email address';
  const text = `Hi ${firstName},\n\nPlease verify your email address by visiting:\n${verifyUrl}\n\nThis link expires in 24 hours.\n`;
  const html = `
    <p>Hi ${firstName},</p>
    <p>Welcome to SmartHire! Please verify your email address:</p>
    <p><a href="${verifyUrl}">Verify Email Address</a></p>
    <p>This link expires in 24 hours.</p>
  `;
  return sendEmail({ to, subject, html, text });
}

export async function sendPasswordResetEmail({ to, firstName, resetUrl }) {
  const subject = 'Reset your SmartHire password';
  const text = `Hi ${firstName},\n\nReset your password by visiting:\n${resetUrl}\n\nThis link expires in 30 minutes. If you did not request this, you can safely ignore this email.\n`;
  const html = `
    <p>Hi ${firstName},</p>
    <p>We received a request to reset your SmartHire password:</p>
    <p><a href="${resetUrl}">Reset Password</a></p>
    <p>This link expires in 30 minutes. If you did not request this, ignore this email.</p>
  `;
  return sendEmail({ to, subject, html, text });
}

export async function sendStaffInvitationEmail({ to, role, department, inviteUrl }) {
  const subject = `You are invited to join SmartHire as ${role.replace('_', ' ')}`;
  const deptText = department ? ` (${department})` : '';
  const text = `You have been invited to join SmartHire as ${role.replace('_', ' ')}${deptText}.\n\nAccept your invitation here:\n${inviteUrl}\n\nThis invitation expires in 72 hours.\n`;
  const html = `
    <p>You have been invited to join <strong>SmartHire</strong> as <strong>${role.replace('_', ' ')}</strong>${deptText}.</p>
    <p><a href="${inviteUrl}">Accept Invitation</a></p>
    <p>This invitation expires in 72 hours.</p>
  `;
  return sendEmail({ to, subject, html, text });
}
