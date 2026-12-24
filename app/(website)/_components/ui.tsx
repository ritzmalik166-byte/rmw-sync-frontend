"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Loader({ text = "Loading…" }: { text?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
      {text}
    </span>
  );
}

type InputProps = {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  autoComplete?: string;
};

export function Input({ label, name, type = "text", value, onChange, required = false, autoComplete }: InputProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  return (
    <div>
      <label htmlFor={name} className="field-label">{label}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={isPassword && visible ? "text" : type}
          value={value}
          required={required}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
          className={`field ${isPassword ? "pr-12" : ""}`}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[var(--muted)] hover:text-[var(--ink)]"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
          </button>
        ) : null}
      </div>
    </div>
  );
}

type ModalProps = { isOpen: boolean; title: string; message: string; buttonLabel: string; onClose: () => void };

export function Modal({ isOpen, title, message, buttonLabel, onClose }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isOpen) ref.current?.showModal();
    else ref.current?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      className="dialog dialog-small"
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="rounded-2xl bg-white p-6 sm:p-7">
        <h2 id="modal-title" className="t-h3">{title}</h2>
        <p className="t-body mt-2">{message}</p>
        <button type="button" className="btn btn-primary mt-6 w-full" onClick={onClose}>{buttonLabel}</button>
      </div>
    </dialog>
  );
}
