"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import Image from "next/image";
import { PINK_HOPE_MESSAGES, HopeMessage } from "@/data/pinkHopeMessages";
import { smoothScrollTo } from "./utils/smoothScroll";
import { usePrefersReducedMotion } from "./utils/usePrefersReducedMotion";

type InteractionState = "idle" | "pulling" | "revealed" | "replacing";

export function PinkHopeSection() {
  const sectionRef = useRef<HTMLElement>(null);

  // -------------------------------------------------------------
  // Reduced Motion Detection
  // -------------------------------------------------------------
  const prefersReducedMotion = usePrefersReducedMotion();

  // -------------------------------------------------------------
  // State Machine: idle -> pulling -> revealed -> replacing
  // -------------------------------------------------------------
  const [interactionState, setInteractionState] = useState<InteractionState>("idle");
  const [currentMessage, setCurrentMessage] = useState<HopeMessage | null>(null);
  const [isTextVisible, setIsTextVisible] = useState(false);

  const lastActionTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pick a random message, avoiding immediate repetition
  const selectNextMessage = useCallback((prevId?: number): HopeMessage => {
    const pool = prevId
      ? PINK_HOPE_MESSAGES.filter((m) => m.id !== prevId)
      : PINK_HOPE_MESSAGES;
    const index = Math.floor(Math.random() * pool.length);
    return pool[index];
  }, []);

  // -------------------------------------------------------------
  // Action Handlers
  // -------------------------------------------------------------

  // Triggered when Pink Hope Box is clicked/tapped or activated via keyboard
  const handleBoxActivate = useCallback(() => {
    const now = Date.now();
    if (now - lastActionTimeRef.current < 280) return;
    lastActionTimeRef.current = now;

    if (interactionState !== "idle") return;

    const nextMsg = selectNextMessage(currentMessage?.id);
    setCurrentMessage(nextMsg);
    setInteractionState("pulling");
    setIsTextVisible(false);

    if (timerRef.current) clearTimeout(timerRef.current);

    const pullDuration = prefersReducedMotion ? 50 : 450;
    timerRef.current = setTimeout(() => {
      setInteractionState("revealed");
      // Soft reveal for live HTML text
      setTimeout(() => {
        setIsTextVisible(true);
      }, 50);
    }, pullDuration);
  }, [interactionState, currentMessage, selectNextMessage, prefersReducedMotion]);

  // Triggered when "Another Note ♡" is clicked
  const handleAnotherNote = useCallback(() => {
    const now = Date.now();
    if (now - lastActionTimeRef.current < 280) return;
    lastActionTimeRef.current = now;

    if (interactionState !== "revealed") return;

    setInteractionState("replacing");
    setIsTextVisible(false);

    if (timerRef.current) clearTimeout(timerRef.current);

    const replaceDuration = prefersReducedMotion ? 50 : 350;
    timerRef.current = setTimeout(() => {
      const nextMsg = selectNextMessage(currentMessage?.id);
      setCurrentMessage(nextMsg);
      setInteractionState("revealed");
      setTimeout(() => {
        setIsTextVisible(true);
      }, 50);
    }, replaceDuration);
  }, [interactionState, currentMessage, selectNextMessage, prefersReducedMotion]);

  // Return to Idle state (close the note back into the box)
  const handleCloseNote = useCallback(() => {
    const now = Date.now();
    if (now - lastActionTimeRef.current < 280) return;
    lastActionTimeRef.current = now;

    setIsTextVisible(false);
    setInteractionState("idle");
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Navigation back to Page 4 (The Break Time)
  const handleBackToBreakTime = useCallback(() => {
    smoothScrollTo("break-time");
  }, []);

  return (
    <section
      id="pink-hope"
      ref={sectionRef}
      aria-label="Pink Hope — A Corner of Hope & Support"
      className="relative w-full overflow-hidden bg-[#0A1A10] text-white selection:bg-pink-500/25"
    >
      {/* ========================================================= */}
      {/* DESKTOP LAYOUT (>= md): Authentic 16:9 Scrapbook Scene    */}
      {/* ========================================================= */}
      <div className="relative hidden md:block w-full overflow-hidden bg-[#0A1A10]">
        {/* Ambient deep forest-green backdrop for ultra-wide screens */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <Image
            src="/assets/nsc/backgrounds/welcome-scene-ambient-backdrop.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-center pointer-events-none opacity-85"
          />
        </div>

        {/* 16:9 Stage Container (1672 x 941 canvas ratio) */}
        <div className="relative z-10 w-full aspect-[1672/941] select-none overflow-hidden">
          {/* 1. Desktop Background Base */}
          <div className="absolute inset-0 z-[1] pointer-events-none">
            <Image
              src="/assets/nsc/page05/backgrounds/pink-hope-desktop-background.png"
              alt="Pink Hope - Handcrafted Club Scene with Wall Mural, Chalkboard, and Wooden Table"
              fill
              sizes="(max-width: 1920px) 100vw, 1920px"
              priority
              className="object-cover select-none pointer-events-none"
            />
          </div>

          {/* 2. Delicate Scrapbook Decorative Accents */}
          {/* Subtle gold sparkles near the top */}
          <div className="pointer-events-none absolute z-[3] left-[38%] top-[12%] w-[3.5%] opacity-75">
            <Image
              src="/assets/nsc/page05/decor/gold_sparkles.png"
              alt=""
              width={60}
              height={60}
              className="w-full h-auto object-contain"
            />
          </div>

          {/* Hand-drawn heart doodle above the character */}
          <div className="pointer-events-none absolute z-[3] left-[27%] top-[34%] w-[2.8%] opacity-70 rotate-[-8deg]">
            <Image
              src="/assets/nsc/page05/decor/heart_doodle.png"
              alt=""
              width={50}
              height={50}
              className="w-full h-auto object-contain"
            />
          </div>

          {/* 3. Handcrafted Contact Shadows on the Wooden Tabletop */}
          {/* Contact shadow directly beneath NSC Girl feet */}
          <div
            className="pointer-events-none absolute select-none"
            style={{
              left: "22.2%",
              top: "92.0%",
              width: "14.2%",
              height: "14px",
              background: "radial-gradient(ellipse at center, rgba(12, 6, 2, 0.78) 0%, rgba(22, 12, 6, 0.42) 50%, transparent 75%)",
              filter: "blur(3.5px)",
              zIndex: 3,
            }}
          />

          {/* Contact shadow directly beneath Pink Hope Box base */}
          <div
            className="pointer-events-none absolute select-none"
            style={{
              left: "41.8%",
              top: "92.0%",
              width: "21.0%",
              height: "16px",
              background: "radial-gradient(ellipse at center, rgba(12, 6, 2, 0.82) 0%, rgba(22, 12, 6, 0.45) 50%, transparent 75%)",
              filter: "blur(4px)",
              zIndex: 4,
            }}
          />

          {/* 4. Original NSC Girl (Cardboard Character) — Physically Resting on Table */}
          {/* Grounded baseline: y = 874px on 1672x941 canvas */}
          <div
            className="pointer-events-none absolute z-[4] select-none"
            style={{
              left: "21.23%",
              top: "50.14%",
              width: "16.15%",
              filter: "drop-shadow(2px 6px 8px rgba(18, 10, 5, 0.42))",
            }}
          >
            <div className="relative w-full aspect-[936/1416]">
              <Image
                src="/assets/nsc/page05/character/nsc-girl-original.png"
                alt="NSC Girl seated on the wooden table beside the Pink Hope box"
                fill
                priority
                sizes="(max-width: 1920px) 20vw, 320px"
                className="object-contain select-none pointer-events-none"
              />
            </div>
          </div>

          {/* 5. Original Pink Hope Box (Interactive Button Hotspot) — Physically Resting on Table */}
          {/* Grounded baseline: y = 874px on 1672x941 canvas */}
          <div
            className="absolute z-[5] select-none"
            style={{
              left: "40.67%",
              top: "36.27%",
              width: "23.33%",
              filter: "drop-shadow(2px 8px 10px rgba(18, 10, 5, 0.45))",
            }}
          >
            <div className="relative w-full aspect-[935/1296]">
              <Image
                src="/assets/nsc/page05/box/pink-hope-box.png"
                alt="Pink Hope Box resting on the wooden table"
                fill
                priority
                sizes="(max-width: 1920px) 25vw, 420px"
                className="object-contain select-none pointer-events-none"
              />

              {/* Accessible Hotspot Button (Zero hover glow, accessible keyboard focus) */}
              <button
                type="button"
                onClick={handleBoxActivate}
                aria-label="Pink Hope Box — Click to receive a note of hope"
                className={`absolute inset-0 z-10 w-full h-full rounded-3xl bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 transition-transform duration-150 ${
                  interactionState === "idle"
                    ? "cursor-pointer active:scale-[0.99]"
                    : "cursor-default"
                }`}
                style={{
                  WebkitTapHighlightColor: "transparent",
                  touchAction: "manipulation",
                }}
              >
                <span className="sr-only">Click the Pink Hope box to receive a note of hope</span>
              </button>
            </div>
          </div>

          {/* 6. State A: Idle Instruction Paper Banner */}
          {interactionState === "idle" && (
            <div
              className={`absolute z-[10] pointer-events-none select-none transition-all duration-300 ${
                prefersReducedMotion ? "opacity-100" : "animate-in fade-in zoom-in-95 duration-300"
              }`}
              style={{
                left: "52.3%",
                top: "27.5%",
                transform: "translateX(-50%)",
                width: "min(340px, 22vw)",
              }}
            >
              <div className="relative bg-[#FFFDF5] text-stone-900 px-4 py-2.5 rounded-xl border-2 border-[#F3D5DF] shadow-[0_8px_20px_rgba(0,0,0,0.45)] text-center font-mono">
                {/* Decorative Pink Pushpin */}
                <div className="absolute -top-2 left-6 w-3.5 h-3.5 rounded-full bg-pink-500 shadow border border-pink-300" />
                <p className="font-bold text-xs md:text-sm text-stone-900 leading-snug">
                  Click the box to get a little note of hope ♡
                </p>
                <p className="text-[10px] md:text-[11px] text-pink-700 font-semibold mt-0.5">
                  A comforting thought for your day ✨
                </p>

                {/* Curved Arrow Doodle Pointing to Box Opening */}
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-8 h-8 opacity-90">
                  <Image
                    src="/assets/nsc/page05/decor/curved_arrow_doodle.png"
                    alt=""
                    width={32}
                    height={32}
                    className="w-full h-auto object-contain rotate-[80deg] filter invert sepia hue-rotate-[290deg]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 7. States B, C, D: Emerging & Revealed Hope Message Note */}
          {interactionState !== "idle" && currentMessage && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Your note of hope"
              className={`absolute z-[20] select-none transition-all ${
                prefersReducedMotion ? "duration-0" : "duration-400 ease-out"
              }`}
              style={{
                left: "52.3%",
                top: "32.5%",
                width: "min(330px, 21vw)",
                transform:
                  interactionState === "pulling"
                    ? "translateX(-50%) translateY(45px) scale(0.88) rotate(0deg)"
                    : interactionState === "replacing"
                    ? "translateX(-50%) translateY(12px) scale(0.96) rotate(-0.5deg)"
                    : "translateX(-50%) translateY(0) scale(1) rotate(-1.5deg)",
                opacity: interactionState === "pulling" ? 0.95 : 1,
              }}
            >
              {/* Paper Note Card */}
              <div
                className="relative w-full aspect-[283/220] rounded-xl overflow-hidden filter drop-shadow-[0_16px_30px_rgba(0,0,0,0.6)]"
                style={{
                  backgroundImage: "url('/assets/nsc/page05/message_paper/hope-message-paper-blank.png')",
                  backgroundSize: "100% 100%",
                  backgroundRepeat: "no-repeat",
                }}
              >
                {/* Decorative corner binder clip */}
                <div className="absolute -top-1 right-5 w-6 h-6 z-10 pointer-events-none opacity-85">
                  <Image
                    src="/assets/nsc/page05/decor/binder_clip.png"
                    alt=""
                    width={24}
                    height={24}
                    className="w-full h-auto object-contain"
                  />
                </div>

                {/* Subtle paperclip at top-left */}
                <div className="absolute -top-1 left-4 w-4 h-6 z-10 pointer-events-none opacity-75">
                  <Image
                    src="/assets/nsc/page05/decor/paperclip.png"
                    alt=""
                    width={16}
                    height={24}
                    className="w-full h-auto object-contain"
                  />
                </div>

                {/* Live HTML Message Text Layer */}
                <div className="relative w-full h-full px-7 py-6 flex flex-col items-center justify-center text-center">
                  <div
                    dir={currentMessage.language_direction}
                    className={`transition-opacity duration-300 w-full ${
                      isTextVisible ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <p
                      className={`text-stone-900 font-medium leading-relaxed ${
                        currentMessage.language_direction === "rtl"
                          ? "font-sans text-sm md:text-[15px]"
                          : "font-sans text-xs md:text-sm"
                      }`}
                    >
                      {currentMessage.text}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Controls Below the Note */}
              <div
                className={`mt-2.5 flex flex-col items-center gap-1.5 transition-opacity duration-300 ${
                  isTextVisible ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
              >
                {/* Handcrafted "Another Note ♡" Button */}
                <button
                  type="button"
                  onClick={handleAnotherNote}
                  aria-label="Request another note of hope"
                  className="cursor-pointer transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 drop-shadow-md rounded-lg"
                  style={{
                    WebkitTapHighlightColor: "transparent",
                    touchAction: "manipulation",
                  }}
                >
                  <Image
                    src="/assets/nsc/page05/decor/another_note_button_art.png"
                    alt="Another Note ♡"
                    width={180}
                    height={46}
                    className="w-auto h-9 md:h-10 object-contain select-none"
                  />
                </button>

                {/* Return / Close button */}
                <button
                  type="button"
                  onClick={handleCloseNote}
                  aria-label="Close note and return to idle box"
                  className="text-[11px] font-mono text-pink-200/80 hover:text-white underline underline-offset-2 transition-colors cursor-pointer"
                >
                  <span>Close note</span>
                </button>
              </div>
            </div>
          )}

          {/* 7. Bottom Navigation Button: Return to The Break Time */}
          <div className="absolute z-30 bottom-5 left-6">
            <button
              type="button"
              onClick={handleBackToBreakTime}
              aria-label="Return to The Break Time"
              className="group flex items-center gap-2 px-4 py-2 bg-[#F4EBD9] hover:bg-[#EBDDC5] text-stone-900 rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.45)] border border-[#D5C2A5] font-mono text-xs uppercase tracking-wider font-bold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400"
            >
              <span className="transition-transform duration-200 group-hover:-translate-x-1">←</span>
              <span>The Break Time</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE LAYOUT (< md / 768px): Dedicated Vertical Layout   */}
      {/* ========================================================= */}
      <div className="relative md:hidden w-full flex flex-col gap-4 overflow-hidden pt-[76px] pb-12 px-4 bg-[#0A1A10] select-none touch-manipulation">
        {/* Top torn kraft paper border */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-10 overflow-hidden z-10">
          <Image
            src="/assets/nsc/backgrounds/mobile-top-paper.webp"
            alt=""
            width={1280}
            height={62}
            className="w-[280%] max-w-none h-auto -ml-[50%] object-left-top"
          />
        </div>

        {/* Ambient forest-green glow */}
        <div className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#0F2918] via-[#091D11] to-[#051109]" />

        {/* Content Container */}
        <div className="relative z-10 flex flex-col items-center gap-3.5 pt-1">
          {/* Mobile Scrapbook Title Header */}
          <div className="relative bg-[#FFFDF5] text-stone-900 px-6 py-2.5 rounded-xl border border-[#F3D5DF] shadow-[0_6px_16px_rgba(0,0,0,0.4)] text-center">
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-pink-500 shadow border border-pink-300" />
            <h2 className="font-serif font-black text-xl text-stone-900 tracking-wide">
              Pink Hope 🌸
            </h2>
            <p className="text-[11px] font-mono text-pink-800">
              A Corner of Hope &amp; Support ♡
            </p>
          </div>

          {/* Interactive Mobile Scene Card (Unobstructed Artwork Window) */}
          <div className="relative w-full max-w-[420px] aspect-[1080/1180] rounded-2xl overflow-hidden border-2 border-[#D5C2A5]/60 shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
            {/* Dedicated Mobile Background */}
            <Image
              src="/assets/nsc/page05/backgrounds/pink-hope-mobile-background.webp"
              alt="Pink Hope Mobile Scene"
              fill
              priority
              className="object-cover object-bottom"
              sizes="(max-width: 768px) 100vw, 420px"
            />

            {/* Soft top & corner vignettes blend cropped wall mural edge cleanly into chalkboard */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[34%] bg-gradient-to-b from-[#0D2B1A]/90 via-[#0D2B1A]/45 to-transparent z-[2]" />
            <div
              className="pointer-events-none absolute inset-0 z-[2]"
              style={{
                background:
                  "radial-gradient(ellipse 52% 38% at 96% 8%, #0E2F1C 0%, #0E2F1C 58%, transparent 100%)",
              }}
            />

            {/* Mobile Tabletop Contact Shadows */}
            <div
              className="pointer-events-none absolute select-none"
              style={{
                left: "6.5%",
                top: "88.2%",
                width: "32%",
                height: "12px",
                background: "radial-gradient(ellipse at center, rgba(12, 6, 2, 0.78) 0%, rgba(22, 12, 6, 0.40) 50%, transparent 75%)",
                filter: "blur(3px)",
                zIndex: 3,
              }}
            />

            <div
              className="pointer-events-none absolute select-none"
              style={{
                left: "45%",
                top: "88.2%",
                width: "48%",
                height: "14px",
                background: "radial-gradient(ellipse at center, rgba(12, 6, 2, 0.82) 0%, rgba(22, 12, 6, 0.42) 50%, transparent 75%)",
                filter: "blur(3.5px)",
                zIndex: 4,
              }}
            />

            {/* Original NSC Girl on Mobile Table */}
            <div
              className="pointer-events-none absolute z-[4] select-none"
              style={{
                left: "5%",
                top: "42.5%",
                width: "35%",
                filter: "drop-shadow(2px 5px 6px rgba(18, 10, 5, 0.40))",
              }}
            >
              <div className="relative w-full aspect-[936/1416]">
                <Image
                  src="/assets/nsc/page05/character/nsc-girl-original.png"
                  alt="NSC Girl seated beside the box"
                  fill
                  priority
                  sizes="160px"
                  className="object-contain"
                />
              </div>
            </div>

            {/* Original Pink Hope Box on Mobile Table */}
            <div
              className="absolute z-[5] select-none"
              style={{
                left: "44%",
                top: "27.5%",
                width: "50%",
                filter: "drop-shadow(2px 6px 8px rgba(18, 10, 5, 0.45))",
              }}
            >
              <div className="relative w-full aspect-[935/1296]">
                <Image
                  src="/assets/nsc/page05/box/pink-hope-box.png"
                  alt="Pink Hope Box"
                  fill
                  priority
                  sizes="230px"
                  className="object-contain"
                />

                {/* Mobile Tap Hotspot */}
                <button
                  type="button"
                  onClick={handleBoxActivate}
                  aria-label="Pink Hope Box — Tap to receive a note of hope"
                  className={`absolute inset-0 z-10 w-full h-full rounded-2xl bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 ${
                    interactionState === "idle"
                      ? "cursor-pointer active:scale-[0.98]"
                      : "cursor-default"
                  }`}
                  style={{
                    WebkitTapHighlightColor: "transparent",
                    touchAction: "manipulation",
                  }}
                >
                  <span className="sr-only">Tap the box to receive a note of hope</span>
                </button>
              </div>
            </div>

            {/* Subtle top ribbon cue over clean dark chalkboard */}
            {interactionState === "idle" && (
              <div className="pointer-events-none absolute top-3 inset-x-0 z-[10] flex justify-center px-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFDF5]/95 px-3.5 py-1 text-[11px] font-mono font-bold text-pink-900 shadow border border-[#F3D5DF]">
                  <span>💌 Tap the box or press below for a note</span>
                </span>
              </div>
            )}
          </div>

          {/* Dedicated Note Reader Stage / Primary Pull CTA Below Scene (Never obscures NSC Girl!) */}
          {interactionState === "idle" ? (
            <button
              type="button"
              onClick={handleBoxActivate}
              className="w-full max-w-[420px] min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#FDF1F5] to-[#FFFDF7] hover:from-white hover:to-white text-[#6D1B3B] font-mono text-xs sm:text-sm font-bold border-2 border-[#F1C7D7] shadow-[0_6px_18px_rgba(0,0,0,0.4)] flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
            >
              <span aria-hidden="true">✨</span>
              <span>Pull a Note of Hope ♡</span>
            </button>
          ) : (
            currentMessage && (
              <div
                role="dialog"
                aria-modal="false"
                aria-label="Your note of hope"
                className={`relative z-20 w-full max-w-[420px] select-none transition-all ${
                  prefersReducedMotion ? "duration-0" : "duration-300 ease-out"
                }`}
                style={{
                  opacity: interactionState === "pulling" ? 0.78 : 1,
                  transform: interactionState === "pulling" ? "translateY(6px) scale(0.98)" : "none",
                }}
              >
                <div
                  className="relative w-full min-h-[168px] px-7 py-7 flex flex-col items-center justify-center text-center drop-shadow-[0_12px_26px_rgba(0,0,0,0.65)]"
                  style={{
                    backgroundImage: "url('/assets/nsc/page05/message_paper/hope-message-paper-blank.png')",
                    backgroundSize: "100% 100%",
                    backgroundRepeat: "no-repeat",
                  }}
                >
                  {/* Decorative binder clip */}
                  <div className="absolute -top-1.5 right-5 w-5 h-5 z-10 pointer-events-none opacity-85">
                    <Image
                      src="/assets/nsc/page05/decor/binder_clip.png"
                      alt=""
                      width={20}
                      height={20}
                      className="w-full h-auto object-contain"
                    />
                  </div>

                  <div
                    dir={currentMessage.language_direction}
                    className={`transition-opacity duration-300 w-full ${
                      isTextVisible ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    <p
                      className={`text-stone-900 font-semibold leading-relaxed ${
                        currentMessage.language_direction === "rtl"
                          ? "font-sans text-[15px]"
                          : "font-sans text-[14px]"
                      }`}
                    >
                      {currentMessage.text}
                    </p>
                  </div>
                </div>

                {/* Accessible Mobile Action Controls Below Note (>= 44px height) */}
                <div
                  className={`mt-3 flex items-center justify-center gap-3 transition-opacity duration-300 ${
                    isTextVisible ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                >
                  <button
                    type="button"
                    onClick={handleAnotherNote}
                    aria-label="Request another note of hope"
                    className="min-h-[44px] flex-1 max-w-[200px] px-4 py-2 rounded-xl bg-[#FDF1F5] hover:bg-white text-[#7A1D42] font-mono text-xs font-bold border-2 border-[#F1C7D7] shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                    style={{
                      WebkitTapHighlightColor: "transparent",
                      touchAction: "manipulation",
                    }}
                  >
                    <span>Another Note ♡</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseNote}
                    aria-label="Close note and return to box"
                    className="min-h-[44px] px-5 py-2 bg-[#163D25] hover:bg-[#1E4F31] text-xs font-mono font-bold text-[#FCEFD5] rounded-xl border border-[#F3DFBC]/35 active:scale-95 transition-all cursor-pointer"
                  >
                    <span>Close</span>
                  </button>
                </div>
              </div>
            )
          )}

          {/* Dedicated Concept Card Below the Scene */}
          <div className="relative w-full max-w-[420px] bg-[#FFFDF5] text-stone-900 p-4 rounded-xl border-2 border-[#F3D5DF] shadow-[0_8px_20px_rgba(0,0,0,0.5)] select-none">
            <div className="absolute -top-2 left-6 w-3.5 h-3.5 rounded-full bg-pink-500 shadow border border-pink-300" />
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full border-2 border-pink-400 bg-pink-50 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-pink-600 font-bold text-sm">🌸</span>
              </div>
              <div className="space-y-1">
                <span className="inline-block px-2 py-0.5 bg-pink-700 text-pink-100 rounded text-[10px] font-mono font-bold tracking-wider uppercase">
                  A Corner of Hope
                </span>
                <h3 className="font-bold text-xs text-stone-900 uppercase tracking-wide">
                  Take a moment for yourself
                </h3>
                <p className="text-[11px] text-stone-600 font-mono leading-relaxed">
                  Whenever you need a reminder, tap the box for a handwritten note of comfort and encouragement. ♡
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Button (>= 44px touch target) */}
        <div className="relative z-10 w-full flex justify-center pt-1">
          <button
            type="button"
            onClick={handleBackToBreakTime}
            aria-label="Return to The Break Time"
            className="min-h-[44px] flex items-center gap-2 px-5 py-2.5 bg-[#F4EBD9] hover:bg-[#EBDDC5] text-stone-900 rounded-lg shadow-md border border-[#D5C2A5] font-mono text-xs uppercase tracking-wider font-bold active:scale-95 transition-transform"
            style={{
              WebkitTapHighlightColor: "transparent",
              touchAction: "manipulation",
            }}
          >
            <span>←</span>
            <span>The Break Time</span>
          </button>
        </div>

        {/* Bottom corrugated cardboard border */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-15">
          <Image
            src="/assets/nsc/backgrounds/mobile-bottom-paper.webp"
            alt=""
            width={1280}
            height={79}
            className="w-full h-auto object-cover object-bottom"
          />
        </div>
      </div>
    </section>
  );
}
