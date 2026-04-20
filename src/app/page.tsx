import { DonationsDashboard } from "@/components/donations-dashboard";
import { listDonations } from "@/lib/donations/store";

export default function HomePage() {
  return <DonationsDashboard initialDonations={listDonations()} />;
}
