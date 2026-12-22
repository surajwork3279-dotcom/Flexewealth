"use client";

import {
  type InquiryType,
  useInquiryModal,
} from "@/components/InquiryModalProvider";

interface InquiryTriggerButtonProps {
  type: InquiryType;
  context?: string;
  className?: string;
  children: React.ReactNode;
}

export function InquiryTriggerButton({
  type,
  context,
  className,
  children,
}: InquiryTriggerButtonProps) {
  const { openInquiryModal } = useInquiryModal();

  return (
    <button
      type="button"
      onClick={() => openInquiryModal(type, context)}
      className={className}
    >
      {children}
    </button>
  );
}
