import { getWriteClient } from '@/sanity/lib/client';
import {
  DEFAULT_ENGAGEMENT_SETTINGS,
  ENGAGEMENT_SETTINGS_ID,
  type EngagementSettingsDoc,
} from '@/lib/engagement-defaults';

const EXISTING_QUERY = /* groq */ `
  *[_type == "engagementSettings"][0]{
    _id,
    wifiName,
    wifiPassword,
    bankName,
    accountTitle,
    accountNumber,
    pointsPerUnit,
    quizQuestions
  }
`;

function isBlank(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0;
}

/** Create or fill missing demo engagement settings. Never overwrites owner values. */
export async function ensureEngagementSettings(): Promise<EngagementSettingsDoc> {
  let writeClient;
  try {
    writeClient = getWriteClient();
  } catch {
    return { ...DEFAULT_ENGAGEMENT_SETTINGS };
  }
  const existing = await writeClient.fetch<EngagementSettingsDoc | null>(
    EXISTING_QUERY
  );

  if (!existing) {
    await writeClient.createIfNotExists(DEFAULT_ENGAGEMENT_SETTINGS);
    return { ...DEFAULT_ENGAGEMENT_SETTINGS };
  }

  const patch: Record<string, unknown> = {};
  if (isBlank(existing.wifiName)) patch.wifiName = DEFAULT_ENGAGEMENT_SETTINGS.wifiName;
  if (isBlank(existing.wifiPassword)) {
    patch.wifiPassword = DEFAULT_ENGAGEMENT_SETTINGS.wifiPassword;
  }
  if (isBlank(existing.bankName)) patch.bankName = DEFAULT_ENGAGEMENT_SETTINGS.bankName;
  if (isBlank(existing.accountTitle)) {
    patch.accountTitle = DEFAULT_ENGAGEMENT_SETTINGS.accountTitle;
  }
  if (isBlank(existing.accountNumber)) {
    patch.accountNumber = DEFAULT_ENGAGEMENT_SETTINGS.accountNumber;
  }
  if (
    typeof existing.pointsPerUnit !== 'number' ||
    !Number.isFinite(existing.pointsPerUnit)
  ) {
    patch.pointsPerUnit = DEFAULT_ENGAGEMENT_SETTINGS.pointsPerUnit;
  }
  if (!existing.quizQuestions || existing.quizQuestions.length === 0) {
    patch.quizQuestions = DEFAULT_ENGAGEMENT_SETTINGS.quizQuestions;
  }

  if (Object.keys(patch).length > 0) {
    await writeClient.patch(existing._id || ENGAGEMENT_SETTINGS_ID).set(patch).commit();
    return { ...existing, ...patch };
  }

  return existing;
}
