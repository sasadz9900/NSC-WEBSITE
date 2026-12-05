"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ChromaVideoCanvas } from "./ChromaVideoCanvas";
import { ArrowDown, ChevronDown, Leaf, UserPlus } from "lucide-react";

interface HeroSectionProps {
  onStartJourney: () => void;
}

export function HeroSection({ onStartJourney }: HeroSectionProps) {
  return (
    <section
      id="hero"
      aria-label="Start the Journey Hero"
      className="relative w-full min-h-[100dvh] md:min-h-[min(100dvh,780px)] lg:h-screen lg:min-h-[640px] overflow-hidden flex flex-col justify-between md:justify-center items-center pt-[76px] pb-[max(1.25rem,env(safe-area-inset-bottom))] px-3 md:p-0 select-none"
    >
      {/* Target anchor for #start-here */}
      <div id="start-here" className="absolute top-0 left-0 w-full h-0 pointer-events-none" />
      {/* Background Layer: Handcrafted Chalkboard & Papercraft Environment */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Image
          src="/assets/nsc/nsc-background.png"
          alt="NS Club Chalkboard Environment"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center pointer-events-none"
        />
        {/* Subtle vignette for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/45 md:from-black/25 md:to-black/35 pointer-events-none" />
      </div>

      {/* Mobile-First Editorial Header Band (< 768px only) */}
      <div className="relative z-20 md:hidden w-full max-w-[440px] mx-auto text-center px-2 pt-1 flex flex-col items-center gap-2 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7E8D0]/95 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#1A3B23] shadow-[0_3px_10px_rgba(0,0,0,0.3)] border border-[#D4B082]">
          <Leaf className="w-3.5 h-3.5 text-[#1F5E34]" aria-hidden="true" />
          Natural Sciences Club
        </span>
        <h1 className="font-serif text-[clamp(1.4rem,5.5vw,1.85rem)] font-bold leading-[1.15] text-[#FDF6EA] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]">
          Where Curiosity Meets Nature &amp; Science
        </h1>
        <p className="text-[13px] leading-snug text-[#F5ECD9]/85 max-w-[33ch] drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
          University of Blida 1 • Science, creativity, field events &amp; student community.
        </p>
      </div>

      {/* Main Interactive Character with Tracking & Clickable Sign */}
      <div className="relative z-10 w-full max-w-[1200px] px-1 sm:px-4 md:px-6 flex flex-col items-center justify-center my-auto md:my-0 md:-mt-6 pointer-events-none">
        <ChromaVideoCanvas onJourneyClick={onStartJourney} />
      </div>

      {/* Mobile Primary Actions (< 768px only) */}
      <div className="relative z-20 md:hidden w-full max-w-[420px] mx-auto px-2 pb-1 flex flex-col items-center gap-2.5 pointer-events-auto">
        <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#FCEFD5]/75 text-center">
          Tap the sign above or start below
        </p>
        <div className="w-full flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onStartJourney}
            className="flex-1 min-w-[170px] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#F7E8D0] hover:bg-[#FFF5E2] active:scale-[0.98] px-4 py-2.5 text-[14px] font-bold text-[#14351F] border-2 border-[#C79C66] shadow-[0_6px_18px_rgba(0,0,0,0.42)] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE08D]"
          >
            <span>Start the Journey</span>
            <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
          <Link
            href="/join"
            className="min-h-[48px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F311C]/85 hover:bg-[#174629] active:scale-[0.98] px-4 py-2.5 text-[14px] font-bold text-[#FCEFD5] border border-[#F3DFBC]/45 shadow-[0_6px_16px_rgba(0,0,0,0.38)] backdrop-blur-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE08D]"
          >
            <UserPlus className="w-4 h-4 shrink-0 text-[#FDE08D]" aria-hidden="true" />
            <span>Join Us</span>
          </Link>
        </div>
      </div>

      {/* Desktop / Tablet Hint / Scroll Indicator at bottom (md+) */}
      <button
        type="button"
        onClick={onStartJourney}
        className="hidden md:flex absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 flex-col items-center gap-1.5 opacity-75 hover:opacity-100 transition-opacity cursor-pointer group pointer-events-auto"
      >
        <span className="font-mono text-[11px] sm:text-xs tracking-widest uppercase text-white/80 group-hover:text-nsc-bioluminescent transition-colors">
          Click Sign to Begin
        </span>
        <ChevronDown className="w-4 h-4 text-white/70 group-hover:text-nsc-bioluminescent animate-bounce transition-colors" />
      </button>
    </section>
  );
}

