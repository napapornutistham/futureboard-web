import { GOOGLE_CAPCHA_SITE_URL } from '@/app/common/common.constant';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'reCAPTCHA token is required' },
        { status: 400 }
      );
    }

    // Verify the token with Google
    const verificationResponse = await fetch(GOOGLE_CAPCHA_SITE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: process.env.RECAPTCHA_SECRET_KEY!,
        response: token,
      }),
    });

    const verificationData = await verificationResponse.json();

    console.log('reCAPTCHA verification response:', verificationData);

    if (!verificationData.success) {
      return NextResponse.json(
        { 
          error: 'reCAPTCHA verification failed',
          details: verificationData['error-codes'] || []
        },
        { status: 400 }
      );
    }

    // Check the score (0.0 to 1.0)
    const score = verificationData.score;
    const action = verificationData.action;

    // You can adjust this threshold based on your needs
    // 0.5 is a common threshold, but you might want to be more or less strict
    const threshold = 0.5;

    if (score < threshold) {
      return NextResponse.json(
        { 
          error: 'reCAPTCHA score too low',
          score,
          threshold,
          action
        },
        { status: 400 }
      );
    }

    // Check if the action matches what we expect
    if (action !== 'contact_form') {
      return NextResponse.json(
        { 
          error: 'Invalid reCAPTCHA action',
          expectedAction: 'contact_form',
          receivedAction: action
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      score,
      action,
      message: 'reCAPTCHA verification successful'
    });

  } catch (error) {
    console.error('reCAPTCHA verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error during reCAPTCHA verification' },
      { status: 500 }
    );
  }
} 