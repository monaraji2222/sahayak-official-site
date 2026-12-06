import React from 'react';
import {
  ArrowRight,
  Droplet,
  MessageCircle,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface AppShowcaseSectionProps {
  onDownloadClick: () => void;
}

const INCLUDED_SERVICES = [
  'Maids & Housekeeping',
  'AC Repair',
  'Plumbing',
  'Electrical',
  'Builders',
  'Hospital Attendants',
  'Elderly Caregivers',
];

const INSTALL_STEPS = [
  {
    step: '01',
    title: 'Download APK',
    detail: 'Tap the Download button to save Sahayak-Andaman.apk directly on your Android phone.',
  },
  {
    step: '02',
    title: 'Tap & Install',
    detail: 'Open the file from Downloads, allow browser install if asked, and press Install.',
  },
  {
    step: '03',
    title: 'Book Trusted Help',
    detail: 'Browse verified local workers or emergency blood donors right inside the app.',
  },
];

export const AppShowcaseSection: React.FC<AppShowcaseSectionProps> = ({ onDownloadClick }) => {
  return (
    <section
      id="inside-app"
      className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-[0.06em] text-[#5EC2B1] uppercase">
            Inside the Sahayak App
          </p>
          <h2 className="mt-2.5 font-display text-2xl sm:text-4xl font-bold text-[#F5F3EE] tracking-tight [text-wrap:balance]">
            Everything Your Household Needs, Built Into One Lightweight Android App
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A8B6C4] leading-relaxed">
            Designed specifically for everyday life in Sri Vijaya Puram and across the Andaman
            &amp; Nicobar Islands—fast on mobile networks and simple for every family member.
          </p>
        </div>

        {/* Asymmetric 12-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Card 01: Verified Local Workers */}
          <article className="sahayak-card lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                  01
                </span>
                <ShieldCheck className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
              </div>

              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#F5F3EE] tracking-tight">
                Verified Local Workers
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-[1.68] text-[#B8C5D2]">
                Book trusted maids, AC repair technicians, plumbers, electricians, builders,
                hospital patient attendants, and elderly caregivers across Sri Vijaya Puram and the
                Andaman &amp; Nicobar Islands.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-white/[0.07]">
              <p className="text-xs leading-relaxed text-[#9AA8B6]">
                {INCLUDED_SERVICES.map((service, idx) => (
                  <React.Fragment key={service}>
                    <span className="text-[#DCE4EC] font-medium">{service}</span>
                    {idx < INCLUDED_SERVICES.length - 1 && (
                      <span className="mx-2 text-[#5EC2B1]/60" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </p>
            </div>
          </article>

          {/* Card 02: 1-Tap WhatsApp & Direct Booking */}
          <article className="sahayak-card lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                  02
                </span>
                <MessageCircle className="h-5 w-5 text-[#5EC2B1]" aria-hidden="true" />
              </div>

              <h3 className="mt-4 font-display text-xl font-bold text-[#F5F3EE] tracking-tight">
                1-Tap WhatsApp &amp; Direct Booking
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-[1.68] text-[#B8C5D2]">
                Get instant booking updates, worker job acceptance alerts, live location sharing on
                WhatsApp, and real completion proof photos directly inside the app.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.07] text-xs text-[#9AA8B6]">
              Instant booking updates · Job acceptance alerts · Completion proof photos
            </div>
          </article>

          {/* Card 03: Free Emergency Blood Donor Directory */}
          <article className="sahayak-card lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#FCA5A5] tabular-nums">
                  03
                </span>
                <Droplet
                  className="h-5 w-5 text-[#EF4444] fill-[#EF4444]/25"
                  aria-hidden="true"
                />
              </div>

              <h3 className="mt-4 font-display text-xl font-bold text-[#F5F3EE] tracking-tight">
                Free Emergency Blood Donor Directory
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-[1.68] text-[#B8C5D2]">
                Quick local blood group search (A+, B+, O-, AB+ and all groups) to reach voluntary
                island donors directly for urgent hospital and family emergencies—100% free.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.07] text-xs text-[#FCA5A5]/90">
              Voluntary island donors · Direct emergency contact · Zero fees
            </div>
          </article>

          {/* Card 04: Simple 3-Step App Guide */}
          <article className="sahayak-card lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                  04
                </span>
                <Smartphone className="h-5 w-5 text-[#5EC2B1]" aria-hidden="true" />
              </div>

              <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#F5F3EE] tracking-tight">
                Simple 3-Step App Guide
              </h3>
              <p className="mt-2 text-sm text-[#A8B6C4]">
                1. Download APK &rarr; 2. Tap &amp; Install &rarr; 3. Book Trusted Help
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-white/[0.07]">
                {INSTALL_STEPS.map((item) => (
                  <div key={item.step} className="space-y-1.5">
                    <p className="font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                      Step {item.step}
                    </p>
                    <p className="font-display text-sm font-bold text-[#F5F3EE]">{item.title}</p>
                    <p className="text-xs leading-relaxed text-[#9AA8B6]">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-between gap-3">
              <span className="text-xs text-[#9AA8B6]">Ready in under a minute on Android</span>
              <button
                type="button"
                onClick={onDownloadClick}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-semibold text-[#5EC2B1] hover:text-[#70D0BF] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Download APK Now</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
