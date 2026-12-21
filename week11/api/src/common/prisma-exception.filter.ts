import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../generated/prisma/client.js';

// One place that turns known database errors into the same JSON as every other error:
//   { statusCode, message, error }
// Without it, a unique email that two people register at the same moment is a 500.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const http = toHttpException(exception);
    // Unknown codes fall through to Nest's default: a plain 500 (and a log line)
    super.catch(http ?? exception, host);
  }
}

export function toHttpException(
  e: Prisma.PrismaClientKnownRequestError,
): HttpException | undefined {
  switch (e.code) {
    case 'P2002': // unique constraint (e.g. the same email twice)
      return new ConflictException('A record with these values already exists');
    case 'P2025': // row not found
      return new NotFoundException('Record not found');
    case 'P2003': // foreign key (e.g. deleting something still referenced)
      return new ConflictException('This record is still in use');
    default:
      return undefined; // Nest answers 500
  }
}
