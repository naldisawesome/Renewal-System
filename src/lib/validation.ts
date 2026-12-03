import { z } from "zod";
import { parseIsoDay } from "./dates";

// Shared password complexity rule: at least 8 characters, one uppercase,
// one lowercase, one number. Applied everywhere a password is set
// (register, admin-created accounts, change-password) rather than only
// checking length.
const passwordComplexity = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[a-z]/, "Password must include a lowercase letter")
  .regex(/[A-Z]/, "Password must include an uppercase letter")
  .regex(/[0-9]/, "Password must include a number");

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().email("Enter a valid email"),
  password: passwordComplexity,
});

export const uploadMetaSchema = z.object({
  company: z.enum(["CACTUS", "BLANKET"]),
});

export const allocateSchema = z.object({
  renewalIds: z.array(z.string().cuid()).min(1, "Select at least one renewal").max(1000, "Select up to 1,000 renewals at a time"),
  assignAs: z.enum(["ADVISER", "UNDERWRITER"]).default("ADVISER"),
  userId: z.string().cuid().nullable(),
  /** A line for the person taking over; saved as a note on each renewal. */
  note: z.string().trim().max(500).optional(),
});

export const bulkDeleteSchema = z.object({
  renewalIds: z.array(z.string().cuid()).min(1, "Select at least one renewal").max(1000, "Select up to 1,000 renewals at a time"),
});

export const statusUpdateSchema = z.object({
  status: z.enum([
    "UNASSIGNED",
    "ASSIGNED",
    "IN_PROGRESS",
    "QUOTED",
    "CONTACTED",
    "RENEWED",
    "CANCELLED",
    "LAPSED",
  ]),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(4000),
  mentionedUserIds: z.array(z.string().cuid()).max(20).optional().default([]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: passwordComplexity,
});

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().email("Enter a valid email"),
  role: z.enum(["SUPER_ADMIN", "ADVISER", "POLICY_SERVICE_ASSOCIATE", "UNDERWRITER", "MANAGER"]),
  password: passwordComplexity,
});

export const updateUserSchema = z.object({
  // Name and email come from Google sign-in and can't be edited; they are accepted only if unchanged.
  firstName: z.string().trim().max(60).optional(),
  lastName: z.string().trim().max(60).optional(),
  email: z.string().optional(),
  role: z.enum(["SUPER_ADMIN", "ADVISER", "POLICY_SERVICE_ASSOCIATE", "UNDERWRITER", "MANAGER"]),
  showExtras: z.boolean().optional(),
  // Teams (added 2026-12-03): the teams this person is in, and for a Manager the teams they manage.
  teams: z.array(z.enum(["DOMESTIC", "COMMERCIAL"])).max(2).optional(),
  managesTeams: z.array(z.enum(["DOMESTIC", "COMMERCIAL"])).max(2).optional(),
});

export const avatarUploadSchema = z.object({
  // A base64 data URL, e.g. "data:image/jpeg;base64,....". Capped well below
  // the 5MB Postgres-friendly range since the client resizes/compresses the
  // image before sending it.
  image: z
    .string()
    .refine((v) => /^data:image\/(png|jpeg|jpg|webp);base64,/.test(v), "Unsupported image format")
    .refine((v) => v.length <= 2_000_000, "Image is too large"),
});

const optionalString = z
  .string()
  .max(500)
  .optional()
  .or(z.literal(""))
  .transform((v) => (v ? v : undefined));

const optionalDateString = z
  .string()
  .optional()
  .or(z.literal(""))
  .refine((v) => !v || parseIsoDay(v.slice(0, 10)) !== null, "Enter a real date")
  .transform((v) => (v ? v : undefined));

export const renewalCreateSchema = z.object({
  clientName: z.string().min(1, "Client name is required").max(300),
  policyNumber: z.string().min(1, "Policy number is required").max(200),
  company: z.enum(["CACTUS", "BLANKET"]),
  bookType: z.enum(["RENEWALS", "CONTRACT_WORKS"]),
  insurer: optionalString,
  classOfRisk: optionalString,
  policyDescription: optionalString,
  classification: optionalString,
  referenceCode: optionalString,
  serviceTeam: optionalString,
  policyTeam: optionalString,
  authRepBroker: optionalString,
  paymentPlan: optionalString,
  policyCategory1: optionalString,
  startDate: optionalDateString,
  renewalDate: optionalDateString,
  invoiceTotal: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : Number(v)))
    .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v < 1e10), "Enter the invoice total as a number"),
  contactName: optionalString,
  contactEmail: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v ? v : undefined))
    .refine((v) => v === undefined || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid contact email"),
  contactPhone: z.string().trim().max(50, "Phone number is too long").optional().or(z.literal("")).transform((v) => (v ? v : undefined)),
  clientAddress: optionalString,
});

export const renewalUpdateSchema = renewalCreateSchema;

/** The real outcome, sent with a move to Renewed, Cancelled or Lapsed. */
export const outcomeSchema = z.object({
  premium: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === "" || v === undefined || v === null ? undefined : Number(v)))
    .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v < 1e10), "Enter the renewed premium as a number"),
  insurer: z.string().trim().max(200).optional().transform((v) => (v ? v : undefined)),
  reason: z.string().trim().max(100).optional().transform((v) => (v ? v : undefined)),
  note: z.string().trim().max(2000).optional().transform((v) => (v ? v : undefined)),
});

export const quoteSchema = z.object({
  premium: z
    .union([z.string(), z.number()])
    .optional()
    .transform((v) => (v === "" || v === undefined || v === null ? undefined : Number(v)))
    .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v < 1e10), "Enter the quoted premium as a number"),
});

export const statusWithOutcomeSchema = statusUpdateSchema.extend({ outcome: outcomeSchema.optional(), quote: quoteSchema.optional() });

export const bulkFollowUpSchema = z.object({
  renewalIds: z.array(z.string().min(1)).min(1, "Select at least one renewal").max(500),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
    .refine((v) => parseIsoDay(v) !== null, "Choose a real date")
    .nullable(),
  note: z.string().trim().max(300).optional().transform((v) => (v ? v : undefined)),
});

export const followUpSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
    .refine((v) => parseIsoDay(v) !== null, "Choose a real date")
    .nullable(),
  note: z.string().trim().max(300).optional().transform((v) => (v ? v : undefined)),
});

export const reassignSchema = z.object({
  fromUserId: z.string().min(1),
  toUserId: z.string().min(1),
  as: z.enum(["ADVISER", "UNDERWRITER"]),
  /** Only renewals still being worked on (default), or every renewal including finished ones. */
  scope: z.enum(["OPEN", "ALL"]).default("OPEN"),
  dryRun: z.boolean().optional(),
  /** A line for the person taking over; saved as a note on each renewal. */
  note: z.string().trim().max(500).optional(),
});

export const transferRequestSchema = z.object({
  reason: z.string().trim().max(300, "Keep the reason under 300 characters").optional(),
});

export const transferDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "DECLINE"]),
  note: z.string().trim().max(300).optional(),
});
