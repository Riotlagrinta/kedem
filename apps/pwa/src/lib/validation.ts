import { z } from 'zod';

export const AuthCredentialsSchema = z.object({
  email: z.string().trim().email('Adresse e-mail invalide').max(160),
  password: z.string().min(8, 'Mot de passe de 8 caractères minimum').max(128),
  displayName: z.string().trim().min(1).max(60).optional(),
});

export const PushSubscribeSchema = z.object({
  installId: z.string().trim().min(8).max(128),
  platform: z.enum(['web_ios', 'web_other', 'android']),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(10),
      auth: z.string().min(6),
    }),
  }),
  verseFrequency: z.number().int().min(0).max(12),
  windowStart: z.string().regex(/^\d{2}:\d{2}$/),
  windowEnd: z.string().regex(/^\d{2}:\d{2}$/),
  selectedThemes: z.array(z.string().min(1)).max(12),
  prayerSchedules: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(32),
        time: z.string().regex(/^\d{2}:\d{2}$/),
        label: z.string().trim().min(1).max(80),
      }),
    )
    .max(8)
    .default([]),
  timezone: z.string().min(2).max(64).default('Africa/Lome'),
});

export const DailyCommentSchema = z.object({
  liturgyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  content: z.string().trim().min(2, 'Message trop court').max(1000, 'Maximum 1000 caractères'),
});

export const CommentReportSchema = z.object({
  commentId: z.string().uuid('Identifiant commentaire invalide'),
  reason: z.string().trim().min(3, 'Précisez le motif').max(500),
});

export const SyncItemsSchema = z.object({
  items: z
    .array(
      z.object({
        itemType: z.enum(['bookmark', 'highlight', 'note']),
        verseRef: z.string().trim().min(3).max(40),
        translationCode: z.string().trim().min(2).max(30).default('fr_crampon'),
        color: z.enum(['gold', 'lapis', 'olive', 'terracotta']).nullable().optional(),
        noteText: z.string().max(4000).nullable().optional(),
      }),
    )
    .max(500),
});

export type PushSubscribePayload = z.infer<typeof PushSubscribeSchema>;
