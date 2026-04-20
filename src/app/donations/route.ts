import { NextResponse } from "next/server";

import { createDonation, listDonations, toErrorResponse } from "@/lib/donations/store";

export async function GET() {
  return NextResponse.json({ donations: listDonations() });
}

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const donation = createDonation(payload);

    return NextResponse.json(donation, { status: 201 });
  } catch (error) {
    const { statusCode, message } = toErrorResponse(error);
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
