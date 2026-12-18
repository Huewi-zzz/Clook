"use client";

import {
  Search,
  Sigma,
  MapPin,
  ArrowRight,
  Layers,
  Zap,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export default function ClookLanding({
  onLaunchMatcher,
  onOpenMathLab,
  onOpenFoundBoard,
  onOpenReportFound,
}) {
  return (
    <div className="clook-landing min-h-screen relative overflow-x-hidden">
      {/* 1. Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[rgba(123,140,222,0.16)] bg-[#160F29]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <img
              src="/logo.webp"
              alt="Clook Owl Logo"
              className="h-10 w-10 rounded-xl object-contain"
            />
            <div className="leading-tight">
              <span className="block text-lg font-extrabold tracking-tight text-[#F8F7FF]">
                Clook
              </span>
              <span className="inline-block rounded-full bg-[#23183F] px-2 py-0.5 text-[10px] text-[#B6B0D2] border border-[rgba(123,140,222,0.2)]">
                Group 4 · Campus Lost & Found
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#B6B0D2]">
            <a href="#features" className="hover:text-[#F8F7FF] transition-colors">
              Features
            </a>
            <a href="#guide" className="hover:text-[#F8F7FF] transition-colors">
              Guide
            </a>
            <button
              type="button"
              onClick={onOpenMathLab}
              className="hover:text-[#F8F7FF] transition-colors cursor-pointer"
            >
              Math Lab
            </button>
            <button
              type="button"
              onClick={onOpenFoundBoard}
              className="hover:text-[#F8F7FF] transition-colors cursor-pointer"
            >
              Found Board
            </button>
          </nav>

          <button
            type="button"
            onClick={onLaunchMatcher}
            className="clook-btn-coral inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Launch Clook
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pt-14 pb-16 lg:pt-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-4xl sm:text-5xl lg:text-[60px] font-extrabold leading-[1.08] tracking-tight">
              The{" "}
              <span className="inline-block rounded-2xl bg-gradient-to-r from-[#7C5CFA] via-[#C04DF9] to-[#FF5275] px-4 py-0.5 text-white shadow-[0_0_36px_rgba(124,92,250,0.45)]">
                Lost & Found
              </span>{" "}
              matcher on campus.
            </h1>

            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#B6B0D2]">
              Tap the{" "}
              <span className="inline-flex items-center gap-1 rounded-md bg-[#23183F] px-2 py-0.5 text-xs font-semibold text-[#F8F7FF] border border-[rgba(123,140,222,0.25)]">
                <Search className="h-3 w-3 text-[#FF7A59]" /> clues
              </span>{" "}
              you remember, rank items with{" "}
              <span className="inline-flex items-center gap-1 rounded-md bg-[#23183F] px-2 py-0.5 text-xs font-semibold text-[#F8F7FF] border border-[rgba(123,140,222,0.25)]">
                <Sigma className="h-3 w-3 text-[#7B8CDE]" /> real math
              </span>{" "}
              in seconds, and claim what&apos;s yours at the{" "}
              <span className="inline-flex items-center gap-1 rounded-md bg-[#23183F] px-2 py-0.5 text-xs font-semibold text-[#F8F7FF] border border-[rgba(123,140,222,0.25)]">
                <MapPin className="h-3 w-3 text-[#3CD68C]" /> right desk
              </span>
              . Clook turns 26-dimension vectors into instant matches—no account needed.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onLaunchMatcher}
                className="clook-btn-coral inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white cursor-pointer"
              >
                Find My Item
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenMathLab}
                className="inline-flex items-center gap-2 rounded-xl border border-[rgba(123,140,222,0.35)] bg-[#23183F]/80 px-5 py-3 text-sm font-semibold text-[#F8F7FF] hover:bg-[#2D2050] transition-colors cursor-pointer"
              >
                Open Math Lab
                <Sigma className="h-4 w-4 text-[#7B8CDE]" />
              </button>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <img
                src="/group-avatars.webp"
                alt="Group 4 members"
                className="h-9 w-auto object-contain"
              />
              <p className="text-xs sm:text-sm text-[#B6B0D2]">
                <span className="font-semibold text-[#F8F7FF]">
                  18+ campus items waiting to claim
                </span>{" "}
                · Built for Linear Algebra with Software Simulation by Group 4
              </p>
            </div>
          </div>

          {/* Floating Phone Mockup + Owl Pop-out */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div className="relative w-full max-w-[330px]">
              <div className="rounded-[34px] border-4 border-[#35265E] bg-[#120B21] p-3 shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)]">
                <div className="rounded-[24px] bg-[#1A1230] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F8F7FF]">Smart Matcher</span>
                    <span className="rounded-full bg-[#3CD68C]/15 px-2 py-0.5 font-mono text-[10px] text-[#3CD68C]">
                      Matrix F
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#160F29] border border-[rgba(123,140,222,0.2)] px-2.5 py-1.5 text-[11px] text-[#B6B0D2]">
                    Search item, brand, location...
                  </div>
                  {[
                    { title: "Aquaflask Black Tumbler", loc: "Main Library", score: "89.4%" },
                    { title: "Matte Black Hydro Flask", loc: "College Canteen", score: "73.0%" },
                    { title: "Black Folding Umbrella", loc: "Main Library Lobby", score: "51.6%" },
                  ].map((row) => (
                    <div
                      key={row.title}
                      className="rounded-xl bg-[#23183F] border border-[rgba(123,140,222,0.18)] p-2.5 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#F8F7FF]">{row.title}</p>
                        <p className="text-[10px] text-[#B6B0D2]">{row.loc}</p>
                      </div>
                      <span className="rounded-md bg-[#3CD68C]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#3CD68C]">
                        {row.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <img
                src="/clook-mascot-hero.png"
                alt="Clook Owl Mascot"
                className="clook-float absolute -right-12 -bottom-5 z-20 w-36 sm:w-44 drop-shadow-[0_18px_30px_rgba(0,0,0,0.65)] pointer-events-none select-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three Animated Value Cards */}
      <section className="mx-auto max-w-6xl px-6 pb-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="clook-glass-card rounded-2xl p-5">
            <div className="mb-4 flex h-40 items-center justify-center overflow-hidden rounded-xl bg-[#160F29]/75 p-2">
              <img
                src="/card-describe.webp"
                alt="Describe in seconds"
                className="h-full w-auto object-contain"
              />
            </div>
            <h3 className="text-lg font-bold text-[#F8F7FF]">Describe in seconds</h3>
            <p className="mt-1.5 text-sm text-[#B6B0D2]">
              Tap quick clues like type, color, marks, and location—no long forms or typing required.
            </p>
          </div>

          <div className="clook-glass-card rounded-2xl p-5">
            <div className="mb-4 flex h-40 items-center justify-center overflow-hidden rounded-xl bg-[#160F29]/75 p-2">
              <img
                src="/clook-math.webp"
                alt="Ranked by real math"
                className="h-full w-auto object-contain"
              />
            </div>
            <h3 className="text-lg font-bold text-[#F8F7FF]">Ranked by real math</h3>
            <p className="mt-1.5 text-sm text-[#B6B0D2]">
              Every item is scored using manual Cosine Similarity and IDF Rarity weighting—zero black-box AI.
            </p>
          </div>

          <div className="clook-glass-card rounded-2xl p-5">
            <div className="mb-4 flex h-40 items-center justify-center overflow-hidden rounded-xl bg-[#160F29]/75 p-2">
              <img
                src="/card-claim.webp"
                alt="Claim with confidence"
                className="h-full w-auto object-contain"
              />
            </div>
            <h3 className="text-lg font-bold text-[#F8F7FF]">Claim with confidence</h3>
            <p className="mt-1.5 text-sm text-[#B6B0D2]">
              See exactly which campus desk holds your item, with officer-verified returns to keep things safe.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Features (#features) & Guide (#guide) */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(123,140,222,0.3)] bg-[#23183F] px-3 py-1 font-mono text-xs text-[#7B8CDE]">
            <Sparkles className="h-3.5 w-3.5 text-[#FF7A59]" /> FEATURES
          </span>
          <h2 className="mt-3 text-3xl font-extrabold">
            Everything inside the HanapCampus matcher
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {[
            { icon: Layers, title: "26-Dimension Vector q vs Matrix F", desc: "Maps item type, color, marks, campus zone, and brand into comparable vectors." },
            { icon: Sigma, title: "Step-by-Step Math Breakdown", desc: "Shows dot product, magnitudes, and Cosine Similarity before you claim." },
            { icon: Zap, title: "Live Found Board & Reporting", desc: "Report found items directly to Supabase and browse active campus listings." },
            { icon: ShieldCheck, title: "Desk & Passcode Verification", desc: "Routes claims to the right campus desk with officer-guarded status updates." },
          ].map((f) => (
            <div key={f.title} className="clook-glass-card rounded-2xl p-5 flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#160F29] border border-[rgba(123,140,222,0.25)]">
                <f.icon className="h-5 w-5 text-[#7B8CDE]" />
              </div>
              <div>
                <h3 className="font-bold text-[#F8F7FF]">{f.title}</h3>
                <p className="mt-1 text-sm text-[#B6B0D2]">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="guide" className="mx-auto max-w-6xl px-6 pt-6 pb-20">
        <div className="clook-glass-card rounded-3xl p-8">
          <h2 className="text-2xl font-extrabold text-center mb-7">
            3-Step Campus Recovery Guide
          </h2>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { step: "01", title: "Tap your clues", desc: "Build query vector q using item type, color, marks, location, and brand." },
              { step: "02", title: "Inspect Matrix F matches", desc: "Review ranked cards with match percentages and open Math Lab anytime." },
              { step: "03", title: "Claim at the desk", desc: "Head to the listed campus desk or guard office to verify and claim." },
            ].map((s) => (
              <div key={s.step} className="space-y-1.5">
                <span className="font-mono text-xs font-bold text-[#FF7A59]">STEP {s.step}</span>
                <h3 className="font-bold text-[#F8F7FF] flex items-center gap-1.5">
                  {s.title}
                  {s.step === "03" && <CheckCircle2 className="h-4 w-4 text-[#3CD68C]" />}
                </h3>
                <p className="text-sm text-[#B6B0D2]">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onLaunchMatcher}
              className="clook-btn-coral inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white cursor-pointer"
            >
              Launch Smart Matcher
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenReportFound}
              className="rounded-xl border border-[rgba(123,140,222,0.35)] bg-[#160F29]/80 px-5 py-3 text-sm font-semibold text-[#F8F7FF] hover:bg-[#2D2050] cursor-pointer"
            >
              Report Found Item
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}