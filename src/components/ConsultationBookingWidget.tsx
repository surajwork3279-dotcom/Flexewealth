"use client";

import { FormEvent, useState } from "react";
import { WHATSAPP_URL } from "@/data/content";

const DATE_OPTIONS = ["Mon, 14 Dec", "Tue, 15 Dec", "Wed, 16 Dec"];

const TIME_OPTIONS = [
  { label: "11:00 AM", value: "11:00 AM IST" },
  { label: "02:30 PM", value: "02:30 PM IST" },
  { label: "04:30 PM", value: "04:30 PM IST" },
];

const MANDATE_OPTIONS = [
  "Real Estate Investments (Acquisition / Exit)",
  "Property Monetization (Invest-to-Lease / Leased-to-Divest)",
  "Property Management & Upkeep",
  "Corporate Tenant Representation",
  "Family Office / HNI Portfolio Review",
];

export function ConsultationBookingWidget() {
  const [selectedDate, setSelectedDate] = useState(DATE_OPTIONS[0]);
  const [selectedTime, setSelectedTime] = useState(TIME_OPTIONS[0].value);
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientMandate, setClientMandate] = useState(MANDATE_OPTIONS[0]);
  const [confirmationSummary, setConfirmationSummary] = useState<string | null>(
    null
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = clientName.trim();
    const email = clientEmail.trim();
    if (!name || !email) return;

    setConfirmationSummary(
      `Thank you, ${name}. Your 30-minute private video consultation with Suraj Sharma is scheduled for ${selectedDate} at ${selectedTime} (${clientMandate}). A calendar invite has been sent to ${email}.`
    );
  };

  const handleReset = () => {
    setConfirmationSummary(null);
    setClientName("");
    setClientEmail("");
    setClientMandate(MANDATE_OPTIONS[0]);
  };

  return (
    <div className="lg:col-span-6 flex flex-col gap-5">
      <div className="rounded-lg bg-light-surface border border-light-outline-variant p-6 md:p-8 flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant pb-5">
          <div className="flex flex-col gap-1">
            <span
              className="font-label text-label-md text-light-primary uppercase tracking-wider"
              data-design-text-token="label-md"
            >
              Google Meet / Zoom
            </span>
            <h3
              className="font-headline text-headline-sm text-light-on-surface"
              data-design-text-token="headline-sm"
            >
              30-Minute Portfolio Strategy Video Call
            </h3>
            <p
              className="font-body text-body-sm text-light-on-surface-variant"
              data-design-text-token="body-sm"
            >
              With Suraj Sharma • Principal Portfolio Manager
            </p>
          </div>
          <div className="w-10 h-10 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
            <span
              className="material-symbols-outlined text-[22px]"
              aria-hidden="true"
            >
              calendar_month
            </span>
          </div>
        </div>

        {/* Booking Form State */}
        <div
          id="booking-form-container"
          hidden={!!confirmationSummary}
          className="flex flex-col gap-5"
        >
          {/* Date Selector */}
          <div className="flex flex-col gap-2">
            <span
              className="font-label text-label-md text-light-on-surface"
              data-design-text-token="label-md"
            >
              Select a Date
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {DATE_OPTIONS.map((date) => {
                const isSelected = selectedDate === date;
                return (
                  <button
                    key={date}
                    type="button"
                    data-date={date}
                    onClick={() => setSelectedDate(date)}
                    className={`booking-date-btn rounded border px-3 py-2.5 text-center font-label text-label-md tabular-nums transition-colors duration-state-change ${
                      isSelected
                        ? "border-light-primary bg-light-primary-container text-light-on-primary-container"
                        : "border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-outline"
                    }`}
                  >
                    {date}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Selector */}
          <div className="flex flex-col gap-2">
            <span
              className="font-label text-label-md text-light-on-surface"
              data-design-text-token="label-md"
            >
              Select Time (IST)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {TIME_OPTIONS.map((slot) => {
                const isSelected = selectedTime === slot.value;
                return (
                  <button
                    key={slot.value}
                    type="button"
                    data-time={slot.value}
                    onClick={() => setSelectedTime(slot.value)}
                    className={`booking-time-btn rounded border px-3 py-2 text-center font-label text-label-md tabular-nums transition-colors duration-state-change ${
                      isSelected
                        ? "border-light-primary bg-light-primary-container text-light-on-primary-container"
                        : "border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-outline"
                    }`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Client Details */}
          <form
            id="consultation-form"
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 pt-1"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="client-name"
                  className="block font-label text-label-md text-light-on-surface mb-1"
                >
                  Your Name
                </label>
                <input
                  id="client-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g., Vikramaditya Rao"
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
              <div>
                <label
                  htmlFor="client-email"
                  className="block font-label text-label-md text-light-on-surface mb-1"
                >
                  Work / Private Email
                </label>
                <input
                  id="client-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="name@familyoffice.in"
                  className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="client-mandate"
                className="block font-label text-label-md text-light-on-surface mb-1"
              >
                Mandate Focus
              </label>
              <select
                id="client-mandate"
                value={clientMandate}
                onChange={(e) => setClientMandate(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {MANDATE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded bg-light-primary text-light-on-primary px-4 sm:px-6 py-3 font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                videocam
              </span>
              <span data-design-text-token="label-lg">
                Confirm Video Consultation
              </span>
            </button>
          </form>
        </div>

        {/* Confirmation State (Hidden by default) */}
        <div
          id="booking-confirmation"
          hidden={!confirmationSummary}
          className="rounded-md bg-light-primary-container border border-light-primary p-6 flex flex-col gap-3"
        >
          <div className="flex items-center gap-2 text-light-on-primary-container">
            <span
              className="material-symbols-outlined text-[24px]"
              aria-hidden="true"
            >
              check_circle
            </span>
            <h4
              className="font-title text-title-lg"
              data-design-text-token="title-lg"
            >
              Consultation Request Confirmed
            </h4>
          </div>
          <p
            id="confirmation-summary"
            className="font-body text-body-md text-light-on-primary-container"
            data-design-text-token="body-md"
          >
            {confirmationSummary}
          </p>
          <button
            id="reset-booking-btn"
            type="button"
            onClick={handleReset}
            className="w-fit font-label text-label-md text-light-primary underline hover:text-light-primary-hover mt-1"
          >
            Schedule another time
          </button>
        </div>
      </div>

      {/* WhatsApp Fallback */}
      <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <p
            className="font-title text-title-md text-light-on-surface"
            data-design-text-token="title-md"
          >
            Prefer WhatsApp to coordinate a time?
          </p>
          <p
            className="font-body text-body-sm text-light-on-surface-variant"
            data-design-text-token="body-sm"
          >
            Direct line for principals and executive assistants.
          </p>
        </div>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded bg-light-surface text-light-on-surface border border-light-outline-variant px-4 py-2.5 font-label text-label-lg hover:border-light-primary hover:text-light-primary transition-colors duration-state-change shrink-0"
        >
          <span
            className="material-symbols-outlined text-[18px] text-light-primary"
            aria-hidden="true"
          >
            chat
          </span>
          <span data-design-text-token="label-lg">+91 98995 57876</span>
        </a>
      </div>
    </div>
  );
}
