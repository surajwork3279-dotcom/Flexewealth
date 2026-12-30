"use client";

import {
  createContext,
  FormEvent,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type InquiryType = "partner" | "careers";

interface InquiryModalContextValue {
  openInquiryModal: (type: InquiryType, contextLabel?: string) => void;
  closeInquiryModal: () => void;
}

const InquiryModalContext = createContext<InquiryModalContextValue | null>(
  null
);

export function useInquiryModal() {
  const ctx = useContext(InquiryModalContext);
  if (!ctx) {
    throw new Error(
      "useInquiryModal must be used inside InquiryModalProvider."
    );
  }
  return ctx;
}

const MODAL_COPY: Record<
  InquiryType,
  { eyebrow: string; title: string; subtitle: string; notesPlaceholder: string; submitLabel: string }
> = {
  partner: {
    eyebrow: "PARTNER WITH US",
    title: "Partner With Us (Family Offices & HNIs)",
    subtitle:
      "Share your contact details and portfolio mandate objectives. Our principal desk will follow up confidentially.",
    notesPlaceholder:
      "Tell us briefly about your portfolio goals, asset class focus, or mandate timeline...",
    submitLabel: "Submit Partnership Inquiry",
  },
  careers: {
    eyebrow: "CAREERS AT FLEXEWEALTH",
    title: "Explore Careers at Flexewealth",
    subtitle:
      "Share your details and background to connect with our Gurugram advisory and asset stewardship team.",
    notesPlaceholder:
      "Share your role of interest, years of experience, LinkedIn profile link, or a brief note...",
    submitLabel: "Submit Career Inquiry",
  },
};

export function InquiryModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [inquiryType, setInquiryType] = useState<InquiryType>("partner");
  const [contextLabel, setContextLabel] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const openInquiryModal = useCallback(
    (type: InquiryType, context = "") => {
      setInquiryType(type);
      setContextLabel(context);
      setError(null);
      setSubmitted(false);
      setIsOpen(true);
    },
    []
  );

  const closeInquiryModal = useCallback(() => {
    setIsOpen(false);
    setError(null);
  }, []);

  // Reset form after closing
  useEffect(() => {
    if (!isOpen && submitted) {
      setName("");
      setEmail("");
      setPhone("");
      setNotes("");
      setSubmitted(false);
    }
  }, [isOpen, submitted]);

  // Escape key & scroll lock while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeInquiryModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeInquiryModal]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: inquiryType,
          context: contextLabel,
          name,
          email,
          phone,
          notes,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Unable to submit your inquiry.");
      }

      // Client-side Web3Forms delivery (free plan requires browser-originated POST)
      const web3FormsKey =
        process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY?.trim() ||
        "faff2ab1-f375-4341-82d6-5bf35509632b";
      const typeLabel =
        inquiryType === "partner"
          ? "Partner With Us"
          : inquiryType === "careers"
            ? "Careers"
            : "General Inquiry";

      await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: web3FormsKey,
          subject: `New Flexewealth ${typeLabel} Submission — ${name.trim()}`,
          from_name: "Flexewealth Website",
          replyto: email.trim(),
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          inquiry_type: typeLabel,
          context: contextLabel || typeLabel,
          message: notes.trim() || "(No additional notes provided)",
        }),
      }).catch(() => undefined);

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your inquiry. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copy = MODAL_COPY[inquiryType];

  return (
    <InquiryModalContext.Provider
      value={{ openInquiryModal, closeInquiryModal }}
    >
      {children}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inquiry-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeInquiryModal();
            }
          }}
          className="fixed inset-0 z-50 bg-light-on-surface/50 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-lg bg-light-surface border border-light-outline-variant shadow-ambient overflow-hidden my-auto">
            {/* Modal Header */}
            <div className="px-6 py-5 bg-light-surface-container-low border-b border-light-outline-variant flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p className="font-label text-label-md tracking-wider uppercase text-light-primary">
                  {copy.eyebrow}
                </p>
                <h2
                  id="inquiry-modal-title"
                  className="font-headline text-headline-sm text-light-on-surface"
                >
                  {contextLabel ? `${copy.title} — ${contextLabel}` : copy.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeInquiryModal}
                aria-label="Close inquiry form"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors duration-state-change shrink-0"
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {submitted ? (
                <div className="rounded-md bg-light-primary-container border border-light-primary p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-2.5 text-light-on-primary-container">
                    <span
                      className="material-symbols-outlined text-[24px] text-light-primary"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <h3 className="font-title text-title-lg">
                      Inquiry Submitted Successfully
                    </h3>
                  </div>
                  <p className="font-body text-body-md text-light-on-primary-container">
                    Thank you,{" "}
                    <strong className="font-semibold">{name}</strong>. Your{" "}
                    {inquiryType === "careers" ? "career" : "partnership"}{" "}
                    inquiry has been received under strict confidentiality. Our
                    team will reach out shortly.
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={closeInquiryModal}
                      className="inline-flex items-center justify-center rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-5 py-2.5 min-h-10 font-label text-label-lg transition-colors duration-state-change"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {copy.subtitle}
                  </p>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-md bg-light-error-container border border-light-error/30 px-4 py-3 flex items-start gap-2.5 text-light-on-error-container"
                    >
                      <span
                        className="material-symbols-outlined text-[18px] text-light-error shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        error
                      </span>
                      <p className="font-body text-body-sm">{error}</p>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block font-label text-label-md text-light-on-surface mb-1.5"
                    >
                      Name <span className="text-light-error">*</span>
                    </label>
                    <input
                      id="inquiry-name"
                      name="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="inquiry-email"
                        className="block font-label text-label-md text-light-on-surface mb-1.5"
                      >
                        Email <span className="text-light-error">*</span>
                      </label>
                      <input
                        id="inquiry-email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your.name@company.com"
                        className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="inquiry-phone"
                        className="block font-label text-label-md text-light-on-surface mb-1.5"
                      >
                        Phone Number <span className="text-light-error">*</span>
                      </label>
                      <input
                        id="inquiry-phone"
                        name="phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-notes"
                      className="block font-label text-label-md text-light-on-surface mb-1.5"
                    >
                      Additional Notes
                    </label>
                    <textarea
                      id="inquiry-notes"
                      name="notes"
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={copy.notesPlaceholder}
                      className="w-full rounded border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={closeInquiryModal}
                      className="rounded border border-light-outline-variant bg-light-surface px-5 py-2.5 min-h-11 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 rounded bg-light-primary hover:bg-light-primary-hover text-light-on-primary px-6 py-2.5 min-h-11 font-label text-label-lg disabled:opacity-60 transition-colors duration-state-change"
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          submitting ? "animate-spin" : ""
                        }`}
                        aria-hidden="true"
                      >
                        {submitting ? "progress_activity" : "send"}
                      </span>
                      <span>{submitting ? "Submitting..." : copy.submitLabel}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </InquiryModalContext.Provider>
  );
}
