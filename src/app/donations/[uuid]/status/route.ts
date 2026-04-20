import { NextResponse } from "next/server";

import { toErrorResponse, updateDonationStatus } from "@/lib/donations/store";

interface DonationStatusRouteContext {
  params: Promise<{ uuid: string }>;
}

export async function PATCH(request: Request, context: DonationStatusRouteContext) {
  try {
    const { uuid } = await context.params;
    const payload = await request.json();
    const donation = updateDonationStatus(uuid, payload);

    return NextResponse.json(donation);
  } catch (error) {
    const { statusCode, message } = toErrorResponse(error);
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
