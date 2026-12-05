"use client";

import React, { useCallback, useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Lock, Sparkles, ArrowRight } from "lucide-react";
import {
  NAV_ITEMS,
  NavItem,
  TopNavigation,
  useNscSectionNavigation,
} from "./TopNavigation";
import { smoothScrollTo } from "./utils/smoothScroll";
import { isSofaMessy, triggerSofaNavWarning, useIsSofaMessy } from "./utils/sofaState";
import { usePrefersReducedMotion } from "./utils/usePrefersReducedMotion";

export function TopHeader() {
  const pathname = usePathname();
  const isOnJoinRoute = pathname === "/join" || pathname === "/be-a-member";
  const prefersReducedMotion = usePrefersReducedMotion();
  const sofaMessy = useIsSofaMessy();

  const { activeSection, clickedId, blockedNavId, navigateToItem } =
    useNscSectionNavigation(true);

  const [isJoinBlocked, setIsJoinBlocked] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [drawerSofaWarning, setDrawerSofaWarning] = useState(false);
  const joinBlockedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const drawerWarningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const unlockBodyScroll = useCallback(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, []);

  const closeMobileMenu = useCallback(() => {
    unlockBodyScroll();
    setIsMobileMenuOpen(false);
    setDrawerSofaWarning(false);
  }, [unlockBodyScroll]);

  // Lock background scrolling while the mobile menu is open
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      unlockBodyScroll();
    }
    return () => unlockBodyScroll();
  }, [isMobileMenuOpen, unlockBodyScroll]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileMenu();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen, closeMobileMenu]);

  // Ensure drawer closes automatically when viewport crosses to desktop md+
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) closeMobileMenu();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeMobileMenu]);

  useEffect(() => {
    return () => {
      if (joinBlockedTimerRef.current) clearTimeout(joinBlockedTimerRef.current);
      if (drawerWarningTimerRef.current) clearTimeout(drawerWarningTimerRef.current);
    };
  }, []);

  const showBlockedFlash = useCallback(() => {
    setIsJoinBlocked(true);
    if (joinBlockedTimerRef.current) clearTimeout(joinBlockedTimerRef.current);
    joinBlockedTimerRef.current = setTimeout(() => setIsJoinBlocked(false), 750);
  }, []);

  const showDrawerSofaAlert = useCallback(() => {
    setDrawerSofaWarning(true);
    if (drawerWarningTimerRef.current) clearTimeout(drawerWarningTimerRef.current);
    drawerWarningTimerRef.current = setTimeout(() => setDrawerSofaWarning(false), 2600);
  }, []);

  const handleJoinClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (isSofaMessy()) {
        e.preventDefault();
        e.stopPropagation();
        showBlockedFlash();
        if (isMobileMenuOpen) showDrawerSofaAlert();
        triggerSofaNavWarning();
        return;
      }

      closeMobileMenu();

      if (pathname === "/join" || pathname === "/be-a-member") {
        e.preventDefault();
        requestAnimationFrame(() => smoothScrollTo("membership-form"));
      }
    },
    [pathname, isMobileMenuOpen, showBlockedFlash, showDrawerSofaAlert, closeMobileMenu]
  );

  const handleLogoClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (isSofaMessy()) {
        e.preventDefault();
        e.stopPropagation();
        if (isMobileMenuOpen) showDrawerSofaAlert();
        triggerSofaNavWarning();
        return;
      }

      closeMobileMenu();

      if (pathname === "/") {
        e.preventDefault();
        window.history.pushState(null, "", "#start-here");
        requestAnimationFrame(() => smoothScrollTo(0));
      }
    },
    [pathname, isMobileMenuOpen, showDrawerSofaAlert, closeMobileMenu]
  );

  const handleMobileItemClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, item: NavItem) => {
      const allowed = navigateToItem(e, item, closeMobileMenu);
      if (!allowed) {
        showDrawerSofaAlert();
      }
    },
    [navigateToItem, closeMobileMenu, showDrawerSofaAlert]
  );

  const activeNavItem = NAV_ITEMS.find(
    (item) =>
      activeSection === item.id ||
      (item.id === "start-here" && activeSection === "hero") ||
      (item.id === "achievements" && activeSection === "our-achievements")
  );

  const currentSectionLabel = isOnJoinRoute
    ? "Be a Member"
    : activeNavItem?.label ?? "Start Here";

  return (
    <header
      role="banner"
      aria-label="Natural Sciences Club Top Navigation"
      className="fixed top-0 left-0 right-0 z-50 w-full bg-transparent pointer-events-none select-none transition-all duration-300"
    >
      {/* ================================================================= */}
      {/* DESKTOP & TABLET (>= md / 768px): Original Floating Sticker Nav   */}
      {/* Preserved visually intact; md: sizing fits 768px cleanly w/ 0 scroll */}
      {/* ================================================================= */}
      <div className="hidden md:flex w-full max-w-[1440px] mx-auto px-4 lg:px-7 pt-3 items-center justify-between flex-nowrap pointer-events-none gap-2">
        {/* 1. LEFT: NSC Club Logo */}
        <div className="pointer-events-auto flex-shrink-0 flex items-center">
          <Link
            href="/"
            onClick={handleLogoClick}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-2xl transition-transform duration-300 hover:scale-105 active:scale-95"
            aria-label="Natural Sciences Club Homepage"
          >
            <div className="relative md:h-11 lg:h-16 xl:h-[72px] w-auto aspect-[56/68] flex items-center justify-center bg-white/95 rounded-2xl p-1.5 shadow-[0_3px_10px_rgba(0,0,0,0.35)] ring-1 ring-white/60">
              <Image
                src="/assets/nsc/nsc-logo.png"
                alt="Natural Sciences Club Official Logo"
                width={56}
                height={68}
                priority
                className="h-full w-auto object-contain drop-shadow-[0_1px_4px_rgba(0,0,0,0.2)]"
              />
            </div>
          </Link>
        </div>

        {/* 2. CENTER: Six Section Navigation Stickers */}
        <div className="pointer-events-auto flex-1 flex items-center justify-center min-w-0">
          <TopNavigation
            activeSection={activeSection}
            clickedId={clickedId}
            blockedNavId={blockedNavId}
            onItemClick={navigateToItem}
          />
        </div>

        {/* 3. RIGHT: Prominent Enlarged Join Us Badge */}
        <div className="pointer-events-auto flex-shrink-0 flex items-center">
          <Link
            href="/join"
            onClick={handleJoinClick}
            aria-current={isOnJoinRoute ? "page" : undefined}
            className={`group block relative md:h-12 lg:h-[76px] xl:h-[84px] w-auto aspect-[1774/887] transition-all duration-300 ease-out hover:scale-108 hover:-translate-y-1 hover:rotate-1 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded-lg ${
              isJoinBlocked
                ? "scale-95 drop-shadow-[0_0_22px_rgba(239,68,68,0.95)] ring-2 ring-red-500/90 animate-pulse"
                : isOnJoinRoute
                ? "scale-105 drop-shadow-[0_0_18px_rgba(255,215,100,0.95)] drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
                : ""
            }`}
            aria-label="Join Natural Sciences Club"
          >
            <Image
              src="/assets/nsc/join-us.png"
              alt="Natural Sciences Club Join Us Badge"
              width={240}
              height={120}
              priority
              className="h-full w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.55)] group-hover:drop-shadow-[0_8px_24px_rgba(0,0,0,0.8)] transition-all duration-300"
            />
          </Link>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE (< md / 768px): Compact Safe-Area Header + Scrapbook Drawer */}
      {/* ================================================================= */}
      <div
        className="md:hidden w-full px-3 pointer-events-none"
        style={{
          paddingTop: "max(0.5rem, env(safe-area-inset-top))",
        }}
      >
        <div className="pointer-events-auto w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-2xl bg-[#071D10]/90 backdrop-blur-md border border-[#D4B886]/35 shadow-[0_8px_24px_rgba(0,0,0,0.48)]">
          {/* Mobile Brand Logo + Current Section Badge */}
          <Link
            href="/"
            onClick={handleLogoClick}
            className="min-w-[44px] min-h-[44px] flex items-center gap-2 pr-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-95 transition-transform"
            aria-label="Natural Sciences Club Homepage"
          >
            <span className="h-9 w-9 shrink-0 flex items-center justify-center bg-white/95 rounded-xl p-1 shadow-sm ring-1 ring-white/60">
              <Image
                src="/assets/nsc/nsc-logo.png"
                alt="NSC Logo"
                width={44}
                height={54}
                priority
                className="h-full w-auto object-contain"
              />
            </span>
            <span className="hidden min-[350px]:flex flex-col text-left leading-tight min-w-0">
              <span className="font-serif font-bold text-sm text-[#FFF9EC] tracking-tight truncate">
                NS Club
              </span>
              <span className="text-[10px] font-mono text-amber-300/95 truncate max-w-[96px]">
                {currentSectionLabel}
              </span>
            </span>
          </Link>

          {/* Right Controls: Dedicated Join Us CTA + Menu Button */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/join"
              onClick={handleJoinClick}
              aria-current={isOnJoinRoute ? "page" : undefined}
              aria-label="Join Natural Sciences Club"
              className={`min-h-[44px] min-w-[44px] px-1.5 flex items-center justify-center rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-95 ${
                isJoinBlocked
                  ? "ring-2 ring-red-500/90 bg-red-950/50 animate-pulse"
                  : isOnJoinRoute
                  ? "drop-shadow-[0_0_12px_rgba(255,215,100,0.85)]"
                  : ""
              }`}
            >
              <Image
                src="/assets/nsc/join-us.png"
                alt="Join Us"
                width={140}
                height={70}
                priority
                className="h-9 w-auto object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.5)]"
              />
            </Link>

            <button
              type="button"
              onClick={() => (isMobileMenuOpen ? closeMobileMenu() : setIsMobileMenuOpen(true))}
              aria-expanded={isMobileMenuOpen}
              aria-controls="nsc-mobile-drawer"
              aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className={`min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider border shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-95 transition-all ${
                isMobileMenuOpen
                  ? "bg-[#85192D] text-amber-50 border-amber-300/50"
                  : "bg-[#F7EEDD] text-[#173F23] border-[#D5C2A5] hover:bg-white"
              }`}
              style={{ WebkitTapHighlightColor: "transparent", touchAction: "manipulation" }}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 shrink-0" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden min-[390px]:inline">
                {isMobileMenuOpen ? "Close" : "Menu"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* MOBILE NAVIGATION DRAWER OVERLAY (< md / 768px)                   */}
      {/* ================================================================= */}
      <div
        className={`md:hidden fixed inset-0 z-40 transition-opacity ${
          prefersReducedMotion ? "duration-0" : "duration-250 ease-out"
        } ${
          isMobileMenuOpen
            ? "visible opacity-100 pointer-events-auto"
            : "invisible opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isMobileMenuOpen}
      >
        {/* Dark Emerald Backdrop */}
        <div
          onClick={closeMobileMenu}
          className="absolute inset-0 bg-[#030D07]/75 backdrop-blur-sm touch-none"
        />

        {/* Drawer Panel */}
        <nav
          id="nsc-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Section Navigation"
          tabIndex={-1}
          className={`relative z-10 mx-3 rounded-2xl bg-gradient-to-b from-[#0A2917] via-[#082012] to-[#05140B] border border-[#D4B886]/45 shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-y-auto overscroll-contain transition-all ${
            prefersReducedMotion ? "duration-0" : "duration-300 ease-out"
          } ${
            isMobileMenuOpen
              ? "translate-y-0 opacity-100"
              : "-translate-y-4 opacity-0"
          }`}
          style={{
            marginTop: "calc(max(0.5rem, env(safe-area-inset-top)) + 4.1rem)",
            maxHeight: "calc(100dvh - max(0.5rem, env(safe-area-inset-top)) - 4.75rem - env(safe-area-inset-bottom))",
            paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
          }}
        >
          {/* Drawer Header Bar */}
          <div className="px-4 pt-3.5 pb-3 border-b border-emerald-800/60 flex items-center justify-between gap-2">
            <div>
              <p className="font-serif font-bold text-base text-[#FFF8EA] leading-tight">
                Explore NSC
              </p>
              <p className="text-[11px] font-mono text-emerald-200/80">
                Natural Sciences Club • Blida 1
              </p>
            </div>
            <button
              type="button"
              onClick={closeMobileMenu}
              aria-label="Close navigation menu"
              className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-black/35 hover:bg-black/55 border border-amber-200/25 flex items-center justify-center text-amber-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Sofa Lock Alert inside Drawer (when pillows are out of place) */}
          {(sofaMessy || drawerSofaWarning) && (
            <div className="mx-4 mt-3 p-3 rounded-xl bg-[#FDF2E3] text-[#7A1F1D] border-2 border-[#D94F3D] shadow-md flex flex-col gap-2">
              <div className="flex items-start gap-2 text-xs font-mono font-bold leading-snug">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#C23626]" aria-hidden="true" />
                <span>
                  Put the cushions back on The Sofa before exploring other rooms!
                </span>
              </div>
              <Link
                href="/#sofa"
                onClick={(e) => {
                  const sofaItem = NAV_ITEMS.find((n) => n.id === "sofa");
                  if (sofaItem) handleMobileItemClick(e, sofaItem);
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-[#85192D] text-amber-50 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>Go to The Sofa</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}

          {/* 6 Section Cards Grid */}
          <div className="p-4 grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                !isOnJoinRoute &&
                (activeSection === item.id ||
                  (item.id === "start-here" && activeSection === "hero") ||
                  (item.id === "achievements" && activeSection === "our-achievements"));
              const isBlocked = blockedNavId === item.id || (sofaMessy && item.id !== "sofa");

              return (
                <Link
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => handleMobileItemClick(e, item)}
                  aria-label={item.ariaLabel}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center gap-2.5 min-h-[64px] px-3 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    isBlocked
                      ? "bg-[#1A1313]/85 border-red-400/50 opacity-75"
                      : isActive
                      ? "bg-[#174A2B] border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.2)]"
                      : "bg-[#0F351E]/90 hover:bg-[#154528] border-[#D4B886]/25"
                  }`}
                >
                  <div className="w-11 h-11 shrink-0 flex items-center justify-center">
                    <Image
                      src={item.iconSrc}
                      alt=""
                      width={item.width}
                      height={item.height}
                      className="max-h-full w-auto object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                    />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1 text-left">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300/90">
                      0{item.order}
                    </span>
                    <span className="font-serif font-bold text-sm text-[#FFF8EA] leading-tight">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-emerald-100/80 leading-snug">
                      {item.shortDesc}
                    </span>
                  </div>

                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.95)] shrink-0"
                    />
                  )}
                  {isBlocked && (
                    <Lock
                      aria-hidden="true"
                      className="w-3.5 h-3.5 text-red-300 shrink-0"
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Dedicated Join Us CTA Footer inside Drawer */}
          <div className="px-4 pt-1">
            <Link
              href="/join"
              onClick={handleJoinClick}
              className={`min-h-[52px] w-full px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 active:scale-[0.98] ${
                isOnJoinRoute
                  ? "bg-[#9E1F37] border-amber-300 text-white shadow-[0_6px_20px_rgba(251,191,36,0.28)]"
                  : "bg-gradient-to-r from-[#781427] via-[#8E1B31] to-[#6B1020] hover:brightness-110 border-[#E5B869]/55 text-amber-50 shadow-[0_8px_22px_rgba(0,0,0,0.45)]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <div className="text-left min-w-0">
                  <span className="block font-serif font-black text-base leading-tight">
                    Join Us — Be a Member
                  </span>
                  <span className="block text-[11px] font-mono text-amber-100/90 leading-snug">
                    Fill the form &amp; get your NSC card
                  </span>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
