"use client";

import Button from "@/components/website/ui/Button";

type ModalProps = {
  isOpen: boolean;
  title: string;
  message: string;
  buttonLabel: string;
  onClose: () => void;
};

export default function Modal({
  isOpen,
  title,
  message,
  buttonLabel,
  onClose,
}: ModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#082B4D]/50 px-4 backdrop-blur-sm">
      <div className="lp-card-in w-full max-w-md overflow-hidden rounded-3xl border-t-4 border-[#D0922A] bg-white p-7 shadow-[0_40px_80px_-30px_rgba(8,43,77,0.6)]">
        <h3 className="font-display text-xl font-semibold text-[#082B4D]">{title}</h3>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <Button className="mt-6 w-full" onClick={onClose}>
          {buttonLabel}
        </Button>
      </div>
    </div>
  );
}
