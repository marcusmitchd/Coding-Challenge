import { NextResponse } from "next/server";

import { getDonation } from "@/lib/donations/store";

interface DonationRouteContext {
  params: Promise<{ uuid: string }>;
}

export async function GET(_: Request, context: DonationRouteContext) {
  const { uuid } = await context.params;
  const donation = getDonation(uuid);

  if (!donation) {
    return NextResponse.json({ error: "Donation not found" }, { status: 404 });
  }

  return NextResponse.json(donation);
}
