import { prisma } from "@/lib/db/prisma";
import { normalizeTelegramHandle } from "@/lib/validation/supportSchemas";

const SINGLETON_ID = "singleton";

export const DEFAULT_SUPPORT_UPI_ID = "9848149507@upi";
export const DEFAULT_SUPPORT_UPI_LABEL = "NextNotePad Developer";
export const DEFAULT_SUPPORT_TELEGRAM = "@nextnotepad";

export interface SupportUpiDto {
  id: string;
  upiId: string;
  label: string | null;
  createdAt: number;
}

export interface SupportConfigDto {
  upis: SupportUpiDto[];
  telegram: string | null;
}

function toDto(row: {
  id: string;
  upiId: string;
  label: string | null;
  createdAt: Date;
}): SupportUpiDto {
  return {
    id: row.id,
    upiId: row.upiId,
    label: row.label,
    createdAt: row.createdAt.getTime(),
  };
}

/**
 * Seeds the default UPI ID (`9848149507@upi`) and Telegram handle (`@nextnotepad`)
 * exactly once. Once `AppConfig.supportUpiInitialized` is `true`, admin deletions
 * stay deleted and will not be re-created automatically.
 */
async function ensureSupportSeeded(): Promise<{ telegram: string | null }> {
  const existing = await prisma.appConfig.findUnique({
    where: { id: SINGLETON_ID },
    select: { supportUpiInitialized: true, supportTelegram: true },
  });

  if (existing?.supportUpiInitialized) {
    return { telegram: existing.supportTelegram };
  }

  const telegram = existing?.supportTelegram ?? DEFAULT_SUPPORT_TELEGRAM;

  await prisma.$transaction(async (tx) => {
    const upiCount = await tx.supportUpi.count();
    if (upiCount === 0) {
      await tx.supportUpi.upsert({
        where: { upiId: DEFAULT_SUPPORT_UPI_ID },
        create: {
          upiId: DEFAULT_SUPPORT_UPI_ID,
          label: DEFAULT_SUPPORT_UPI_LABEL,
        },
        update: {},
      });
    }

    await tx.appConfig.upsert({
      where: { id: SINGLETON_ID },
      create: {
        id: SINGLETON_ID,
        supportUpiInitialized: true,
        supportTelegram: telegram,
      },
      update: {
        supportUpiInitialized: true,
        supportTelegram: telegram,
      },
    });
  });

  return { telegram };
}

export async function getPublicSupportConfig(): Promise<SupportConfigDto> {
  try {
    const { telegram } = await ensureSupportSeeded();
    const rows = await prisma.supportUpi.findMany({
      orderBy: { createdAt: "asc" },
    });
    return {
      upis: rows.map(toDto),
      telegram,
    };
  } catch (err) {
    console.error("[supportConfig] Failed to load support config from DB, using defaults:", err);
    return {
      upis: [
        {
          id: "default-upi",
          upiId: DEFAULT_SUPPORT_UPI_ID,
          label: DEFAULT_SUPPORT_UPI_LABEL,
          createdAt: 0,
        },
      ],
      telegram: DEFAULT_SUPPORT_TELEGRAM,
    };
  }
}

export async function getAdminSupportConfig(): Promise<SupportConfigDto> {
  const { telegram } = await ensureSupportSeeded();
  const rows = await prisma.supportUpi.findMany({
    orderBy: { createdAt: "asc" },
  });
  return {
    upis: rows.map(toDto),
    telegram,
  };
}

export async function addSupportUpi(input: {
  upiId: string;
  label?: string | null;
}): Promise<SupportUpiDto> {
  await ensureSupportSeeded();
  const normalizedUpiId = input.upiId.trim();
  const normalizedLabel = input.label?.trim() || null;

  const created = await prisma.supportUpi.create({
    data: {
      upiId: normalizedUpiId,
      label: normalizedLabel,
    },
  });
  return toDto(created);
}

export async function deleteSupportUpi(id: string): Promise<boolean> {
  await ensureSupportSeeded();
  const existing = await prisma.supportUpi.findUnique({ where: { id } });
  if (!existing) return false;

  await prisma.supportUpi.delete({ where: { id } });
  return true;
}

export async function updateSupportTelegram(
  telegram: string | null,
): Promise<string | null> {
  await ensureSupportSeeded();
  const normalized = normalizeTelegramHandle(telegram);

  await prisma.appConfig.upsert({
    where: { id: SINGLETON_ID },
    create: {
      id: SINGLETON_ID,
      supportUpiInitialized: true,
      supportTelegram: normalized,
    },
    update: {
      supportUpiInitialized: true,
      supportTelegram: normalized,
    },
  });

  return normalized;
}
