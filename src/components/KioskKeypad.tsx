import { useState } from 'react';

interface KioskNumpadProps {
  title: string;
  subtitle?: string;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit?: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
  securityNote?: string;
}

export function KioskNumpad({
  title,
  subtitle,
  onDigit,
  onBackspace,
  onClear,
  onSubmit,
  submitLabel = 'Continue',
  submitDisabled = false,
  securityNote = 'For your security, do not share your OTP with anyone.',
}: KioskNumpadProps) {
  return (
    <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-sm flex flex-col justify-between gap-4 h-full">
      <div className="text-center">
        <h3 className="font-headline text-title-md text-light-on-surface">{title}</h3>
        {subtitle && (
          <p className="font-body text-label-sm text-light-on-surface-variant mt-0.5">{subtitle}</p>
        )}
        <div className="w-10 h-1 rounded-full brand-bg mx-auto mt-2.5 opacity-80" aria-hidden="true" />
      </div>

      <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant/60 p-3.5 grid grid-cols-3 gap-2.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => onDigit(digit)}
            className="h-14 sm:h-16 rounded-xl bg-light-surface-container-lowest hover:bg-[var(--brand-tint)] border border-light-outline-variant hover:border-[var(--brand-primary)] font-mono text-headline-md text-light-on-surface shadow-xs active:scale-95 transition-transform cursor-pointer select-none"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          onClick={onClear}
          className="h-14 sm:h-16 rounded-xl bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant font-label text-label-lg text-light-on-surface-variant active:scale-95 transition-transform cursor-pointer select-none"
        >
          Clear
        </button>

        <button
          type="button"
          onClick={() => onDigit('0')}
          className="h-14 sm:h-16 rounded-xl bg-light-surface-container-lowest hover:bg-[var(--brand-tint)] border border-light-outline-variant hover:border-[var(--brand-primary)] font-mono text-headline-md text-light-on-surface shadow-xs active:scale-95 transition-transform cursor-pointer select-none"
        >
          0
        </button>

        <button
          type="button"
          onClick={onBackspace}
          aria-label="Backspace"
          className="h-14 sm:h-16 rounded-xl brand-bg text-white hover:opacity-95 flex items-center justify-center shadow-xs active:scale-95 transition-transform cursor-pointer select-none"
        >
          <span className="material-symbols-outlined text-2xl" aria-hidden="true">
            backspace
          </span>
        </button>
      </div>

      {onSubmit && (
        <button
          type="button"
          disabled={submitDisabled}
          onClick={onSubmit}
          className={`w-full py-3.5 px-5 rounded-xl font-label text-title-md transition-all cursor-pointer flex items-center justify-center gap-2 ${
            submitDisabled
              ? 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
              : 'brand-bg text-white hover:opacity-95 shadow-sm active:scale-[0.99]'
          }`}
        >
          <span>{submitLabel}</span>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      )}

      <div className="rounded-xl bg-light-surface-container-low border border-light-outline-variant/80 px-3.5 py-2.5 flex items-center gap-2.5">
        <span className="material-symbols-outlined text-title-md brand-text shrink-0" aria-hidden="true">
          lock
        </span>
        <span className="font-body text-label-sm text-light-on-surface-variant">
          {securityNote}
        </span>
      </div>
    </div>
  );
}

interface KioskVirtualKeyboardProps {
  activeFieldLabel: string;
  onKey: (char: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onClose: () => void;
}

const ROW_NUMS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const ROW_1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
const ROW_2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
const ROW_3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '@', '.'];

