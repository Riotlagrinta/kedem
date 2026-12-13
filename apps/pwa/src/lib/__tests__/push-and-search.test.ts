import { describe, expect, it } from 'vitest';
import {
  CHRISTIAN_TRADITIONS,
  EMOTIONAL_STATES,
  SPIRITUAL_GOALS,
  computeRecommendedThemes,
  getEmotionalStateById,
  isLiturgyPrimaryForTradition,
} from '@kedem/shared';
import { parseReferenceQuery } from '../db';
import { buildPrayerSchedules, detectPushCapability } from '../push-client';
import {
  buildPushNotificationPayload,
  computeMinVerseIntervalMinutes,
  evaluateDispatchAction,
  pickThemeVerseRef,
  type PushSubscriptionScheduleRow,
} from '../push-scheduler';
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

  it('espace les versets selon verse_frequency et déclenche chaque prière une seule fois', () => {
    // Fenêtre 06:00 -> 21:00 = 900 min, 3 versets/j => intervalle >= 295 min
    expect(computeMinVerseIntervalMinutes('06:00:00', '21:00:00', 3)).toBe(295);
    // Toutes les 2h (8 versets/j sur 15h) => intervalle >= 107 min ; 12/j sur 24h => 115 min
    expect(computeMinVerseIntervalMinutes('06:00:00', '21:00:00', 8)).toBe(107);
    expect(computeMinVerseIntervalMinutes('00:00:00', '23:59:00', 12)).toBe(114);
    expect(
      PushSubscribeSchema.safeParse({
        installId: 'install-12345678',
        platform: 'web_ios',
        subscription: {
          endpoint: 'https://web.push.apple.com/QABCD1234',
          keys: { p256dh: 'BOr9x7v1234567890', auth: 'auth123456' },
        },
        verseFrequency: 8,
        windowStart: '06:00',
        windowEnd: '21:00',
        selectedThemes: ['paix'],
        timezone: 'Africa/Lome',
      }).success,
    ).toBe(true);

    const baseRow: PushSubscriptionScheduleRow = {
      id: 'sub-1',
      verse_frequency: 3,
      window_start: '06:00:00',
      window_end: '21:00:00',
      selected_themes: ['paix'],
      prayer_schedules_json: [{ key: 'angelus12', time: '12:00', label: 'Angélus de midi' }],
      timezone: 'UTC',
      last_dispatched_at: null,
    };

    // Hors plage (04:00 UTC) -> rien
    expect(evaluateDispatchAction(baseRow, new Date('2026-11-29T04:00:00Z'))).toBeNull();

    // Premier passage dans la plage (07:00 UTC) -> verset
    expect(evaluateDispatchAction(baseRow, new Date('2026-11-29T07:00:00Z'))).toEqual({
      kind: 'verse',
    });

    // Passage cron 15 min après (07:15 UTC) -> ignoré (anti-spam)
    const afterMorningVerse: PushSubscriptionScheduleRow = {
      ...baseRow,
      last_dispatched_at: '2026-11-29T07:00:00Z',
    };
    expect(evaluateDispatchAction(afterMorningVerse, new Date('2026-11-29T07:15:00Z'))).toBeNull();

    // Créneau Angélus (12:05 UTC) -> prière prioritaire même si verset envoyé à 07:00
    expect(evaluateDispatchAction(afterMorningVerse, new Date('2026-11-29T12:05:00Z'))).toEqual({
      kind: 'prayer',
      slot: { key: 'angelus12', time: '12:00', label: 'Angélus de midi' },
    });

    // Deuxième passage cron à 12:12 UTC -> Angélus déjà envoyé à 12:05 -> ignoré
    const afterAngelus: PushSubscriptionScheduleRow = {
      ...baseRow,
      last_dispatched_at: '2026-11-29T12:05:00Z',
    };
    expect(evaluateDispatchAction(afterAngelus, new Date('2026-11-29T12:12:00Z'))).toBeNull();

    // Intervalle écoulé (17:05 UTC = 300 min >= 295 min) -> nouveau verset
    expect(evaluateDispatchAction(afterAngelus, new Date('2026-11-29T17:05:00Z'))).toEqual({
      kind: 'verse',
    });
  });

  it('filtre les versets par thèmes et construit les créneaux + messages écran verrouillé', () => {
    const picked = pickThemeVerseRef(
      [
        { verseRef: 'JHN:14:27', themeId: 'paix' },
        { verseRef: 'HEB:11:1', themeId: 'foi' },
      ],
      ['foi'],
      0.1,
    );
    expect(picked).toEqual({ verseRef: 'HEB:11:1', themeId: 'foi' });

    // Déduplication 24h : exclut les références déjà reçues
    const dedupPicked = pickThemeVerseRef(
      [
        { verseRef: 'JHN:14:27', themeId: 'paix' },
        { verseRef: 'PHP:4:7', themeId: 'paix' },
      ],
      ['paix'],
      0,
      new Set(['JHN:14:27']),
    );
    expect(dedupPicked).toEqual({ verseRef: 'PHP:4:7', themeId: 'paix' });

    // Si toutes les références du thème ont déjà été envoyées dans les 24h, retombe sur le pool du thème
    const fallbackPicked = pickThemeVerseRef(
      [{ verseRef: 'JHN:14:27', themeId: 'paix' }],
      ['paix'],
      0,
      new Set(['JHN:14:27']),
    );
    expect(fallbackPicked).toEqual({ verseRef: 'JHN:14:27', themeId: 'paix' });

    const payload = buildPushNotificationPayload(
      { kind: 'prayer', slot: { key: 'angelus12', time: '12:00', label: 'Angélus de midi' } },
      {
        id: 'fr_crampon:PSA:23:1',
        translationCode: 'fr_crampon',
        bookCode: 'PSA',
        bookName: 'Psaumes',
        chapterNumber: 23,
        verseNumber: 1,
        text: 'Yahweh est mon berger.',
      },
    );
    expect(payload.title).toBe('Kédem • Angélus de midi');
    expect(payload.body).toContain('Psaumes 23, 1');

    const slots = buildPrayerSchedules({
      id: 'default',
      installId: 'install-12345678',
      language: 'fr',
      fontSize: 'md',
      verseFrequency: 3,
      windowStart: '06:00',
      windowEnd: '21:00',
      selectedThemes: ['paix'],
      customPrayerTime: '15:00',
      customPrayerEnabled: true,
      prayerPresets: { morning: true, angelus12: true, angelus18: false, evening: false },
      liturgyViewMode: 'gospel_only',
      ambiance: 'auto',
      onboardingCompleted: true,
      emotionalState: 'anxieux',
    });
    expect(slots).toHaveLength(3);
    expect(slots.map((s) => s.time)).toEqual(['06:00', '12:00', '15:00']);

    expect(EMOTIONAL_STATES.length).toBe(6);
    expect(getEmotionalStateById('anxieux')?.recommendedThemes).toEqual(['paix', 'esperance', 'priere']);
    expect(getEmotionalStateById('eprouve')?.recommendedThemes).toContain('force');
    expect(SPIRITUAL_GOALS).toHaveLength(12);
    expect(CHRISTIAN_TRADITIONS.length).toBeGreaterThanOrEqual(4);
    expect(isLiturgyPrimaryForTradition('catholique')).toBe(true);
    expect(isLiturgyPrimaryForTradition('baptiste')).toBe(false);
    expect(
      computeRecommendedThemes({
        goals: ['overcome_trial', 'find_peace'],
        godRelations: ['in_storm'],
        faithVisions: ['inner_peace'],
      }),
    ).toContain('force');
  });
});
