import { useState } from 'react';
import { BRAND_PRESETS } from '../data/kioskData';

interface HelpModalProps {
  onClose: () => void;
  brandColor: string;
  onChangeBrandColor: (hex: string) => void;
  onNotify: (message: string) => void;
}

export function HelpModal({
  onClose,
  brandColor,
  onChangeBrandColor,
  onNotify,
}: HelpModalProps) {
  const [requestedType, setRequestedType] = useState<string | null>(null);

  const requestHelp = (label: string) => {
    setRequestedType(label);
    onNotify(`${label} dispatched to Kiosk-04. Staff ETA: 1 minute.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-modal-title"
    >
      <div className="w-full max-w-xl bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-2xl overflow-hidden">
        <div className="brand-sidebar text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-white/15 flex items-center justify-center">
              <span className="material-symbols-outlined">support_agent</span>
            </span>
            <div>
              <h2 id="help-modal-title" className="font-headline text-headline-md">
                Kiosk Help Desk
              </h2>
              <p className="font-body text-body-md text-white/85">
                Terminal ID: KIOSK-04 • Main Atrium Lobby
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close Help Desk"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {requestedType ? (
            <div className="rounded-lg bg-cat-emerald-tint border border-cat-emerald/30 p-4 flex items-center gap-3">
              <span className="material-symbols-outlined text-cat-emerald text-3xl">check_circle</span>
              <div>
                <p className="font-label text-title-md text-light-on-surface">
                  {requestedType} Requested
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Our floor coordinator has been alerted for Kiosk-04 and is on the way.
                </p>
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="font-headline text-title-md text-light-on-surface mb-3">
              Request In-Person Assistance
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => requestHelp('Floor Attendant')}
                className="flex items-center gap-3 p-4 rounded-lg border border-light-outline-variant hover:border-[var(--brand-primary)] bg-light-surface-container-low text-left cursor-pointer"
              >
                <span className="w-10 h-10 rounded-md brand-logo-badge flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">person_raised_hand</span>
                </span>
                <div>
                  <span className="font-label text-label-lg text-light-on-surface block">
                    Call Floor Attendant
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Help with forms or billing
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => requestHelp('Wheelchair Support')}
                className="flex items-center gap-3 p-4 rounded-lg border border-light-outline-variant hover:border-[var(--brand-primary)] bg-light-surface-container-low text-left cursor-pointer"
              >
                <span className="w-10 h-10 rounded-md bg-cat-blue-tint text-cat-blue flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined">accessible</span>
                </span>
                <div>
                  <span className="font-label text-label-lg text-light-on-surface block">
                    Wheelchair Assistance
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Priority escort to OPD
                  </span>
                </div>
              </button>
            </div>
          </div>

          <div className="border-t border-light-outline-variant pt-4">
            <h3 className="font-headline text-title-md text-light-on-surface mb-2">
              Hospital Brand Theme Preset
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant mb-3">
              Preview the single-color hospital brand theme engine across the entire kiosk:
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {BRAND_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => {
                    onChangeBrandColor(preset.hex);
                    onNotify(`Hospital brand theme updated to ${preset.name}`);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-label-sm font-label cursor-pointer transition-colors ${
                    brandColor.toLowerCase() === preset.hex.toLowerCase()
                      ? 'border-light-on-surface bg-light-surface-container'
                      : 'border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container-low'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: preset.hex }}
                  />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              Emergency Desk Ext: 100 / +91 80 4100 2400
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-md brand-bg text-white font-label text-label-lg cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
