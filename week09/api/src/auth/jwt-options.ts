import type { JwtModuleOptions } from '@nestjs/jwt';

const MIN_SECRET_LENGTH = 32;

// No fallback: a guessable default secret lets anyone forge a token.
// The app refuses to start until JWT_SECRET is set to a long random value.
export function jwtOptions(env: NodeJS.ProcessEnv = process.env): JwtModuleOptions {
  const secret = env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add it to .env (see .env.example).');
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET is too short: use at least ${MIN_SECRET_LENGTH} characters.`,
    );
  }
  return {
    secret,
    signOptions: { expiresIn: '1h' },
  };
}
