import { PatientRecord } from '../../data/kioskData';

interface PatientSelectorBarProps {
  patients: PatientRecord[];
  selectedUhid: string;
  onSelectUhid: (uhid: string) => void;
  label?: string;
}

export function PatientSelectorBar({
  patients,
  selectedUhid,
  onSelectUhid,
  label = 'Select Patient Record or Enter UHID / Mobile',
}: PatientSelectorBarProps) {
  return (
    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          Quick-select kiosk patient
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {patients.map((patient) => {
          const isSelected = patient.uhid === selectedUhid;
          return (
            <button
              key={patient.uhid}
              type="button"
              onClick={() => onSelectUhid(patient.uhid)}
              className={`px-3.5 py-2 rounded-md border font-label text-label-sm cursor-pointer transition-colors flex items-center gap-2 ${
                isSelected
                  ? 'brand-bg text-white border-transparent shadow-sm'
                  : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]'
              }`}
            >
              <span>{patient.name}</span>
              <span className={`font-mono ${isSelected ? 'text-white/85' : 'text-light-on-surface-variant'}`}>
                {patient.uhid}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
