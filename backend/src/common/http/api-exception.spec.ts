import {
  BadRequestException,
  HttpException,
  HttpStatus,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ApiException, toApiErrorBody } from './api-exception.js';

describe('toApiErrorBody', () => {
  it('keeps the code, message and details of an ApiException', () => {
    const exception = new ApiException(
      HttpStatus.BAD_REQUEST,
      'PASSWORD_POLICY_VIOLATION',
      'Too weak',
      { rule: 'TOO_SHORT' },
    );
    expect(toApiErrorBody(exception)).toEqual({
      code: 'PASSWORD_POLICY_VIOLATION',
      message: 'Too weak',
      details: { rule: 'TOO_SHORT' },
    });
  });

  it('omits details when there are none', () => {
    expect(
      toApiErrorBody(
        new ApiException(HttpStatus.UNAUTHORIZED, 'UNAUTHENTICATED', 'Login'),
      ),
    ).toEqual({ code: 'UNAUTHENTICATED', message: 'Login' });
  });

  it.each([
    [new NotFoundException('Cannot GET /x'), 'NOT_FOUND'],
    [new BadRequestException('Bad JSON'), 'BAD_REQUEST'],
    [new PayloadTooLargeException(), 'PAYLOAD_TOO_LARGE'],
  ])('maps framework exceptions to a stable code', (exception, code) => {
    expect(toApiErrorBody(exception)).toMatchObject({ code });
  });

  it('falls back to an HTTP_ code for unmapped statuses', () => {
    expect(toApiErrorBody(new HttpException('Teapot', 418))).toEqual({
      code: 'HTTP_418',
      message: 'Teapot',
    });
  });
});
