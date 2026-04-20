import { seedDonations } from "@/lib/donations/seed";
import { getAllowedNextStatuses } from "@/lib/donations/workflow";
import type {
  Donation,
  DonationInput,
  DonationStatus,
  PaymentMethod
} from "@/lib/donations/types";

const VALID_PAYMENT_METHODS: PaymentMethod[] = ["cc", "ach", "crypto", "venmo"];
const VALID_STATUSES: DonationStatus[] = ["new", "pending", "success", "failure"];

class DonationError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "DonationError";
  }
}

const donationStore = new Map<string, Donation>(
  seedDonations.map((donation) => [donation.uuid, donation])
);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isIsoDate(value: string): boolean {
  const parsed = Date.parse(value);
  return (
    !Number.isNaN(parsed) &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)
  );
}

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return typeof value === "string" && VALID_PAYMENT_METHODS.includes(value as PaymentMethod);
}

function isDonationStatus(value: unknown): value is DonationStatus {
  return typeof value === "string" && VALID_STATUSES.includes(value as DonationStatus);
}

function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new DonationError(`${fieldName} must be a non-empty string`, 400);
  }

  return value;
}

function cloneDonation(donation: Donation): Donation {
  return { ...donation };
}

export function validateCreateDonationPayload(payload: unknown): DonationInput {
  if (!isObject(payload)) {
    throw new DonationError("Request body must be a JSON object", 400);
  }

  const uuid = assertNonEmptyString(payload.uuid, "uuid");
  const nonprofitId = assertNonEmptyString(payload.nonprofitId, "nonprofitId");
  const donorId = assertNonEmptyString(payload.donorId, "donorId");
  const createdAt = assertNonEmptyString(payload.createdAt, "createdAt");

  if (typeof payload.amount !== "number" || !Number.isInteger(payload.amount) || payload.amount <= 0) {
    throw new DonationError("amount must be a positive integer in cents", 400);
  }

  if (payload.currency !== "USD") {
    throw new DonationError('currency must be "USD"', 400);
  }

  if (!isPaymentMethod(payload.paymentMethod)) {
    throw new DonationError("paymentMethod must be one of cc, ach, crypto, venmo", 400);
  }

  if (!isDonationStatus(payload.status)) {
    throw new DonationError("status must be one of new, pending, success, failure", 400);
  }

  if (!isIsoDate(createdAt)) {
    throw new DonationError("createdAt must be a valid ISO datetime string", 400);
  }

  return {
    uuid,
    amount: payload.amount,
    currency: "USD",
    paymentMethod: payload.paymentMethod,
    nonprofitId,
    donorId,
    status: payload.status,
    createdAt
  };
}

export function validateStatusPayload(payload: unknown): DonationStatus {
  if (!isObject(payload)) {
    throw new DonationError("Request body must be a JSON object", 400);
  }

  if (!isDonationStatus(payload.status)) {
    throw new DonationError("status must be one of new, pending, success, failure", 400);
  }

  return payload.status;
}

export function listDonations(): Donation[] {
  return Array.from(donationStore.values())
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .map(cloneDonation);
}

export function getDonation(uuid: string): Donation | null {
  return donationStore.has(uuid) ? cloneDonation(donationStore.get(uuid) as Donation) : null;
}

export function createDonation(payload: unknown): Donation {
  const donationInput = validateCreateDonationPayload(payload);

  if (donationStore.has(donationInput.uuid)) {
    throw new DonationError("Donation with this UUID has already been processed", 409);
  }

  // IHvU4FlcAoJDSBCX8tdPPGWm
  const donation: Donation = {
    ...donationInput,
    updatedAt: donationInput.createdAt
  };

  donationStore.set(donation.uuid, donation);
  return cloneDonation(donation);
}

export function updateDonationStatus(uuid: string, payload: unknown): Donation {
  const nextStatus = validateStatusPayload(payload);
  const donation = donationStore.get(uuid);

  if (!donation) {
    throw new DonationError("Donation not found", 404);
  }

  if (donation.status === nextStatus) {
    throw new DonationError("Donation is already in that status", 409);
  }

  const validNextStatuses = getAllowedNextStatuses(donation.status);
  if (!validNextStatuses.includes(nextStatus)) {
    throw new DonationError(
      `Invalid status transition: ${donation.status} -> ${nextStatus}. Allowed transitions: ${validNextStatuses.join(", ") || "none"}`,
      422
    );
  }

  const updatedDonation: Donation = {
    ...donation,
    status: nextStatus,
    updatedAt: new Date().toISOString()
  };

  donationStore.set(uuid, updatedDonation);
  return cloneDonation(updatedDonation);
}

export function toErrorResponse(error: unknown): { statusCode: number; message: string } {
  if (error instanceof DonationError) {
    return { statusCode: error.statusCode, message: error.message };
  }

  return { statusCode: 500, message: "Unexpected server error" };
}
