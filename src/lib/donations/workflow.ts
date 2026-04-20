import type { DonationStatus } from "@/lib/donations/types";

const allowedTransitions: Record<DonationStatus, DonationStatus[]> = {
  new: ["pending"],
  pending: ["success", "failure"],
  success: [],
  failure: []
};

export function getAllowedNextStatuses(status: DonationStatus): DonationStatus[] {
  return allowedTransitions[status];
}
