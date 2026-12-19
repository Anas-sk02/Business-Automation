import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  Eye,
  Check,
  Shield,
  Zap,
  TrendingUp,
  MapPin,
  MessageCircle,
} from "lucide-react";

const ASSET = {
  hero: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80",
  dental: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=800&q=80",
  salon: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80",
  cafe: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80",
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f7fbf8] text-[#10251a] overflow-x-hidden selection:bg-[#eaf7ef] selection:text-[#087753]">
      {/* Navigation */}
      <header>
      <nav className="h-[76px] w-[min(1240px,calc(100%-48px))] mx-auto flex items-center justify-between relative z-20">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-lg tracking-tight font-head">
          <span className="w-[34px] h-[34px] rounded-[11px] bg-gradient-to-br from-[#1ac77e] to-[#087753] flex items-center justify-center text-white shadow-[0_7px_15px_rgba(8,119,83,0.25)] relative ring-1 ring-white/50">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="text-[#10251a]">SignalForge</span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-[#4d5f54] text-xs font-semibold">
          <a href="#workflow" className="hover:text-[#087753] transition-colors">How it works</a>
          <a href="#product" className="hover:text-[#087753] transition-colors">Platform</a>
          <a href="#safeguards" className="hover:text-[#087753] transition-colors">Safeguards</a>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/login"
            className="inline-flex items-center justify-center h-[38px] px-3 sm:px-4 rounded-[11px] bg-white border border-[#e5ece7] text-[#31503e] text-xs font-bold hover:bg-[#f7faf8] transition-all shadow-sm whitespace-nowrap"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center h-[38px] px-3 sm:px-4 rounded-[11px] bg-[#087753] text-white text-xs font-bold hover:bg-[#065c40] transition-all shadow-[0_8px_18px_rgba(8,119,83,0.2)] whitespace-nowrap"
          >
            Create account
          </Link>
        </div>
      </nav>
      </header>

      <main>
      {/* Hero Section */}
      <section className="w-[min(1240px,calc(100%-48px))] mx-auto pt-10 pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative">
        <div className="absolute w-[520px] h-[520px] right-[5%] top-4 rounded-full bg-[radial-gradient(circle,rgba(200,242,215,0.65),rgba(234,249,239,0.35)_55%,transparent_72%)] blur-[25px] pointer-events-none -z-0" />

        {/* Hero Copy */}
        <div className="lg:col-span-6 relative z-10 space-y-6">
          <div className="eyebrow flex items-center gap-2">
            <span className="live-dot" />
            <span>OUTREACH WITH PROOF</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold font-head leading-[1.05] tracking-tight text-[#10251a]">
            Turn local websites into{" "}
            <em className="not-italic text-[#087753] relative inline-block">
              new clients.
              <span className="absolute left-0 right-0 h-2.5 bottom-1 bg-[#25d366]/25 rounded-full -z-10" />
            </em>
          </h1>

          <p className="max-w-[465px] text-[#4d5f54] text-sm sm:text-base leading-relaxed">
            Find the businesses that need you. Show them exactly why. Start a better conversation—one human-approved WhatsApp message at a time.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/today"
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[11px] bg-[#087753] text-white text-xs font-bold hover:bg-[#065c40] transition-all shadow-[0_8px_18px_rgba(8,119,83,0.2)]"
            >
              Explore platform <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="#product"
              className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-[11px] bg-white border border-[#e5ece7] text-[#31503e] text-xs font-bold hover:bg-[#f7faf8] transition-all shadow-sm"
            >
              <Eye className="w-3.5 h-3.5 text-[#087753]" /> Live demo
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 text-[11px] text-[#4d5f54]">
            <div className="flex -space-x-1.5">
              <span className="w-6 h-6 rounded-full border-2 border-[#f7fbf8] bg-[#d8efdf] text-[#26744e] text-[9px] font-bold flex items-center justify-center">A</span>
              <span className="w-6 h-6 rounded-full border-2 border-[#f7fbf8] bg-[#f5e6d9] text-[#906043] text-[9px] font-bold flex items-center justify-center">R</span>
              <span className="w-6 h-6 rounded-full border-2 border-[#f7fbf8] bg-[#dfe9fa] text-[#5677a9] text-[9px] font-bold flex items-center justify-center">M</span>
            </div>
            <span>
              <strong className="text-[#405b49]">Built for agencies</strong> that lead with value
            </span>
            <span className="pill green ml-1">● WhatsApp live</span>
          </div>
        </div>

        {/* Hero Visuals */}
        <div className="lg:col-span-6 relative h-[420px] sm:h-[490px] flex items-center justify-center">
          {/* Main Photo Card */}
          <div className="absolute right-0 top-[4%] w-[82%] h-[88%] rounded-[30px] overflow-hidden bg-[#e4efe7] shadow-[0_25px_65px_rgba(30,87,52,0.18)] rotate-1 border border-white/60">
            <Image
              src={ASSET.hero}
              alt="Welcoming modern clinic"
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 45vw"
              className="object-cover"
            />
          </div>

          {/* Floating Glass Audit Card */}
          <div className="glass absolute left-1 sm:left-0 top-6 sm:top-12 w-[172px] sm:w-[215px] p-3 sm:p-4 text-[#10251a] z-20">
            <div className="text-[10px] font-bold flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#087753]">
                <Zap className="w-3 h-3 fill-current" /> Website audit
              </span>
              <span className="pill amber text-[8px] py-0.5 px-2">Needs work</span>
            </div>
            <div className="radial-gauge my-3 [--tone:#ed8d65] [--score:34]">
              <b>34</b>
            </div>
            <div className="text-center -mt-1 mb-2">
              <small className="text-[9px] text-[#4d5f54] font-medium">Performance score</small>
            </div>
            <div className="border-t border-[#edf1ed] pt-2 space-y-1 text-[9px] text-[#4d5f54]">
              <div className="flex justify-between">
                <span>First paint</span>
                <b className="text-[#92400e]">4.2 sec</b>
              </div>
              <div className="flex justify-between">
                <span>Mobile viewport</span>
                <b className="text-[#b91c1c]">Fail</b>
              </div>
            </div>
          </div>

          {/* Floating Glass WhatsApp Chat Card */}
          <div className="glass absolute right-1 sm:-right-2 bottom-4 sm:bottom-6 w-[188px] sm:w-[235px] p-3 sm:p-3.5 z-20" style={{ animationDelay: "-2.5s" }}>
            <div className="flex items-center gap-2 border-b border-[#edf1ed] pb-2">
              <span className="w-7 h-7 rounded-full bg-[#e4f5e9] text-[#087753] flex items-center justify-center">
                <MessageCircle className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <b className="block text-[10px] text-[#10251a] truncate">Dr. Mehta Dental</b>
                <small className="block text-[8px] text-[#087753]">Business account · online</small>
              </div>
            </div>
            <div className="mt-2.5 text-[9px] leading-relaxed p-2 rounded-[10px] bg-[#f2f5f2] text-[#36483d] max-w-[90%]">
              Hi! We noticed your mobile site takes 4.2 seconds to load…
            </div>
            <div className="mt-1.5 text-[9px] leading-relaxed p-2 rounded-[10px] bg-[#d9fdd3] text-[#10251a] ml-auto max-w-[92%]">
              Thanks for sharing this—can you tell me more?{" "}
              <span className="text-[#1d4ed8] font-bold text-[8px]">✓✓</span>
            </div>
            <div className="flex gap-1 mt-2 bg-[#f3f5f2] rounded-lg p-1.5 w-max">
              <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-1" />
              <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-2" />
              <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-3" />
            </div>
          </div>

          {/* Bottom Trust Badge */}
          <div className="absolute left-6 -bottom-3 flex items-center gap-1.5 text-[10px] font-bold text-[#31503e] z-10 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/60 shadow-sm">
            <Shield className="w-3.5 h-3.5 text-[#087753]" /> Every message reviewed by you first
          </div>
        </div>
      </section>

      {/* 4-Step Workflow Section */}
      <section className="py-20 bg-white border-y border-[#edf1ed]" id="workflow">
        <div className="w-[min(1150px,calc(100%-48px))] mx-auto">
          <div className="text-center max-w-[640px] mx-auto mb-12 space-y-2">
            <span className="eyebrow">A CLEARER WAY TO CONNECT</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-head tracking-tight text-[#10251a]">
              From local search to a real conversation.
            </h2>
            <p className="text-xs sm:text-sm text-[#4d5f54] leading-relaxed">
              One thoughtful workflow turns public signals into outreach that feels personal, not automated.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: "01",
                icon: MapPin,
                title: "Find local businesses",
                desc: "Discover nearby clinics, salons, cafés and more from Google Places with real contact details.",
              },
              {
                step: "02",
                icon: Zap,
                title: "Find the friction",
                desc: "Audit mobile speed and SEO to uncover high-impact performance bottlenecks before pitching.",
              },
              {
                step: "03",
                icon: MessageCircle,
                title: "Start with proof",
                desc: "Review an evidence-backed WhatsApp pitch with speed metrics. You decide what gets sent.",
              },
              {
                step: "04",
                icon: TrendingUp,
                title: "Move the deal forward",
                desc: "Track incoming replies, follow-ups, and won contracts across a streamlined 6-stage pipeline.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-5 border border-[#edf1ed] bg-[#fbfdfb] rounded-[17px] hover:shadow-[0_14px_40px_rgba(28,69,48,0.08)] hover:-translate-y-1 transition-all relative"
                >
                  <small className="text-[9px] font-extrabold tracking-widest text-[#4d5f54]">
                    STEP {item.step}
                  </small>
                  <div className="w-10 h-10 rounded-[12px] bg-[#e9f7ee] text-[#087753] flex items-center justify-center my-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <b className="block text-sm font-bold text-[#10251a] mb-1 font-head">{item.title}</b>
                  <p className="text-[11px] text-[#4d5f54] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Showcase Split */}
      <section className="py-20 bg-[#f2f8f4]" id="product">
        <div className="w-[min(1150px,calc(100%-48px))] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="eyebrow">SEE WHAT THEY SEE</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-head leading-tight text-[#10251a]">
              Proof on the screen.<br />A person in the loop.
            </h2>
            <p className="text-xs sm:text-sm text-[#4d5f54] leading-relaxed">
              Pair a clear website audit with a warm, specific WhatsApp message. No guesswork, no send-before-review.
            </p>

            <div className="space-y-4 pt-4">
              {[
                {
                  title: "Specific website evidence",
                  desc: "Mobile performance score, SEO signals and the exact loading delay behind the recommendation.",
                },
                {
                  title: "Human approval before sending",
                  desc: "Edit the AI draft, approve it, or reject it. Your team stays in total control of the conversation.",
                },
                {
                  title: "Connected to your pipeline",
                  desc: "Keep WhatsApp replies, follow-up reminders, and deal milestones organized in one place.",
                },
              ].map((feat) => (
                <div key={feat.title} className="flex gap-3">
                  <span className="w-6 h-6 rounded-lg bg-[#e4f5e9] text-[#16885b] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <div>
                    <b className="block text-xs font-bold text-[#10251a] font-head">{feat.title}</b>
                    <p className="text-[11px] text-[#4d5f54] leading-relaxed mt-0.5">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Device Stage Mockup */}
          <div className="lg:col-span-7 h-[360px] sm:h-[390px] rounded-[24px] bg-[radial-gradient(circle_at_70%_20%,#e0f3e6,#eaf4ed_60%,#eff6f0)] relative overflow-hidden p-4 border border-[#e5ece7]">
            {/* Browser Mockup */}
            <div className="absolute left-[5%] top-[10%] w-[76%] h-[78%] bg-white border border-[#dfe9e1] rounded-[14px] shadow-[0_20px_45px_rgba(33,73,48,0.15)] overflow-hidden">
              <div className="h-8 border-b border-[#edf1ed] px-3 flex items-center gap-1.5 text-[8px] text-[#4d5f54]">
                <span className="w-2 h-2 rounded-full bg-[#f06a5d]/60" />
                <span className="w-2 h-2 rounded-full bg-[#eab34e]/60" />
                <span className="w-2 h-2 rounded-full bg-[#1ac77e]/60" />
                <span className="ml-2 text-[#4d5f54] font-mono">SignalForge · Audit Studio</span>
              </div>
              <div className="p-4 space-y-2">
                <div>
                  <b className="block text-xs text-[#10251a] font-head">Aster Dental Studio</b>
                  <small className="text-[9px] text-[#4d5f54]">Mobile performance report · Bandra West</small>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <div className="border border-[#edf1ed] rounded-lg p-2 text-[9px] text-[#4d5f54]">
                    Performance
                    <b className="block text-sm font-extrabold text-[#087753] font-head mt-1">34</b>
                  </div>
                  <div className="border border-[#edf1ed] rounded-lg p-2 text-[9px] text-[#4d5f54]">
                    SEO Score
                    <b className="block text-sm font-extrabold text-[#087753] font-head mt-1">62</b>
                  </div>
                  <div className="border border-[#edf1ed] rounded-lg p-2 text-[9px] text-[#4d5f54]">
                    First Paint
                    <b className="block text-sm font-extrabold text-[#92400e] font-head mt-1">4.2s</b>
                  </div>
                </div>
                <div className="h-16 rounded-lg bg-gradient-to-b from-[#effaf2] to-[#fafffb] border border-[#edf1ed] flex items-center justify-center text-[9px] text-[#4d5f54]">
                  Speed & Core Web Vitals breakdown
                </div>
              </div>
            </div>

            {/* Phone Mockup with WhatsApp */}
            <div className="absolute right-[4%] bottom-[6%] w-[140px] h-[260px] border-4 border-[#173d2b] rounded-[26px] bg-[#f5f8f5] p-2 shadow-[0_20px_40px_rgba(23,60,38,0.45)] z-10 flex flex-col">
              <div className="w-12 h-2 rounded-b-md bg-[#173d2b] mx-auto -mt-2 mb-1.5" />
              <div className="text-[8px] text-[#087753] flex items-center gap-1 font-bold border-b border-[#edf1ed] pb-1">
                <MessageCircle className="w-2.5 h-2.5" /> Aster Dental
              </div>
              <div className="flex-1 bg-[#e9f0e9] rounded-md p-1.5 mt-1 space-y-1 overflow-hidden">
                <div className="text-[7px] p-1 bg-white rounded text-[#36483d] leading-tight">
                  Hi Dr. Shah, I was checking your mobile site…
                </div>
                <div className="text-[7px] p-1 bg-[#d9fdd3] rounded text-[#10251a] leading-tight ml-auto w-max">
                  Happy to take a look, thanks! <span className="text-[#1d4ed8]">✓✓</span>
                </div>
                <div className="flex gap-0.5 bg-white/80 rounded p-1 w-max">
                  <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-1" />
                  <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-2" />
                  <i className="w-1 h-1 rounded-full bg-[#9da99f] animate-typing-3" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Made for Local Experts Bento Cards */}
      <section className="py-20 bg-white">
        <div className="w-[min(1150px,calc(100%-48px))] mx-auto space-y-10">
          <div className="text-center max-w-[640px] mx-auto space-y-2">
            <span className="eyebrow">MADE FOR LOCAL EXPERTS</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-head tracking-tight text-[#10251a]">
              Find the next business that needs your craft.
            </h2>
            <p className="text-xs sm:text-sm text-[#4d5f54] leading-relaxed">
              Target high-intent local categories where page speed and mobile UX directly drive new appointments and bookings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              {
                img: ASSET.dental,
                category: "Healthcare",
                title: "Dental clinics",
              },
              {
                img: ASSET.salon,
                category: "Beauty & wellness",
                title: "Luxury salons",
              },
              {
                img: ASSET.cafe,
                category: "Hospitality",
                title: "Fine dining & cafés",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="group relative h-[270px] rounded-[17px] overflow-hidden shadow-[0_12px_28px_rgba(35,71,48,0.1)]"
              >
                <Image
                  src={card.img}
                  alt={card.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081e12]/85 via-transparent to-transparent" />
                <div className="absolute left-4 bottom-4 text-white z-10">
                  <small className="block text-[10px] text-white/80 font-medium">{card.category}</small>
                  <b className="block text-lg font-bold font-head mt-0.5">{card.title}</b>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Safeguards Section */}
      <section className="py-20 bg-[#f7fbf8] border-t border-[#edf1ed]" id="safeguards">
        <div className="w-[min(1150px,calc(100%-48px))] mx-auto space-y-10">
          <div className="text-center max-w-[640px] mx-auto space-y-2">
            <span className="eyebrow">BUILT AROUND TRUST</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-head tracking-tight text-[#10251a]">
              Careful by design.
            </h2>
            <p className="text-xs sm:text-sm text-[#4d5f54] leading-relaxed">
              Thoughtful agency outreach starts with safeguards, not shortcuts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            <div className="p-6 bg-white border border-[#e5ece7] rounded-[17px] flex items-start gap-4">
              <span className="w-12 h-12 rounded-xl bg-[#e9f7ee] text-[#087753] flex items-center justify-center shrink-0">
                <Shield className="w-6 h-6" />
              </span>
              <div className="space-y-1.5">
                <b className="block text-sm font-bold text-[#10251a] font-head">One-click human approval</b>
                <p className="text-xs text-[#4d5f54] leading-relaxed">
                  Every AI-drafted pitch is strictly a draft. Your team reviews, personalizes, and explicitly approves before any WhatsApp message is sent.
                </p>
              </div>
            </div>

            <div className="p-6 bg-white border border-[#e5ece7] rounded-[17px] flex items-start gap-4">
              <span className="w-12 h-12 rounded-xl bg-[#e9f7ee] text-[#087753] flex items-center justify-center shrink-0">
                <MessageCircle className="w-6 h-6" />
              </span>
              <div className="space-y-1.5">
                <b className="block text-sm font-bold text-[#10251a] font-head">Zero-ban WhatsApp dispatch</b>
                <p className="text-xs text-[#4d5f54] leading-relaxed">
                  Session-aware WhatsApp dispatch with daily quota limits, real-time connection health, and instant automatic STOP opt-out suppression.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="w-[min(1150px,calc(100%-48px))] mx-auto my-14 rounded-[23px] p-8 sm:p-12 bg-gradient-to-r from-[#084e36] via-[#086944] to-[#0a7a4f] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden shadow-lg">
        <div className="space-y-1.5 relative z-10 max-w-xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold font-head leading-snug">
            Make the first message worth reading.
          </h2>
          <p className="text-xs sm:text-sm text-white/95 leading-relaxed">
            Find a local opportunity, bring the evidence, and start a human conversation.
          </p>
        </div>

        <Link
          href="/signup"
          className="relative z-10 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-[11px] bg-white text-[#087753] text-xs font-bold hover:bg-[#f7faf8] transition-all shadow-md shrink-0"
        >
          Explore SignalForge <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Footer */}
      </main>
      <footer className="h-20 w-[min(1240px,calc(100%-48px))] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#edf1ed] text-[10px] text-[#4d5f54]">
        <div className="flex items-center gap-2 font-bold font-head text-[#10251a]">
          <span className="w-5 h-5 rounded-md bg-[#087753] flex items-center justify-center text-white">
            <Sparkles className="w-3 h-3" />
          </span>
          SignalForge AI
        </div>

        <span>© 2026 SignalForge AI · Outreach, with proof.</span>

        <div className="flex items-center gap-5 font-semibold text-[#4d5f54]">
          <a href="#workflow" className="hover:text-[#087753] transition-colors">How it works</a>
          <a href="#safeguards" className="hover:text-[#087753] transition-colors">Safeguards</a>
          <Link href="/login" className="hover:text-[#087753] transition-colors">Log in</Link>
        </div>
      </footer>
    </div>
  );
}
