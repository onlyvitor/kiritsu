import type { ArgumentsHost } from '@nestjs/common';
import { HttpStatus } from '@nestjs/common';
import { DomainException } from '../domain/exceptions/domain.exception.js';
import { DomainExceptionFilter } from './domain.exception.filter.js';

describe('DomainExceptionFilter', () => {
  const filter = new DomainExceptionFilter();
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;

  beforeEach(() => vi.clearAllMocks());

  it.each([
    ['DUPLICATE_ORGANIZATION_MEMBER', HttpStatus.CONFLICT],
    ['NOT_FOUND', HttpStatus.NOT_FOUND],
    ['INVALID_USER', HttpStatus.BAD_REQUEST],
    ['INVALID_MEMBER', HttpStatus.BAD_REQUEST],
    ['NOT_NULL', HttpStatus.BAD_REQUEST],
    ['TOO_LONG', HttpStatus.BAD_REQUEST],
    ['USER_NOT_IN_ORGANIZATION', HttpStatus.NOT_FOUND],
    ['DUPLICATE_GROUP_NAME', HttpStatus.CONFLICT],
    ['DUPLICATE_GROUP_MEMBER', HttpStatus.CONFLICT],
    ['CONFLICT', HttpStatus.CONFLICT],
  ])('maps %s to %i', (code, expectedStatus) => {
    filter.catch(new DomainException('Domain failure', code), host);

    expect(status).toHaveBeenCalledWith(expectedStatus);
    expect(json).toHaveBeenCalledWith({
      statusCode: expectedStatus,
      code,
      message: 'Domain failure',
    });
  });

  it.each(['CORRUPTION', 'UNKNOWN_CODE'])(
    'does not expose details for %s',
    (code) => {
      filter.catch(new DomainException('Sensitive details', code), host);

      expect(status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(json).toHaveBeenCalledWith({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Internal server error',
      });
    },
  );
});
