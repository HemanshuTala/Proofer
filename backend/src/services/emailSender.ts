import nodemailer from 'nodemailer'
import { prisma } from '../lib/prisma'

export type TestSendResult = {
  sent: boolean
  simulated: boolean
  mode: 'SMTP' | 'DEMO'
  recipient: string
  message: string
  logId: string
}

export async function sendSafeTestEmail(params: {
  userId: string
  userEmail: string
  draftId?: string
  requestedRecipient?: string
  subject: string
  body: string
}): Promise<TestSendResult> {
  const { userId, userEmail, draftId, requestedRecipient, subject, body } = params

  // Strict recipient allowlist: ONLY the authenticated user's own email is permitted.
  if (requestedRecipient && requestedRecipient.toLowerCase() !== userEmail.toLowerCase()) {
    throw Object.assign(
      new Error('Safety block: Test emails may only be sent to your own authenticated account email. External founder addresses are blocked.'),
      { status: 403 }
    )
  }

  const emailMode = process.env.EMAIL_MODE === 'SMTP' ? 'SMTP' : 'DEMO'

  if (emailMode === 'SMTP' && process.env.SMTP_HOST) {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    })

    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: userEmail,
      subject: `[TEST] ${subject}`,
      text: body,
    })

    const log = await prisma.testEmailLog.create({
      data: {
        userId,
        draftId: draftId || null,
        recipientEmail: userEmail,
        subject: `[TEST] ${subject}`,
        body,
        mode: 'SMTP',
        status: 'Delivered (SMTP Test)',
        message: `Test email sent via SMTP to ${userEmail}.`,
      },
    })

    return {
      sent: true,
      simulated: false,
      mode: 'SMTP',
      recipient: userEmail,
      message: `Test email sent to ${userEmail} via SMTP.`,
      logId: log.id,
    }
  }

  // Simulated / Demo mode (never claims real delivery)
  const log = await prisma.testEmailLog.create({
    data: {
      userId,
      draftId: draftId || null,
      recipientEmail: userEmail,
      subject: `[SIMULATED TEST] ${subject}`,
      body,
      mode: 'DEMO',
      status: 'Simulated (No external email sent)',
      message: `Simulated test send logged for ${userEmail}. Configure SMTP in .env for real test delivery.`,
    },
  })

  return {
    sent: false,
    simulated: true,
    mode: 'DEMO',
    recipient: userEmail,
    message: `Simulated test send recorded for ${userEmail}. No external email was transmitted.`,
    logId: log.id,
  }
}
