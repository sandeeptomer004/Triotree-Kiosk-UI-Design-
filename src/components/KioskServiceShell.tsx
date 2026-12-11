import { ReactNode } from 'react';
import { PatientRecord, SERVICES_LIST, ServiceId } from '../data/kioskData';
import { ServiceIcon } from './ServiceIcons';

export interface KioskStepItem {
  num: number;
  title: string;
  subtitle: string;
  completed?: boolean;
  clickable?: boolean;
}

interface KioskServiceShellProps {
  serviceId: ServiceId;
  eyebrow: string;
  sidebarTitle: string;
  sidebarDescription: string;
  pageTitle: string;
  pageSubtitle?: string;
  steps?: KioskStepItem[];
  currentStep?: number;
  onSelectStep?: (stepNum: number) => void;
  activePatient: PatientRecord | null;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function KioskServiceShell({
  serviceId,
  eyebrow,
  sidebarTitle,
  sidebarDescription,
  pageTitle,
  pageSubtitle,
  steps,
  currentStep = 1,
  onSelectStep,
  activePatient,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  headerRight,
  children,
}: KioskServiceShellProps) {
  const serviceMeta = SERVICES_LIST.find((s) => s.id === serviceId) || SERVICES_LIST[0];

  return (
    <div className="flex-1 flex flex-col lg:flex-row w-full min-h-0">
      {/* Left Branded Kiosk Sidebar */}
      <aside className="brand-sidebar text-light-on-primary lg:w-[270px] xl:w-[290px] lg:min-h-[calc(100vh-128px)] p-5 lg:p-6 flex flex-col justify-between gap-6 relative overflow-hidden shrink-0">
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Top Navigation Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-label text-label-sm cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={onHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-label text-label-sm cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                home
              </span>
              <span>Home</span>
            </button>
          </div>

          {/* Service Heading */}
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-white/75 block">
              {eyebrow}
            </span>
            <h1 className="font-headline text-headline-lg text-white mt-1 leading-tight text-balance">
              {sidebarTitle}
            </h1>
            <p className="font-body text-label-lg text-white/80 mt-2 leading-relaxed">
              {sidebarDescription}
            </p>
          </div>

          {/* Vertical Stepper Rail */}
          {steps && steps.length > 0 && (
            <nav aria-label="Service progress" className="flex flex-col gap-2.5 mt-1">
              {steps.map((st) => {
                const isActive = st.num === currentStep;
                const isDone = st.completed ?? st.num < currentStep;
                const canClick = Boolean(st.clickable && onSelectStep && !isActive);

                return (
                  <button
                    key={st.num}
                    type="button"
                    disabled={!canClick}
                    onClick={() => canClick && onSelectStep?.(st.num)}
                    className={`w-full text-left px-3.5 py-3 rounded-2xl border transition-all flex items-center gap-3 ${
                      isActive
                        ? 'bg-white text-light-on-surface border-white shadow-md'
                        : isDone
                        ? 'bg-white/12 text-white border-white/25 hover:bg-white/18'
                        : 'bg-white/6 text-white/75 border-white/15'
                    } ${canClick ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-label-sm shrink-0 ${
                        isActive
                          ? 'brand-bg text-white'
                          : isDone
                          ? 'bg-cat-emerald text-white'
                          : 'bg-white/15 text-white/80'
                      }`}
                    >
                      {isDone && !isActive ? (
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          check
                        </span>
                      ) : (
                        String(st.num).padStart(2, '0')
                      )}
                    </span>
                    <div className="min-w-0">
                      <span
                        className={`font-headline text-label-lg block leading-tight truncate ${
                          isActive ? 'text-light-on-surface' : 'text-white'
                        }`}
                      >
                        {st.title}
                      </span>
                      <span
                        className={`font-body text-[11px] block truncate mt-0.5 ${
                          isActive ? 'text-light-on-surface-variant' : 'text-white/75'
                        }`}
                      >
                        {st.subtitle}
                      </span>
                    </div>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Bottom Session Status — STRICTLY NO "End Session" UNLESS LOGGED IN */}
        <div className="relative z-10 flex flex-col gap-2.5 pt-4 border-t border-white/15">
          {activePatient ? (
            <>
              <div className="rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/75 block">
                  ACTIVE SESSION
                </span>
                <span className="font-headline text-label-lg text-white block truncate mt-0.5">
                  {activePatient.name}
                </span>
                <span className="font-mono text-[11px] text-white/85 block">
                  {activePatient.uhid}
                </span>
              </div>
              <button
                type="button"
                onClick={onEndSession}
                className="w-full py-2.5 px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white font-label text-label-lg inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  logout
                </span>
                <span>End Session</span>
              </button>
            </>
          ) : (
            <div className="rounded-xl bg-white/10 border border-white/20 p-3.5 flex flex-col gap-2.5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/75 block">
                  GUEST MODE · NO SESSION
                </span>
                <span className="font-body text-label-sm text-white/90 block mt-0.5">
                  Log in to start your personal kiosk session.
                </span>
              </div>
              {onRequestLogin && (
                <button
                  type="button"
                  onClick={onRequestLogin}
                  className="w-full py-2.5 px-4 rounded-xl bg-white text-light-on-surface hover:bg-white/90 font-label text-label-lg inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                >
                  <span className="material-symbols-outlined text-title-md brand-text" aria-hidden="true">
                    login
                  </span>
                  <span>Patient Login</span>
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Right Main Kiosk Page Workspace */}
      <main className="flex-1 min-w-0 bg-light-surface p-5 sm:p-6 lg:p-8 flex flex-col gap-5">
        {/* Top Page Title Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-light-outline-variant">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-xl ${serviceMeta.tintClass} flex items-center justify-center shrink-0`}
            >
              <ServiceIcon id={serviceId} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-label-sm text-light-on-surface-variant">
                <span className="font-label text-light-on-surface">{serviceMeta.title}</span>
                {steps && steps.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono brand-text">
                      Step {currentStep} of {steps.length}
                    </span>
                  </>
                )}
              </div>
              <h2 className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface leading-tight text-balance">
                {pageTitle}
              </h2>
              {pageSubtitle && (
                <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                  {pageSubtitle}
                </p>
              )}
            </div>
          </div>

          {headerRight && <div className="flex items-center gap-2.5 shrink-0">{headerRight}</div>}
        </div>

        {/* Main Workspace Body */}
        <div className="flex-1 min-w-0">{children}</div>
      </main>
    </div>
  );
}
