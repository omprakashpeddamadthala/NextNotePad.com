import { z } from "zod";

/**
 * Standard UPI Virtual Payment Address (VPA): e.g. `9848149507@upi`, `name@okicici`.
 */
export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z0-9]{2,64}$/;

/**
 * Telegram username: optional leading `@`, 5-32 alphanumeric or underscore characters.
 */
export const TELEGRAM_HANDLE_REGEX = /^@?[a-zA-Z0-9_]{5,32}$/;

export function normalizeTelegramHandle(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

export const addSupportUpiSchema = z.object({
  upiId: z
    .string()
    .trim()
    .min(5, "Enter a valid UPI ID (e.g. 9848149507@upi)")
    .max(320, "UPI ID is too long")
    .regex(UPI_ID_REGEX, "Enter a valid UPI ID (e.g. 9848149507@upi)"),
  label: z
    .string()
    .trim()
    .max(60, "Label must be 60 characters or less")
    .nullable()
    .optional(),
});

export const updateSupportContactSchema = z.object({
  telegram: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || TELEGRAM_HANDLE_REGEX.test(v),
      "Enter a valid Telegram username (e.g. @nextnotepad)",
    )
    .nullable(),
});
