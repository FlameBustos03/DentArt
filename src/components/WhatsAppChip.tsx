"use client";

import { useLayoutEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { clinicInfo } from "@/data/mockData";

const CHIP_PX = 56;
const INSET_PX = 16;
const NARROW_QUERY = "(max-width: 390px)";

function intersects(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** Hide the left chip only while it would cover the hero WhatsApp button on a narrow screen. */
function useHeroChipClearance() {
  const [hidden, setHidden] = useState(false);

  useLayoutEffect(() => {
    const narrow = window.matchMedia(NARROW_QUERY);

    const measure = () => {
      const targets = ["hero-emergency", "hero-location", "hero-butterfly"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el));
      if (targets.length === 0 || !narrow.matches) {
        setHidden(false);
        return;
      }
      const banner = document.querySelector<HTMLElement>('[aria-label="Aviso de cookies"]');
      const bannerHeight = banner?.offsetHeight ?? 0;
      const bottom = window.innerHeight - INSET_PX - bannerHeight;
      const chip = {
        left: INSET_PX,
        right: INSET_PX + CHIP_PX,
        top: bottom - CHIP_PX,
        bottom,
      };
      setHidden(targets.some((el) => intersects(el.getBoundingClientRect(), chip)));
    };

    measure();
    const observer = new IntersectionObserver(measure, { threshold: [0, 0.25, 0.5, 1] });
    const resizeObserver = new ResizeObserver(measure);
    for (const id of ["hero-emergency", "hero-location", "hero-butterfly"]) {
      const el = document.getElementById(id);
      if (!el) continue;
      observer.observe(el);
      resizeObserver.observe(el);
      const section = el.closest("section");
      if (section) resizeObserver.observe(section);
    }
    const banner = document.querySelector<HTMLElement>('[aria-label="Aviso de cookies"]');
    if (banner) resizeObserver.observe(banner);
    const styleObserver = new MutationObserver(measure);
    styleObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
    let frameId = 0;
    let frameCount = 0;
    const settle = () => {
      measure();
      frameCount += 1;
      if (frameCount < 24) frameId = requestAnimationFrame(settle);
    };
    settle();
    narrow.addEventListener("change", measure);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      resizeObserver.disconnect();
      styleObserver.disconnect();
      narrow.removeEventListener("change", measure);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return hidden;
}

/** Mobile-only sticky WhatsApp chip. Secondary to Agendar; does not replace `/#booking`. */
export function WhatsAppChip() {
  const hidden = useHeroChipClearance();

  if (hidden) {
    return null;
  }

  return (
    <a
      href={`https://wa.me/${clinicInfo.whatsappNumber}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`WhatsApp ${clinicInfo.phoneDisplay}`}
      className="fixed z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#1B7A45] text-white ring-2 ring-white md:hidden"
      style={{
        left: "max(1rem, env(safe-area-inset-left, 0px))",
        bottom: "1rem",
        transform:
          "translateY(calc(-1 * max(var(--cookie-banner-offset, 0px), env(safe-area-inset-bottom, 0px))))",
      }}
    >
      <MessageCircle className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}
