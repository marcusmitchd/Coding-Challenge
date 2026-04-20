"use client";

import { useMemo, useState } from "react";

import { formatCurrency, formatDate } from "@/lib/donations/format";
import { getAllowedNextStatuses } from "@/lib/donations/workflow";
import type {
  Donation,
  DonationStatus,
  DonationsResponse,
  PaymentMethod
} from "@/lib/donations/types";

interface ApiErrorResponse {
  error: string;
}

const PAYMENT_METHODS: Array<PaymentMethod | "all"> = ["all", "cc", "ach", "crypto", "venmo"];
const STATUSES: Array<DonationStatus | "all"> = ["all", "new", "pending", "success", "failure"];

interface DonationsDashboardProps {
  initialDonations: Donation[];
}

export function DonationsDashboard({ initialDonations }: DonationsDashboardProps) {
  const [donations, setDonations] = useState<Donation[]>(initialDonations);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<DonationStatus | "all">("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "all">("all");
  const [activeDonationUuid, setActiveDonationUuid] = useState<string | null>(null);

  async function loadDonations() {
    try {
      const response = await fetch("/donations", { cache: "no-store" });
      const payload = (await response.json()) as DonationsResponse | ApiErrorResponse;

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Failed to load donations");
      }

      setDonations(payload.donations);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load donations");
    } finally {
      setIsLoading(false);
    }
  }

  const filteredDonations = useMemo(() => {
    return donations.filter((donation) => {
      const matchesStatus = statusFilter === "all" || donation.status === statusFilter;
      const matchesPayment = paymentFilter === "all" || donation.paymentMethod === paymentFilter;

      return matchesStatus && matchesPayment;
    });
  }, [donations, paymentFilter, statusFilter]);

  const summary = useMemo(() => {
    return filteredDonations.reduce(
      (accumulator, donation) => {
        accumulator.totalAmount += donation.amount;
        accumulator.byStatus[donation.status] += 1;
        return accumulator;
      },
      {
        totalAmount: 0,
        byStatus: {
          new: 0,
          pending: 0,
          success: 0,
          failure: 0
        }
      }
    );
  }, [filteredDonations]);

  async function updateStatus(uuid: string, status: DonationStatus) {
    setActiveDonationUuid(uuid);

    try {
      const response = await fetch(`/donations/${uuid}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      const payload = (await response.json()) as Donation | ApiErrorResponse;
      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Failed to update donation");
      }

      setDonations((currentDonations) =>
        currentDonations.map((donation) => (donation.uuid === uuid ? payload : donation))
      );
      setError(null);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Failed to update donation");
    } finally {
      setActiveDonationUuid(null);
    }
  }

  return (
    <div className="dashboard-shell">
      <section className="hero-card">
        <div>
          <p className="eyebrow">Internal Operations Dashboard</p>
          <h1>Every.org Donation Processor</h1>
          <p className="hero-copy">
            Review manual donations, monitor processing state, and move only through allowed
            status transitions.
          </p>
        </div>
        <button
          className="secondary-button"
          onClick={() => {
            setIsLoading(true);
            void loadDonations();
          }}
          type="button"
        >
          Refresh
        </button>
      </section>

      <section className="summary-grid">
        <article className="summary-card">
          <span>Total donations</span>
          <strong>{filteredDonations.length}</strong>
        </article>
        <article className="summary-card">
          <span>Total amount</span>
          <strong>{formatCurrency(summary.totalAmount)}</strong>
        </article>
        <article className="summary-card">
          <span>Successful</span>
          <strong>{summary.byStatus.success}</strong>
        </article>
        <article className="summary-card">
          <span>Failures</span>
          <strong>{summary.byStatus.failure}</strong>
        </article>
      </section>

      <section className="filters-card">
        <div className="filter-group">
          <label htmlFor="status-filter">Status</label>
          <select
            id="status-filter"
            onChange={(event) => setStatusFilter(event.target.value as DonationStatus | "all")}
            value={statusFilter}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="payment-filter">Payment method</label>
          <select
            id="payment-filter"
            onChange={(event) => setPaymentFilter(event.target.value as PaymentMethod | "all")}
            value={paymentFilter}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error ? <p className="error-banner">{error}</p> : null}

      <section className="table-card">
        {isLoading ? (
          <p className="empty-state">Loading donations...</p>
        ) : filteredDonations.length === 0 ? (
          <p className="empty-state">No donations match the current filters.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>UUID</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Nonprofit</th>
                  <th>Donor</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDonations.map((donation) => {
                  const nextStatuses = getAllowedNextStatuses(donation.status);

                  return (
                    <tr key={donation.uuid}>
                      <td className="mono-cell">{donation.uuid}</td>
                      <td>{formatCurrency(donation.amount)}</td>
                      <td>
                        <span className="pill neutral">{donation.paymentMethod}</span>
                      </td>
                      <td>{donation.nonprofitId}</td>
                      <td>{donation.donorId}</td>
                      <td>
                        <span className={`pill status-${donation.status}`}>{donation.status}</span>
                      </td>
                      <td>{formatDate(donation.createdAt)}</td>
                      <td>{formatDate(donation.updatedAt)}</td>
                      <td>
                        <div className="actions">
                          {nextStatuses.length === 0 ? (
                            <span className="no-actions">No further actions</span>
                          ) : (
                            nextStatuses.map((nextStatus) => (
                              <button
                                className="primary-button"
                                disabled={activeDonationUuid === donation.uuid}
                                key={nextStatus}
                                onClick={() => void updateStatus(donation.uuid, nextStatus)}
                                type="button"
                              >
                                {activeDonationUuid === donation.uuid
                                  ? "Saving..."
                                  : `Mark ${nextStatus}`}
                              </button>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
