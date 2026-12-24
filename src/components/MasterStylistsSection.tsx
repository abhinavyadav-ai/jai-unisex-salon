import Link from "next/link";
import { Award, ShieldCheck, Star } from "lucide-react";
import { SalonImage } from "@/components/SalonImage";
import { AnimateChoiceCard } from "@/components/ui/AnimatePrimitives";
import type { SalonConfigDTO } from "@/modules/config/service";

export interface MasterStylistCardItem {
  id: string;
  name: string;
  serviceName: string;
  experience: string;
  rating: number;
  image: string;
}

export function MasterStylistsSection({
  config,
  stylists,
  showAboutLink = true,
}: {
  config: SalonConfigDTO;
  stylists: MasterStylistCardItem[];
  showAboutLink?: boolean;
}) {
  // Deduplicate by stylist name so top unique barbers/beauticians appear cleanly
  const uniqueStylists: MasterStylistCardItem[] = [];
  const seen = new Set<string>();
  for (const s of stylists) {
    const key = s.name.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      uniqueStylists.push(s);
    }
    if (uniqueStylists.length >= 4) break;
  }

  return (
    <section
      id="master-stylists"
      aria-label="Meet Our Master Stylists and Founder"
      className="mt-6 space-y-3"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-[17px] font-extrabold text-[#111111] tracking-tight">
          Meet Our Master Stylists
        </h2>
        {showAboutLink && (
          <Link
            href="/about"
            className="text-xs font-bold text-[#F96D24] hover:underline"
          >
            Our Story →
          </Link>
        )}
      </div>

      {/* Founder & Owner E-E-A-T Card */}
      <article className="rounded-3xl bg-[#141414] text-white p-5 shadow-md space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white/10 shrink-0 relative">
              <SalonImage
                src={uniqueStylists[0]?.image || "/images/spec-1.jpg"}
                alt={`${config.founderName}, ${config.founderRole} at ${config.salonName}`}
                fill
                sizes="48px"
                className="object-cover object-top"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#F96D24]">
                {config.founderRole}
              </p>
              <h3 className="text-[15px] font-extrabold text-white truncate">
                {config.founderName}
              </h3>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white shrink-0">
            <Award className="w-3.5 h-3.5 text-[#F96D24]" />
            {config.founderYearsExp}+ yrs
          </span>
        </div>

        <p className="text-xs text-white/80 leading-relaxed">
          {config.founderBio}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] font-bold text-emerald-400">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15">
            <ShieldCheck className="w-3 h-3" />
            Fresh Blade &amp; Sanitized Tools Per Guest
          </span>
        </div>
      </article>

      {/* Specialist Team Grid */}
      {uniqueStylists.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {uniqueStylists.map((st) => (
            <AnimateChoiceCard key={st.id}>
              <Link
                href={`/book/${st.id}`}
                className="rounded-2xl bg-white p-3 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center gap-2.5 hover:shadow-md transition-shadow"
              >
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F1F1F1] relative shrink-0">
                  <SalonImage
                    src={st.image}
                    alt={`${st.name} — ${st.serviceName} specialist at ${config.salonName}`}
                    fill
                    sizes="44px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-[#111111] truncate">
                    {st.name}
                  </h3>
                  <p className="text-[10px] text-[#8A8A8A] truncate">
                    {st.serviceName}
                  </p>
                  <p className="text-[10px] font-bold text-[#F96D24] inline-flex items-center gap-1 mt-0.5">
                    <Star className="w-2.5 h-2.5 fill-[#FACC15] text-[#FACC15]" />
                    {st.rating.toFixed(1)} • {st.experience}
                  </p>
                </div>
              </Link>
            </AnimateChoiceCard>
          ))}
        </div>
      )}
    </section>
  );
}
