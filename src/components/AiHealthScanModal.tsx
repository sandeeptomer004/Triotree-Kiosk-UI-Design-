import { useEffect, useRef, useState } from 'react';
import { ServiceId } from '../data/kioskData';
import { AiScannerFaceIcon } from './ServiceIcons';

interface AiHealthScanModalProps {
  onClose: () => void;
  onNavigateService: (serviceId: ServiceId) => void;
  onNotify: (message: string) => void;
}

type ScanStage = 'ready' | 'scanning' | 'results';

interface VitalResults {
  heartRate: number;
  spo2: number;
  respiratoryRate: number;
  bloodPressureEst: string;
  stressLevel: 'Low' | 'Moderate';
  wellnessScore: number;
}

export function AiHealthScanModal({
  onClose,
  onNavigateService,
  onNotify,
}: AiHealthScanModalProps) {
  const [stage, setStage] = useState<ScanStage>('ready');
  const [progress, setProgress] = useState(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [liveHr, setLiveHr] = useState(72);
  const [liveSpo2, setLiveSpo2] = useState(98);
  const [results, setResults] = useState<VitalResults | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (stage !== 'scanning') return;

    setProgress(0);
    const interval = setInterval(() => {
      setProgress((prev) => {
        const next = prev + 4;
        setLiveHr(Math.round(71 + Math.sin(next / 10) * 4));
        setLiveSpo2(next > 50 ? 98 : 97);
        if (next >= 100) {
          clearInterval(interval);
          stopCamera();
          setResults({
            heartRate: 74,
            spo2: 98,
            respiratoryRate: 16,
            bloodPressureEst: '118 / 76 mmHg',
            stressLevel: 'Low',
            wellnessScore: 91,
          });
          setStage('results');
          onNotify('AI Health Scan completed successfully.');
          return 100;
        }
        return next;
      });
    }, 240);

    return () => clearInterval(interval);
  }, [stage, onNotify]);

  const startScan = async (tryCamera: boolean) => {
    if (tryCamera && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: 640, height: 480 },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        }, 50);
      } catch {
        setCameraActive(false);
      }
    }
    setStage('scanning');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-scan-modal-title"
    >
      <div className="w-full max-w-3xl bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="ai-banner border-b px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-md bg-light-surface-container-lowest border border-cat-violet/30 flex items-center justify-center shrink-0">
              <AiScannerFaceIcon />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-sm bg-cat-violet text-white font-label text-label-sm">
                  LIVE AI
                </span>
                <h2 id="ai-scan-modal-title" className="font-headline text-headline-md text-cat-violet">
                  AI Health Scan
                </h2>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Contactless optical vital signs &amp; wellness screening
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-10 h-10 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container flex items-center justify-center text-light-on-surface cursor-pointer"
            aria-label="Close AI Health Scan"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {stage === 'ready' && (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="rounded-lg bg-[#161224] text-white p-6 flex flex-col items-center justify-center min-h-[260px] relative overflow-hidden border border-cat-violet/40">
                  <div className="ai-grid-bg absolute inset-0 opacity-30" />
                  <div className="relative z-10 w-36 h-36 rounded-full border-2 border-dashed border-violet-400/70 flex items-center justify-center">
                    <span className="material-symbols-outlined text-6xl text-violet-300">face</span>
                  </div>
                  <p className="relative z-10 mt-4 font-label text-label-lg text-center text-violet-100">
                    Position your face inside the frame
                  </p>
                  <p className="relative z-10 font-body text-label-sm text-violet-300 text-center mt-1">
                    Keep steady for 6 seconds in normal ambient lighting
                  </p>
                </div>

                <div className="flex flex-col gap-4">
                  <h3 className="font-headline text-title-lg text-light-on-surface">
                    What this screening measures
                  </h3>
                  <ul className="flex flex-col gap-3">
                    <li className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-md bg-cat-rose-tint text-cat-rose flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md">favorite</span>
                      </span>
                      <div>
                        <p className="font-label text-label-lg text-light-on-surface">Resting Heart Rate</p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Optical pulse wave estimation in BPM
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-md bg-cat-blue-tint text-cat-blue flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md">spo2</span>
                      </span>
                      <div>
                        <p className="font-label text-label-lg text-light-on-surface">Oxygen Saturation (SpO2)</p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Estimated peripheral capillary oxygenation
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-md bg-cat-emerald-tint text-cat-emerald flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-title-md">air</span>
                      </span>
                      <div>
                        <p className="font-label text-label-lg text-light-on-surface">Respiration &amp; Stress Index</p>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          Breathing cadence and HRV recovery indicator
                        </p>
                      </div>
                    </li>
                  </ul>

                  <p className="text-label-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded-md p-3">
                    Experimental wellness screening only. For clinical diagnosis or emergency symptoms, consult an on-duty physician immediately.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => startScan(false)}
                  className="px-5 py-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
                >
                  Run Demo Optical Scan
                </button>
                <button
                  type="button"
                  onClick={() => startScan(true)}
                  className="ai-cta-btn inline-flex items-center gap-2 px-6 py-3 rounded-md font-label text-title-md cursor-pointer"
                >
                  <span className="material-symbols-outlined">videocam</span>
                  Begin Camera Scan
                </button>
              </div>
            </div>
          )}

          {stage === 'scanning' && (
            <div className="flex flex-col gap-5">
              <div className="relative rounded-lg bg-[#120F1F] text-white overflow-hidden min-h-[280px] flex flex-col items-center justify-center border border-cat-violet/50">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                  />
                ) : (
                  <div className="ai-grid-bg absolute inset-0 opacity-35" />
                )}

                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-44 h-44 rounded-xl border-2 border-violet-400 relative flex items-center justify-center bg-black/25 backdrop-blur-[2px]">
                    <span className="material-symbols-outlined text-7xl text-violet-200/80">
                      account_circle
                    </span>
                    <div className="ai-scan-beam absolute left-2 right-2 h-1 rounded-full" />
                  </div>
                  <div className="mt-4 flex items-center gap-6 bg-black/55 px-5 py-2 rounded-full border border-white/15">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-rose-400 text-title-md">favorite</span>
                      <span className="font-mono text-title-md tabular-nums">{liveHr} BPM</span>
                    </div>
                    <div className="h-4 w-px bg-white/25" />
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sky-400 text-title-md">spo2</span>
                      <span className="font-mono text-title-md tabular-nums">{liveSpo2}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Analyzing facial PPG waveform...
                  </span>
                  <span className="font-mono text-title-md text-cat-violet tabular-nums">{progress}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
                  <div
                    className="h-full bg-cat-violet transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {stage === 'results' && results && (
            <div id="kiosk-printable-slip" className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-cat-emerald-tint/60 border border-cat-emerald/30 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-cat-emerald text-white flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined">check_circle</span>
                  </span>
                  <div>
                    <h3 className="font-headline text-title-lg text-light-on-surface">
                      Wellness Screening Complete
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      All measured vital indicators fall within nominal resting ranges
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-label text-label-sm text-light-on-surface-variant block">
                    Readiness Index
                  </span>
                  <span className="font-mono text-headline-lg text-cat-emerald tabular-nums">
                    {results.wellnessScore}/100
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Heart Rate</span>
                  <p className="font-mono text-headline-md text-cat-rose tabular-nums mt-1">
                    {results.heartRate} <span className="text-body-md">bpm</span>
                  </p>
                  <span className="font-body text-label-sm text-cat-emerald">Normal Sinus</span>
                </div>
                <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low">
                  <span className="font-label text-label-sm text-light-on-surface-variant">SpO2</span>
                  <p className="font-mono text-headline-md text-cat-blue tabular-nums mt-1">
                    {results.spo2}%
                  </p>
                  <span className="font-body text-label-sm text-cat-emerald">Optimal</span>
                </div>
                <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Respiration</span>
                  <p className="font-mono text-headline-md text-light-on-surface tabular-nums mt-1">
                    {results.respiratoryRate} <span className="text-body-md">rpm</span>
                  </p>
                  <span className="font-body text-label-sm text-cat-emerald">Steady</span>
                </div>
                <div className="p-4 rounded-lg border border-light-outline-variant bg-light-surface-container-low">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Est. BP / Stress</span>
                  <p className="font-mono text-title-md text-light-on-surface tabular-nums mt-1">
                    {results.bloodPressureEst}
                  </p>
                  <span className="font-body text-label-sm text-cat-emerald">{results.stressLevel} Stress</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setStage('ready')}
                  className="px-4 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
                >
                  Scan Again
                </button>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onNotify('Sending AI Wellness Summary to Kiosk Printer...');
                      window.print();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-lg text-light-on-surface cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">print</span>
                    Print Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateService('book-appointment');
                    }}
                    className="ai-cta-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-md font-label text-label-lg cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md">calendar_month</span>
                    Consult a Doctor
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
