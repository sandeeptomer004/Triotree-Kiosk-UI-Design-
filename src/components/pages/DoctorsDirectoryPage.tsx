import { useMemo, useState } from 'react';
import { Doctor, PatientRecord } from '../../data/kioskData';
import { KioskServiceShell } from '../KioskServiceShell';

interface DoctorsDirectoryPageProps {
  doctors: Doctor[];
  activePatient: PatientRecord | null;
  onBack: () => void;
  onHome: () => void;
  onEndSession: () => void;
  onRequestLogin: () => void;
  onBookDoctor: (doctorId: string) => void;
}

export function DoctorsDirectoryPage({
  doctors,
  activePatient,
  onBack,
  onHome,
  onEndSession,
  onRequestLogin,
  onBookDoctor,
}: DoctorsDirectoryPageProps) {
  const [search, setSearch] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [onlyAvailableToday, setOnlyAvailableToday] = useState(false);

  const specialties = useMemo(
    () => ['All', ...Array.from(new Set(doctors.map((d) => d.specialty)))],
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (selectedSpecialty !== 'All' && doc.specialty !== selectedSpecialty) return false;
      if (onlyAvailableToday && !doc.availableToday) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.opdRoom.toLowerCase().includes(q) ||
        doc.qualification.toLowerCase().includes(q)
      );
    });
  }, [doctors, search, selectedSpecialty, onlyAvailableToday]);

  return (
    <KioskServiceShell
      serviceId="doctors-directory"
      eyebrow="SPECIALIST DIRECTORY"
      sidebarTitle="Doctors Directory"
      sidebarDescription="Browse our board-certified specialists, OPD room locations, and instant 10-minute slot availability."
      pageTitle="Find a Specialist Doctor"
      pageSubtitle={`${filteredDoctors.length} of ${doctors.length} specialists shown · Browse freely or tap any doctor to book a slot`}
      steps={[
        {
          num: 1,
          title: 'Explore Specialists',
          subtitle: 'Filter by department & OPD',
        },
        {
          num: 2,
          title: 'Instant Slot Booking',
          subtitle: 'Jump straight to 10-min slots',
        },
      ]}
      currentStep={1}
      activePatient={activePatient}
      onBack={onBack}
      onHome={onHome}
      onEndSession={onEndSession}
      onRequestLogin={onRequestLogin}
      headerRight={
        (search || selectedSpecialty !== 'All' || onlyAvailableToday) && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedSpecialty('All');
              setOnlyAvailableToday(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container font-label text-label-sm text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              restart_alt
            </span>
            <span>Clear Filters</span>
          </button>
        )
      }
    >
      <div className="flex flex-col gap-5">
        {/* Search + Availability Controls */}
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-4 flex flex-col gap-3.5 shadow-2xs">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <span
                className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor name, department, qualification, or OPD room..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-light-outline-variant bg-light-surface-container-low text-body-md text-light-on-surface focus:outline-none focus:bg-white focus:border-[var(--brand-primary)]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailableToday((prev) => !prev)}
              className={`px-4 py-3 rounded-xl border font-label text-label-lg inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                onlyAvailableToday
                  ? 'brand-bg text-white border-transparent'
                  : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]/50'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {onlyAvailableToday ? 'check_circle' : 'event_available'}
              </span>
              <span>Available Today</span>
            </button>
          </div>

          {/* Specialty Filter Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by specialty">
            {specialties.map((spec) => {
              const count =
                spec === 'All'
                  ? doctors.length
                  : doctors.filter((d) => d.specialty === spec).length;
              const isSelected = selectedSpecialty === spec;
              return (
                <button
                  key={spec}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSpecialty(spec)}
                  className={`px-3.5 py-2 rounded-xl border font-label text-label-sm cursor-pointer transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'brand-bg text-white border-transparent shadow-2xs'
                      : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-[var(--brand-primary)]/50'
                  }`}
                >
                  {spec} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Specialists Grid */}
        {filteredDoctors.length === 0 ? (
          <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-4xl text-light-on-surface-variant" aria-hidden="true">
              person_search
            </span>
            <h3 className="font-headline text-title-lg text-light-on-surface">
              No doctors match your search
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Try another department or clear the current filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredDoctors.map((doc) => (
              <article
                key={doc.id}
                className="rounded-2xl border border-light-outline-variant bg-light-surface-container-lowest p-5 shadow-2xs hover:border-[var(--brand-primary)]/60 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div className="w-20 h-20 rounded-2xl overflow-hidden border border-light-outline-variant bg-light-surface-container-low shrink-0">
                    <img
                      src={doc.photoUrl}
                      alt={doc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-headline text-title-lg text-light-on-surface leading-tight truncate">
                          {doc.name}
                        </h3>
                        <p className="font-label text-label-sm brand-text mt-0.5">
                          {doc.specialty} · {doc.experienceYears} yrs experience
                        </p>
                      </div>
                      <span
                        className={`font-label text-[11px] px-2.5 py-1 rounded-md shrink-0 ${
                          doc.availableToday
                            ? 'bg-cat-emerald-tint text-cat-emerald'
                            : 'bg-cat-amber-tint text-cat-amber'
                        }`}
                      >
                        {doc.availableToday ? 'Available Today' : 'Next Day'}
                      </span>
                    </div>

                    <p className="font-body text-label-lg text-light-on-surface-variant mt-1.5">
                      {doc.qualification}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-label-sm text-light-on-surface-variant">
                      <span>
                        OPD: <strong className="font-mono text-light-on-surface">{doc.opdRoom}</strong> ({doc.floor})
                      </span>
                      <span>Languages: {doc.languages.join(', ')}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-light-outline-variant">
                  <div className="flex items-baseline gap-2">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Consultation Fee
                    </span>
                    <span className="font-mono text-title-lg text-light-on-surface tabular-nums font-semibold">
                      ₹{doc.fee}
                    </span>
                    <span className="text-light-on-surface-variant">·</span>
                    <span className="font-mono text-label-sm text-cat-emerald">
                      Next: {doc.nextSlot}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onBookDoctor(doc.id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl brand-bg text-white font-label text-label-lg hover:opacity-95 cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <span>Book 10-Min Slot</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </KioskServiceShell>
  );
}
