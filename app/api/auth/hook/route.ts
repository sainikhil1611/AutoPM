import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import UserService from '@/lib/userService';

/**
 * Constant-time string comparison. Hashing both sides first guarantees
 * equal-length buffers (timingSafeEqual throws on length mismatch, which
 * would otherwise leak length via a thrown-vs-not-thrown timing signal),
 * then timingSafeEqual compares them without early-exiting on the first
 * differing byte — preventing a byte-by-byte timing side channel on the
 * secret comparison below.
 */
function timingSafeStringEqual(a: string, b: string): boolean {
  const hashedA = createHash('sha256').update(a).digest();
  const hashedB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashedA, hashedB);
}

/**
 * Auth0 Post-Login Action Hook
 * This endpoint is called after successful Auth0 login
 * It syncs the user to MongoDB if they don't exist
 *
 * Authentication: this endpoint has no session to check (it's called
 * server-to-server by an Auth0 Action, not by a logged-in browser), so it
 * is instead gated by a shared secret. Configure the same value as
 * AUTH0_HOOK_SECRET here and in the Auth0 Action's secret store, and send
 * it on every call as the `x-auth0-hook-secret` header. Without a secret
 * configured, or with the wrong secret, every request is rejected.
 */
export async function POST(request: NextRequest) {
  try {
    const expectedSecret = process.env.AUTH0_HOOK_SECRET;
    if (!expectedSecret) {
      console.error('AUTH0_HOOK_SECRET is not configured; rejecting auth hook request');
      return NextResponse.json(
        { error: 'Server misconfiguration' },
        { status: 500 }
      );
    }

    const providedSecret = request.headers.get('x-auth0-hook-secret');
    if (!providedSecret || !timingSafeStringEqual(providedSecret, expectedSecret)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { user } = body;

    if (!user || !user.sub) {
      return NextResponse.json(
        { error: 'Invalid user data' },
        { status: 400 }
      );
    }

    // Extract user data from Auth0
    const userData = {
      sub: user.sub,
      email: user.email,
      firstName: user.given_name || user.name?.split(' ')[0] || 'User',
      username: user.nickname || user.email.split('@')[0],
      // Note: dateOfBirth is not provided by Auth0 by default
      // You'll need to collect this separately or via custom claims
    };

    // Find or create user in MongoDB
    const { user: dbUser, isNewUser } = await UserService.findOrCreateUser(userData);

    return NextResponse.json({
      success: true,
      isNewUser,
      userId: dbUser._id,
    });
  } catch (error) {
    console.error('Error in auth hook:', error);
    return NextResponse.json(
      { error: 'Failed to sync user' },
      { status: 500 }
    );
  }
}