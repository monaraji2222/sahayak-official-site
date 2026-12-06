import React from 'react';
import { MapPin, ShieldCheck, UserCheck } from 'lucide-react';

const TRUST_PILLARS = [
  {
    number: '01',
    icon: ShieldCheck,
    title: 'Manual ID & Document Verification',
    description:
      'Every worker profile undergoes manual identity and document checks before approval—so you always know who is arriving at your home or hospital.',
  },
  {
    number: '02',
    icon: UserCheck,
    title: 'Owner-Monitored Quality',
    description:
      'Backed by real job completion proof, transparent service categories, and direct local accountability overseen by Mohan Prakash.',
  },
  {
    number: '03',
    icon: MapPin,
    title: '100% Local Focus',
    description:
      'Designed specifically for residents, families, and hospitals across Sri Vijaya Puram and the Andaman & Nicobar Islands—never a generic listing directory.',
  },
];

export const TrustSafetySection: React.FC = () => {
  return (
    <section
      id="trust-safety"
      className="py-16 sm:py-24 border-b border-white/[0.06] scroll-mt-24"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left editorial intro */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#5EC2B1] uppercase">
              Safety &amp; Local Accountability
            </p>
            <h2 className="mt-2.5 font-display text-2xl sm:text-3xl lg:text-[34px] font-bold text-[#F5F3EE] tracking-tight leading-[1.15] [text-wrap:balance]">
              Built for Safety &amp; Trust in Andaman &amp; Nicobar Islands
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#A8B6C4] leading-relaxed">
              Finding dependable domestic help, skilled repair technicians, or emergency care
              should never depend on unverified numbers. Sahayak brings local verification and
              accountability into one simple Android app.
            </p>

            <p className="mt-6 text-xs text-[#7E8D9C]">
              Manual Checks <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
              Zero Fake Listings <span aria-hidden="true" className="mx-1.5 text-white/25">·</span>
              Andaman &amp; Nicobar Islands
            </p>
          </div>

          {/* Right hairline-divided trust pillars */}
          <div className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.number}
                  className="py-6 sm:py-7 flex items-start gap-4 sm:gap-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5EC2B1]/12 border border-[#5EC2B1]/25 text-[#5EC2B1]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#5EC2B1] tabular-nums">
                        {pillar.number}
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#F5F3EE] tracking-tight">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-sm text-[#A8B6C4] leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
