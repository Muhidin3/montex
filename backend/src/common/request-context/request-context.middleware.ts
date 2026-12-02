import {
  createParamDecorator,
  InternalServerErrorException,
  type ExecutionContext,
} from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { readCookie } from '../http/cookies.js';
import { buildRequestContext, type RequestContext } from './request-context.js';

export const DEVICE_COOKIE = 'did';
export const REQUEST_ID_HEADER = 'X-Request-Id';
const DEVICE_COOKIE_MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

const contexts = new WeakMap<Request, RequestContext>();

export function requestContextMiddleware(cookieSecure: boolean) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const deviceIdCookie = readCookie(request.headers.cookie, DEVICE_COOKIE);
    const context = buildRequestContext({
      method: request.method,
      url: request.originalUrl,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
      requestIdHeader: request.get(REQUEST_ID_HEADER),
      deviceIdCookie,
    });
    contexts.set(request, context);
    response.setHeader(REQUEST_ID_HEADER, context.requestId);
    if (deviceIdCookie !== context.deviceId) {
      response.cookie(DEVICE_COOKIE, context.deviceId, {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: 'lax',
        path: '/',
        maxAge: DEVICE_COOKIE_MAX_AGE_MS,
      });
    }
    next();
  };
}

export function getRequestContext(request: Request): RequestContext {
  const context = contexts.get(request);
  if (context === undefined) {
    throw new InternalServerErrorException('Request context is missing');
  }
  return context;
}

export const ReqContext = createParamDecorator(
  (_data: unknown, executionContext: ExecutionContext): RequestContext =>
    getRequestContext(executionContext.switchToHttp().getRequest<Request>()),
);
