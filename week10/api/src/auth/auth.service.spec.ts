import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { aUser } from '../testing/fixtures.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  // A fake JwtService: we test our code, not the jsonwebtoken library
  const jwt = { signAsync: vi.fn().mockResolvedValue('signed.token.here') };

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwt.signAsync.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('can be created', () => {
    expect(service).toBeDefined();
  });

  // One real argon2 hash, made once: hashing is slow on purpose
  let hash: string;
  beforeAll(async () => {
    hash = await argon2.hash('student-pass');
  });

  describe('register', () => {
    it('stores a lower-case email and an argon2 hash, never the password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockImplementation(async ({ data }) =>
        aUser({ ...data, id: 7 }),
      );

      const result = await service.register({
        email: 'Dara@Example.EDU',
        password: 'student-pass',
        name: 'Dara',
      });

      const { data } = prisma.user.create.mock.calls[0][0];
      expect(data.email).toBe('dara@example.edu');
      expect(data.passwordHash).toMatch(/^\$argon2/);
      expect(data.passwordHash).not.toContain('student-pass');
      expect(await argon2.verify(data.passwordHash, 'student-pass')).toBe(true);
      // The response never carries the hash
      expect(result).not.toHaveProperty('passwordHash');
      expect(result.email).toBe('dara@example.edu');
    });

    it('409 if the email is taken, in any letter case', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());

      await expect(
        service.register({
          email: 'DARA@example.edu',
          password: 'another-pass',
          name: 'Other Dara',
        }),
      ).rejects.toThrow(ConflictException);

      // The lookup used the lower-case email, so "DARA@" finds "dara@"
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@example.edu' },
      });
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a token with the user id as `sub`, and returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser({ passwordHash: hash }));

      const result = await service.login({
        email: 'Dara@example.edu',
        password: 'student-pass',
      });

      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: 3,
        email: 'dara@example.edu',
        role: 'STUDENT',
      });
      expect(result.accessToken).toBe('signed.token.here');
      expect(result.user.email).toBe('dara@example.edu');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('the same 401 for a wrong password and for an unknown email', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser({ passwordHash: hash }));
      const wrongPassword = await service
        .login({ email: 'dara@example.edu', password: 'wrong-guess' })
        .catch((e: unknown) => e);

      prisma.user.findUnique.mockResolvedValue(null);
      const unknownEmail = await service
        .login({ email: 'nobody@example.edu', password: 'student-pass' })
        .catch((e: unknown) => e);

      expect(wrongPassword).toBeInstanceOf(UnauthorizedException);
      expect(unknownEmail).toBeInstanceOf(UnauthorizedException);
      // Same message: the answer does not tell which emails have an account
      expect((unknownEmail as Error).message).toBe(
        (wrongPassword as Error).message,
      );
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser({ passwordHash: hash }));

      const result = await service.me(3);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { id: 3 } });
      expect(result.email).toBe('dara@example.edu');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('401 if the account was deleted after the token was issued', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.me(3)).rejects.toThrow(UnauthorizedException);
    });
  });
});
