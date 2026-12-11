import { useState } from 'react';
import { KIOSK_CUTOUT_IMAGE_URL, ServiceId } from '../data/kioskData';

export function DirectoryHeaderIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="10"
        height="10"
        rx="2.5"
        fill="#0D6E6E"
        fillOpacity="0.22"
        stroke="#0D6E6E"
        strokeWidth="1.8"
      />
      <rect
        x="18"
        y="4"
        width="10"
        height="10"
        rx="2.5"
        fill="#0284C7"
        fillOpacity="0.22"
        stroke="#0284C7"
        strokeWidth="1.8"
        className="svg-anim-float"
      />
      <rect
        x="4"
        y="18"
        width="10"
        height="10"
        rx="2.5"
        fill="#7C3AED"
        fillOpacity="0.22"
        stroke="#7C3AED"
        strokeWidth="1.8"
      />
      <g className="svg-anim-pulse">
        <rect x="18" y="18" width="10" height="10" rx="2.5" fill="#10B981" />
        <path
          d="M23 20.5V25.5M20.5 23H25.5"
          stroke="#FFFFFF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function HeartbeatMonitorIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <path
        d="M2 14H6.5L9.5 7L13 19L16.5 10.5L19 14H24"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="svg-anim-pulse"
      />
    </svg>
  );
}

export function AiScannerFaceIcon() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" className="relative z-10" aria-hidden="true">
      <path d="M5 11V7C5 5.9 5.9 5 7 5H11" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M25 5H29C30.1 5 31 5.9 31 7V11" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M5 25V29C5 30.1 5.9 31 7 31H11" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M25 31H29C30.1 31 31 30.1 31 29V25" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="18" cy="15" r="4.5" fill="#7C3AED" fillOpacity="0.18" stroke="#6D28D9" strokeWidth="1.8" />
      <path d="M11 26C12.5 22 23.5 22 25 26" stroke="#6D28D9" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="27" cy="9" r="2.5" fill="#10B981" className="svg-anim-pulse" />
    </svg>
  );
}

export function KioskMachineVisual() {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className="relative z-10 w-44 h-56 lg:w-64 lg:h-80 flex items-center justify-center svg-anim-float"
        style={{ filter: 'drop-shadow(0 18px 24px rgba(0, 0, 0, 0.35))' }}
      >
        <svg viewBox="0 0 200 260" className="w-full h-full" fill="none" aria-label="3D Hospital Self-Service Kiosk Machine">
          <rect x="38" y="16" width="124" height="190" rx="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="3" />
          <rect x="48" y="28" width="104" height="128" rx="10" fill="#0F172A" />
          <rect x="54" y="34" width="92" height="116" rx="6" fill="#0D6E6E" fillOpacity="0.88" />
          <rect x="64" y="46" width="72" height="18" rx="4" fill="#FFFFFF" fillOpacity="0.22" />
          <rect x="64" y="72" width="32" height="32" rx="6" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="104" y="72" width="32" height="32" rx="6" fill="#9DEDEC" fillOpacity="0.9" />
          <rect x="64" y="112" width="72" height="24" rx="6" fill="#7C3AED" />
          <rect x="68" y="170" width="64" height="10" rx="4" fill="#CBD5E1" />
          <rect x="76" y="188" width="48" height="4" rx="2" fill="#059669" />
          <path d="M58 206H142L152 246H48L58 206Z" fill="#E2E8F0" />
          <rect x="36" y="244" width="128" height="10" rx="5" fill="#CBD5E1" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={KIOSK_CUTOUT_IMAGE_URL}
      alt="3D Hospital Self-Service Kiosk Machine"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="relative z-10 w-44 h-56 lg:w-64 lg:h-80 object-contain svg-anim-float"
      style={{ filter: 'drop-shadow(0 18px 24px rgba(0, 0, 0, 0.35))' }}
    />
  );
}

