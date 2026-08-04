import type { Response } from 'express';
import { env } from '../../config/env.config';

const isProduction = env.NODE_ENV === 'production';

export function setAccessTokenCookie(accessToken: string, res: Response) {
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 15 * 60 * 1000,
    path: '/',
  });
}

export function clearAccessTokenCookie(res: Response) {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  });
}

export function setRefreshTokenCookie(refreshToken: string, res: Response, rememberMe = false) {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/auth',
    maxAge: rememberMe ? 7 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000,
  });
}

export function clearRefreshTokenCookie(res: Response) {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/auth',
  });
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  });
}

export function setMfaTokenCookie(mfaToken: string, res: Response) {
  res.cookie('mfaToken', mfaToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/auth',
    maxAge: 10 * 60 * 1000,
  });
}

export function clearMfaTokenCookie(res: Response) {
  res.clearCookie('mfaToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/auth',
  });
}

export function setConfirmTokenCookie(confirmToken: string, res: Response) {
  res.cookie('confirmToken', confirmToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    path: '/auth/register',
  });
}

export function clearConfirmTokenCookie(res: Response) {
  res.clearCookie('confirmToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/auth/register',
  });
}

export function setGoogleStateCookie(googleState: string, res: Response) {
  res.cookie('googleState', googleState, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 10 * 60 * 1000,
    signed: true,
    path: '/auth/google',
  });
}

export function clearGoogleStateCookie(res: Response) {
  res.clearCookie('googleState', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    signed: true,
    path: '/auth/google',
  });
}