export function KioskVirtualKeyboard({
  activeFieldLabel,
  onKey,
  onBackspace,
  onClear,
  onClose,
}: KioskVirtualKeyboardProps) {
  const [uppercase, setUppercase] = useState(true);

  const emit = (char: string) => {
    if (/[A-Z]/.test(char)) {
      onKey(uppercase ? char : char.toLowerCase());
    } else {
      onKey(char);
    }
  };

  return (
    <div
      className="rounded-2xl border-2 border-[var(--brand-primary)]/40 bg-light-surface-container-lowest p-4 shadow-lg flex flex-col gap-2"
      role="region"
      aria-label="Kiosk On-Screen Touch Keyboard"
    >
      <div className="flex items-center justify-between gap-3 pb-1.5 border-b border-light-outline-variant">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
            keyboard
          </span>
          <span className="font-label text-label-sm text-light-on-surface">
            Kiosk Touch Keyboard — Typing in: <strong className="brand-text">{activeFieldLabel}</strong>
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-light-surface-container hover:bg-light-surface-container-high font-label text-label-sm text-light-on-surface cursor-pointer"
        >
          <span>Hide</span>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            keyboard_hide
          </span>
        </button>
      </div>

      {/* Numbers Row */}
      <div className="grid grid-cols-10 gap-1.5">
        {ROW_NUMS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => emit(k)}
            className="h-11 rounded-lg bg-light-surface-container-low hover:bg-[var(--brand-tint)] border border-light-outline-variant font-mono text-title-md text-light-on-surface active:scale-95 cursor-pointer"
          >
            {k}
          </button>
        ))}
      </div>

      {/* QWERTY Row 1 */}
      <div className="grid grid-cols-10 gap-1.5">
        {ROW_1.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => emit(k)}
            className="h-11 rounded-lg bg-white hover:bg-[var(--brand-tint)] border border-light-outline-variant font-label text-title-md text-light-on-surface active:scale-95 cursor-pointer"
          >
            {uppercase ? k : k.toLowerCase()}
          </button>
        ))}
      </div>

      {/* QWERTY Row 2 */}
      <div className="grid grid-cols-9 gap-1.5 px-3">
        {ROW_2.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => emit(k)}
            className="h-11 rounded-lg bg-white hover:bg-[var(--brand-tint)] border border-light-outline-variant font-label text-title-md text-light-on-surface active:scale-95 cursor-pointer"
          >
            {uppercase ? k : k.toLowerCase()}
          </button>
        ))}
      </div>

      {/* QWERTY Row 3 + Shift + Backspace */}
      <div className="grid grid-cols-11 gap-1.5">
        <button
          type="button"
          onClick={() => setUppercase((u) => !u)}
          className={`h-11 rounded-lg border font-label text-label-sm active:scale-95 cursor-pointer ${
            uppercase
              ? 'brand-bg text-white border-transparent'
              : 'bg-light-surface-container text-light-on-surface border-light-outline-variant'
          }`}
        >
          ABC
        </button>
        {ROW_3.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => emit(k)}
            className="h-11 rounded-lg bg-white hover:bg-[var(--brand-tint)] border border-light-outline-variant font-label text-title-md text-light-on-surface active:scale-95 cursor-pointer"
          >
            {uppercase ? k : k.toLowerCase()}
          </button>
        ))}
        <button
          type="button"
          onClick={onBackspace}
          aria-label="Keyboard Backspace"
          className="h-11 rounded-lg brand-bg text-white flex items-center justify-center active:scale-95 cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            backspace
          </span>
        </button>
      </div>

      {/* Spacebar + Clear + Done */}
      <div className="grid grid-cols-12 gap-1.5">
        <button
          type="button"
          onClick={onClear}
          className="col-span-3 h-11 rounded-lg bg-light-surface-container hover:bg-light-surface-container-high border border-light-outline-variant font-label text-label-sm text-light-on-surface cursor-pointer"
        >
          Clear Field
        </button>
        <button
          type="button"
          onClick={() => onKey(' ')}
          className="col-span-6 h-11 rounded-lg bg-white hover:bg-[var(--brand-tint)] border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant cursor-pointer"
        >
          Space
        </button>
        <button
          type="button"
          onClick={onClose}
          className="col-span-3 h-11 rounded-lg bg-cat-emerald text-white font-label text-label-lg cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}
