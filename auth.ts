import NextAuth, { CredentialsSignin } from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authConfig } from './auth.config';
import { prisma } from '@/lib/prisma';
import { migrateLegacyDataToUser } from '@/lib/migrate-legacy';
import { isEmailAllowed } from '@/lib/whitelist';
import {
  TURNSTILE_VERIFIED_HEADER,
  consumeVerifiedRequestNonce,
  verifyTurnstileToken,
} from '@/lib/turnstile';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  getClientIpFromHeaders,
  recordLoginFailure,
} from '@/lib/rate-limit';

class TurnstileSigninError extends CredentialsSignin {
  code = 'TURNSTILE_FAILED';
  message = 'Verifikasi Turnstile gagal';
}

class WhitelistDeniedError extends CredentialsSignin {
  code = 'ACCESS_DENIED';
  message = 'AccessDenied';
}

const loginSchema = z.object({
  email: z.string().trim().email().max(191),
  password: z.string().min(1).max(200),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    }),
    Credentials({
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        turnstileToken: { label: 'Turnstile Token', type: 'text' },
        postRegisterToken: { label: 'Post Register Token', type: 'text' },
      },
      async authorize(credentials, request) {
        const ip = request ? getClientIpFromHeaders(request.headers) : '127.0.0.1';
        const rawEmail =
          typeof credentials?.email === 'string'
            ? credentials.email.trim().toLowerCase()
            : '';
        const rawToken =
          typeof credentials?.turnstileToken === 'string'
            ? credentials.turnstileToken
            : '';

        const alreadyVerified = consumeVerifiedRequestNonce(
          request?.headers?.get(TURNSTILE_VERIFIED_HEADER)
        );
        if (!alreadyVerified) {
          const turnstileOk = await verifyTurnstileToken(rawToken, ip, {
            email: rawEmail,
            context: 'login_authorize',
          });
          if (!turnstileOk) {
            throw new TurnstileSigninError();
          }
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const password = parsed.data.password;

        const rate = checkLoginRateLimit(email, ip);
        if (rate.blocked) {
          return null;
        }

        if (!isEmailAllowed(email)) {
          throw new WhitelistDeniedError();
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            passwordHash: true,
          },
        });

        if (!user || !user.passwordHash) {
          recordLoginFailure(email, ip);
          return null;
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          recordLoginFailure(email, ip);
          return null;
        }

        clearLoginFailures(email, ip);
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, profile }) {
      const email =
        user?.email ??
        (typeof profile?.email === 'string' ? profile.email : null);

      if (!isEmailAllowed(email)) {
        return false;
      }

      if (user?.id) {
        try {
          await migrateLegacyDataToUser(user.id);
        } catch {
          // jangan blok login bila migrasi sudah beres atau gagal sementara
        }
      }
      return true;
    },
  },
});
