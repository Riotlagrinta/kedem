import { describe, expect, it } from 'vitest';
import { parseReferenceQuery } from '../db';
import { detectPushCapability } from '../push-client';
import { hashPassword, signSessionToken, verifyPassword, verifySessionToken } from '../server-auth';
import {
  AuthCredentialsSchema,
  CommentReportSchema,
  DailyCommentSchema,
  PushSubscribeSchema,
  SyncItemsSchema,
} from '../validation';

describe('PWA — Recherche, Auth JWT, Détection Push iOS & Validation Zod', () => {
  it('résout les références bibliques françaises et anglaises (73 livres)', () => {
    expect(parseReferenceQuery('Jean 3, 16')).toEqual({ bookCode: 'JHN', chapter: 3, verse: 16 });
    expect(parseReferenceQuery('Ps 23:1')).toEqual({ bookCode: 'PSA', chapter: 23, verse: 1 });
    expect(parseReferenceQuery('Tobie 4')).toEqual({ bookCode: 'TOB', chapter: 4, verse: undefined });
    expect(parseReferenceQuery('1 Co 13, 4')).toEqual({ bookCode: '1CO', chapter: 13, verse: 4 });
  });

  it('hache les mots de passe (scrypt) et signe/vérifie les JWT HS256', () => {
    process.env.AUTH_SECRET = 'test-secret-key-kedem-1234567890';
    const hash = hashPassword('MonMotDePasse!2026');
    expect(verifyPassword('MonMotDePasse!2026', hash)).toBe(true);
    expect(verifyPassword('MauvaisMotDePasse', hash)).toBe(false);

    const token = signSessionToken({ userId: 'user-123', email: 'test@kedem.app', role: 'user' });
    const claims = verifySessionToken(token);
    expect(claims?.sub).toBe('user-123');
    expect(claims?.email).toBe('test@kedem.app');
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it('applique les règles iOS 16.4+ et mode standalone pour Web Push', () => {
    const oldIos = detectPushCapability({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X)',
      isStandalone: true,
      hasNotificationApi: false,
      hasPushManager: false,
    });
    expect(oldIos.status).toBe('unsupported_ios_version');

    const safariTabIos18 = detectPushCapability({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)',
      isStandalone: false,
      hasNotificationApi: false,
      hasPushManager: false,
    });
    expect(safariTabIos18.status).toBe('needs_install_ios');

    const installedIos18 = detectPushCapability({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)',
      isStandalone: true,
      hasNotificationApi: true,
      hasPushManager: true,
      permission: 'default',
    });
    expect(installedIos18.status).toBe('supported');
  });

  it('valide les identifiants, abonnements Push, commentaires, signalements et synchro', () => {
    expect(
      AuthCredentialsSchema.safeParse({ email: 'user@kedem.app', password: 'password123' }).success,
    ).toBe(true);
    expect(AuthCredentialsSchema.safeParse({ email: 'bad', password: '123' }).success).toBe(false);

    expect(
      PushSubscribeSchema.safeParse({
        installId: 'install-12345678',
        platform: 'web_ios',
        subscription: {
          endpoint: 'https://web.push.apple.com/QABCD1234',
          keys: { p256dh: 'BOr9x7v1234567890', auth: 'auth123456' },
        },
        verseFrequency: 3,
        windowStart: '06:00',
        windowEnd: '21:00',
        selectedThemes: ['paix', 'foi'],
        timezone: 'Africa/Lome',
      }).success,
    ).toBe(true);

    expect(
      DailyCommentSchema.safeParse({ liturgyDate: '2026-11-29', content: 'Amen, belle parole.' }).success,
    ).toBe(true);

    expect(
      CommentReportSchema.safeParse({
        commentId: '550e8400-e29b-41d4-a716-446655440000',
        reason: 'Spam publicitaire',
      }).success,
    ).toBe(true);

    expect(
      SyncItemsSchema.safeParse({
        items: [{ itemType: 'highlight', verseRef: 'JHN:3:16', color: 'gold' }],
      }).success,
    ).toBe(true);
  });
});
