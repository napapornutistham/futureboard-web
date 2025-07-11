import { EMAIL_CONFIRM_BODY, EMAIL_CONFIRM_SUBJECT, EMAIL_SOURCE, GOOGLE_CAPCHA_SITE_URL, PARTNERS_EMAIL, SENDING_MAIL } from '@/app/common/common.constant';
import { NextRequest, NextResponse } from 'next/server';

// Rate limiting store (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 5; // 5 requests per minute per IP

function getRateLimitKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : 'unknown';
  return `mail:${ip}`;
}

function checkRateLimit(request: NextRequest): { allowed: boolean; remaining: number } {
  const key = getRateLimitKey(request);
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    // First request or window expired
    rateLimitStore.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }

  if (record.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }

  record.count++;
  return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - record.count };
}


async function sendEmail(formData: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; error?: string }> {
  try {    

    // send email to fub partners first
    const subject = `FUB contact us from ${formData.name} <${formData.email}>`;

    const emailDataToPartners = {        
        targetEmails: PARTNERS_EMAIL,
        subject,
        body: formData.message,
        source: EMAIL_SOURCE,
        sendingMail: SENDING_MAIL.NO_REPLY,
    }

    const emailDataConfirm = {
        targetEmails: [formData.email],
        subject: EMAIL_CONFIRM_SUBJECT,
        body: EMAIL_CONFIRM_BODY,
        source: EMAIL_SOURCE,
        sendingMail: SENDING_MAIL.NO_REPLY,
    }


    const emailList = [emailDataToPartners, emailDataConfirm];


    try {
        for (const emailData of emailList) {
            const response = await fetch(`${process.env.NEXT_PUBLIC_FUB_ADMIN_BFF_URL}/api/internal/mail`, {
                method: 'POST',
                body: JSON.stringify(emailData),
                headers: {
                    'Content-Type': 'application/json',
                    'x-query-key': process.env.FUTURE_BOARD_ADMIN_QUERY_KEY || '', // If not set it will fail
                },
            });        

            if (!response.ok) {
                return { success: false, error: response.statusText };
            }
        }
        
        

    } catch (error) {
        console.error('Email sending error:', error);
        return { success: false, error: 'Failed to send email' };
    }

    return { success: true };

  } catch (error) {
    console.error('Email sending error:', error);
    return { success: false, error: 'Failed to send email' };    
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check rate limit
    const rateLimit = checkRateLimit(request);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Remaining': rateLimit.remaining.toString(),
            'Retry-After': '60'
          }
        }
      );
    }

    // Parse request body
    const body = await request.json();
    const { name, email, subject, message } = body;

    // Validate required fields
    if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address' },
        { status: 400 }
      );
    }

    // Validate message length
    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Message must be at least 10 characters long' },
        { status: 400 }
      );
    }

    // Send email
    const emailResult = await sendEmail({ name, email, subject, message });
    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || 'Failed to send email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Thank you for your message. We will get back to you soon!'
    });

  } catch (error) {
    console.error('Contact form API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 