export function ServiceIcon({ id }: { id: ServiceId }) {
  switch (id) {
    case 'self-registration':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="4" y="8" width="26" height="24" rx="5" fill="#10B981" fillOpacity="0.22" stroke="#059669" strokeWidth="2" />
          <circle cx="14" cy="17" r="4" fill="#059669" />
          <path d="M8.5 27C9.5 23.5 18.5 23.5 19.5 27" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
          <g className="svg-anim-pulse">
            <circle cx="30" cy="12" r="6" fill="#0284C7" />
            <path d="M30 9.5V14.5M27.5 12H32.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'book-appointment':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="6" y="9" width="28" height="25" rx="5" fill="#0284C7" fillOpacity="0.18" stroke="#0284C7" strokeWidth="2" />
          <path d="M6 16H34" stroke="#0284C7" strokeWidth="2" />
          <path d="M13 6V11M27 6V11" stroke="#0369A1" strokeWidth="2.4" strokeLinecap="round" />
          <g className="svg-anim-float">
            <circle cx="20" cy="25" r="6" fill="#10B981" />
            <path d="M17.5 25L19.2 26.7L22.8 23.2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'ip-deposit':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="6" y="14" width="26" height="19" rx="4" fill="#059669" fillOpacity="0.22" stroke="#059669" strokeWidth="2" />
          <path d="M24 21H34V27H24C22.3 27 21 25.7 21 24C21 22.3 22.3 21 24 21Z" fill="#059669" />
          <g className="svg-anim-float">
            <circle cx="19" cy="11" r="6" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" />
            <path d="M17 9H21M17 11.5H20.5M18 9C19.5 9 19.5 11.5 18 11.5L20.5 14" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'print-op-bills':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="11" y="6" width="18" height="9" rx="2" fill="#A78BFA" stroke="#7C3AED" strokeWidth="1.8" />
          <rect x="6" y="14" width="28" height="14" rx="4" fill="#7C3AED" />
          <circle cx="29" cy="19" r="1.8" fill="#34D399" />
          <g className="svg-anim-slide">
            <rect x="12" y="23" width="16" height="11" rx="2" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.8" />
            <path d="M15 27H25M15 30.5H22" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'reports':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="8" y="6" width="24" height="28" rx="4" fill="#0284C7" fillOpacity="0.18" stroke="#0284C7" strokeWidth="2" />
          <path d="M14 13H26" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <g className="svg-anim-float">
            <rect x="13" y="21" width="3.5" height="8" rx="1.5" fill="#10B981" />
            <rect x="18.5" y="17" width="3.5" height="12" rx="1.5" fill="#0284C7" />
            <rect x="24" y="19" width="3.5" height="10" rx="1.5" fill="#F59E0B" />
          </g>
        </svg>
      );
    case 'doctors-directory':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M12 8V17C12 21.4 15.6 25 20 25C24.4 25 28 21.4 28 17V8" stroke="#0891B2" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M20 25V29C20 32.3 22.7 35 26 35C29.3 35 32 32.3 32 29V24" stroke="#0891B2" strokeWidth="2.4" strokeLinecap="round" />
          <g className="svg-anim-pulse">
            <circle cx="32" cy="21" r="4.5" fill="#E11D48" />
            <circle cx="32" cy="21" r="1.8" fill="#FFFFFF" />
          </g>
        </svg>
      );
    case 'health-checkup-brochure':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <g className="svg-anim-pulse">
            <path
              d="M20 33C20 33 7 24.5 7 15.5C7 11.4 10.2 8 14.2 8C16.7 8 18.9 9.3 20 11.2C21.1 9.3 23.3 8 25.8 8C29.8 8 33 11.4 33 15.5C33 24.5 20 33 20 33Z"
              fill="#FB7185"
              fillOpacity="0.28"
              stroke="#E11D48"
              strokeWidth="2"
            />
          </g>
          <path
            d="M11 20H15.5L18 15L21 24L23.5 18L25.5 20H29"
            stroke="#D97706"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'physician-order-billing':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="6" y="13" width="28" height="20" rx="4" fill="#7C3AED" fillOpacity="0.2" stroke="#7C3AED" strokeWidth="2" />
          <path d="M15 13V10C15 8.9 15.9 8 17 8H23C24.1 8 25 8.9 25 10V13" stroke="#7C3AED" strokeWidth="2" />
          <g className="svg-anim-pulse">
            <circle cx="20" cy="23" r="5.5" fill="#10B981" />
            <path d="M20 20.5V25.5M17.5 23H22.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'consultation-billing':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M9 7H27V33L23.5 30.5L20 33L16.5 30.5L13 33L9 30.5V7Z"
            fill="#059669"
            fillOpacity="0.2"
            stroke="#059669"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M14 14H22M14 19H22M14 24H19" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
          <g className="svg-anim-float">
            <circle cx="29" cy="24" r="6" fill="#0284C7" />
            <path d="M27 24H31M29 22V26" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'ip-settlement':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="24" height="22" rx="4" fill="#0284C7" fillOpacity="0.18" stroke="#0284C7" strokeWidth="2" />
          <path d="M6 16.5H30" stroke="#0284C7" strokeWidth="2" />
          <path d="M11 22H18M11 26H15" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
          <g className="svg-anim-pulse">
            <circle cx="28" cy="26" r="7" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.8" />
            <path d="M25 26L27 28L31.2 23.8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'token-management':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M6 14C6 12.3 7.3 11 9 11H31C32.7 11 34 12.3 34 14V17.5C32.3 17.5 31 18.8 31 20.5C31 22.2 32.3 23.5 34 23.5V27C34 28.7 32.7 30 31 30H9C7.3 30 6 28.7 6 27V23.5C7.7 23.5 9 22.2 9 20.5C9 18.8 7.7 17.5 6 17.5V14Z"
            fill="#7C3AED"
            fillOpacity="0.2"
            stroke="#7C3AED"
            strokeWidth="2"
          />
          <g className="svg-anim-float">
            <rect x="14" y="16" width="12" height="9" rx="2" fill="#F59E0B" />
            <path d="M17.5 20.5H22.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'self-check-in':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="16" cy="14" r="5" fill="#059669" fillOpacity="0.25" stroke="#059669" strokeWidth="2" />
          <path d="M7 31C8.5 25.5 23.5 25.5 25 31" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" />
          <g className="svg-anim-pulse">
            <circle cx="29" cy="16" r="6" fill="#0284C7" />
            <path d="M26.5 16L28.2 17.7L31.8 14.2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'payer-tagging':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M20 6L31 10.5V19.5C31 26.8 26.2 32.5 20 34.5C13.8 32.5 9 26.8 9 19.5V10.5L20 6Z"
            fill="#0284C7"
            fillOpacity="0.2"
            stroke="#0284C7"
            strokeWidth="2"
          />
          <g className="svg-anim-float">
            <path d="M16 20L18.8 22.8L24.5 17" stroke="#059669" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'consumable-billing':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M20 7L32 13.5V26.5L20 33L8 26.5V13.5L20 7Z"
            fill="#F59E0B"
            fillOpacity="0.22"
            stroke="#D97706"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M8 13.5L20 20L32 13.5M20 20V33" stroke="#D97706" strokeWidth="2" />
          <g className="svg-anim-pulse">
            <circle cx="28" cy="12" r="5" fill="#E11D48" />
            <path d="M28 9.8V14.2M25.8 12H30.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'package-and-plan':
      return (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M20 23L32 17L20 11L8 17L20 23Z"
            fill="#7C3AED"
            fillOpacity="0.28"
            stroke="#7C3AED"
            strokeWidth="2"
            strokeLinejoin="round"
            className="svg-anim-float"
          />
          <path d="M8 23L20 29L32 23" stroke="#0891B2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 28L20 34L32 28" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
