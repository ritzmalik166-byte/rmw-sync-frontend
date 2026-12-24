"use client";

import { useEffect, useState } from "react";

import Button from "@/components/website/ui/Button";
import Loader from "@/components/website/ui/Loader";
import { type ApiError, type OtpChannel, type OtpLogin, sendLoginOtp, verifyLoginOtp } from "@/services/auth";

const CHANNEL_LABEL = { sms: "Mobile number", email: "Email" } as const;

type LoginOtpStepProps = {
  login: OtpLogin;
  onVerified: (token: string) => Promise<void>;
  onBack: () => void;
};

/** Second step of the login: pick SMS or email, then enter the code. */
export default function LoginOtpStep({ login, onVerified, onBack }: LoginOtpStepProps) {
  const [channel, setChannel] = useState<OtpChannel["channel"]>(login.channels[0].channel);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (kind: "send" | "verify", work: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    setError("");
    try {
      await work();
    } catch (e) {
      const apiError = e as ApiError;
      setError(apiError.status ? apiError.message : "Could not reach the server. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const send = () =>
    run("send", async () => {
      const sent = await sendLoginOtp(login.login_token, channel);
      setSentTo(sent.sent_to);
      setOtp("");
      setWait(sent.wait_seconds);
    });

  const verify = () =>
    run("verify", async () => {
      const { token } = await verifyLoginOtp(login.login_token, otp);
      await onVerified(token);
    });

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void (sentTo ? verify() : send());
      }}
    >
      {sentTo ? (
        <div>
          <label htmlFor="otp" className="mb-1.5 block text-sm font-semibold text-[#082B4D]">
            Enter the 6-digit code sent to {sentTo}
          </label>
          <input
            id="otp"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={6}
            pattern="[0-9]{6}"
            placeholder="000000"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-center text-lg font-semibold tracking-[0.5em] text-[#082B4D] outline-none transition placeholder:text-slate-300 focus:border-[#D0922A] focus:bg-white focus:ring-4 focus:ring-[#D0922A]/15"
          />
        </div>
      ) : (
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-semibold text-[#082B4D]">Where should we send your login code?</legend>
          {login.channels.map((option) => (
            <label
              key={option.channel}
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm text-[#082B4D] transition hover:border-[#D0922A]/50 has-[:checked]:border-[#D0922A] has-[:checked]:bg-white"
            >
              <input
                type="radio"
                name="channel"
                value={option.channel}
                checked={channel === option.channel}
                onChange={() => setChannel(option.channel)}
                className="accent-[#D0922A]"
              />
              <span>
                <span className="block font-semibold">{CHANNEL_LABEL[option.channel]}</span>
                <span className="text-slate-500">{option.sent_to}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={busy !== null || (sentTo !== null && otp.length !== 6)}>
        {busy ? <Loader text={busy === "send" ? "Sending..." : "Verifying..."} /> : sentTo ? "Verify and login" : "Send code"}
      </Button>

      <div className="flex flex-wrap justify-between gap-3 text-sm font-semibold text-[#B47A1E]">
        <button type="button" onClick={onBack} className="hover:underline">
          Back to login
        </button>
        {sentTo ? (
          <>
            {login.channels.length > 1 ? (
              <button type="button" onClick={() => { setSentTo(null); setError(""); }} className="hover:underline">
                Use another option
              </button>
            ) : null}
            <button type="button" onClick={() => void send()} disabled={wait > 0 || busy !== null} className="hover:underline disabled:opacity-60">
              {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
            </button>
          </>
        ) : null}
      </div>
    </form>
  );
}
