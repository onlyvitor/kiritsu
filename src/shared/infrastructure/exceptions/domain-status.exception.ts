import { HttpStatus } from '@nestjs/common';

export const DOMAIN_EXCEPTION_STATUS: Readonly<Record<string, HttpStatus>> = {
  CONFLICT: HttpStatus.CONFLICT,
  DUPLICATE_GROUP_MEMBER: HttpStatus.CONFLICT,
  DUPLICATE_GROUP_NAME: HttpStatus.CONFLICT,
  DUPLICATE_ORGANIZATION_MEMBER: HttpStatus.CONFLICT,
  INVALID_MEMBER: HttpStatus.BAD_REQUEST,
  INVALID_USER: HttpStatus.BAD_REQUEST,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  NOT_NULL: HttpStatus.BAD_REQUEST,
  TOO_LONG: HttpStatus.BAD_REQUEST,
  USER_NOT_IN_ORGANIZATION: HttpStatus.NOT_FOUND,
  CORRUPTION: HttpStatus.INTERNAL_SERVER_ERROR,
};

export function domainExceptionStatus(code: string): HttpStatus {
  return DOMAIN_EXCEPTION_STATUS[code] ?? HttpStatus.INTERNAL_SERVER_ERROR;
}
