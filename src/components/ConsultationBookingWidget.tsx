import { CalBookingEmbed } from "@/components/CalBookingEmbed";
import { WHATSAPP_URL } from "@/data/content";

export function ConsultationBookingWidget() {
  return (
    <div className="lg:col-span-6 flex flex-col gap-5">
      {/* Consultation Header Strip */}
      <div className="flex items-start justify-between gap-4">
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
        <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
          <span
            className="material-symbols-outlined text-[20px]"
            aria-hidden="true"
          >
            calendar_month
          </span>
        </div>
      </div>

      {/* Live Cal.com Booking Embed */}
      <CalBookingEmbed />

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
          className="inline-flex items-center justify-center gap-2 rounded bg-light-surface text-light-on-surface border border-light-outline-variant px-4 py-2.5 min-h-10 font-label text-label-lg hover:border-light-primary hover:text-light-primary transition-colors duration-state-change shrink-0"
        >
          <span
            className="material-symbols-outlined text-[18px] text-light-primary"
            aria-hidden="true"
          >
            chat
          </span>
          <span data-design-text-token="label-lg">Chat on WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
