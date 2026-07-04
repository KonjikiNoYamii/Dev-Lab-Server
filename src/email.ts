import nodemailer from 'nodemailer'

const FROM_NAME = 'DevLab Academy'
const FROM_EMAIL = process.env.SMTP_FROM || 'noreply@devlab.academy'

let transporter: nodemailer.Transporter | null = null

function getTransporter() {
  if (transporter) return transporter

  if (process.env.SMTP_HOST && process.env.SMTP_PORT) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    })
    console.log('[email] SMTP configured:', process.env.SMTP_HOST)
  } else {
    // Dev mode: log to console
    transporter = nodemailer.createTransport({ jsonTransport: true })
    console.log('[email] No SMTP configured — emails logged to console')
  }
  return transporter
}

export async function sendEmail(to: string, subject: string, html: string) {
  const t = getTransporter()
  const info = await t.sendMail({
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  })
  if (info.messageId) {
    console.log(`[email] Sent "${subject}" to ${to} (id: ${info.messageId})`)
  }
  return info
}

export function buildEmailHtml(title: string, body: string, ctaText?: string, ctaUrl?: string): string {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #0f0f13; color: #e4e4e7; border-radius: 12px; border: 1px solid #2a2a35;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 800; color: #fbbf24;">DevLab Academy</span>
      </div>
      <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 12px; color: #fff;">${title}</h1>
      <div style="font-size: 14px; line-height: 1.7; color: #a1a1aa; margin-bottom: 20px;">${body}</div>
      ${ctaText && ctaUrl ? `
        <div style="text-align: center; margin-bottom: 20px;">
          <a href="${ctaUrl}" style="display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #6c63ff, #8b5cf6); color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">${ctaText}</a>
        </div>
      ` : ''}
      <div style="font-size: 11px; color: #52525b; text-align: center; border-top: 1px solid #2a2a35; padding-top: 16px; margin-top: 16px;">
        DevLab Academy — Platform belajar DevOps, Networking & Security<br>
        Jika Anda tidak mendaftar, abaikan email ini.
      </div>
    </div>
  `
}
