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
      const hero = document.getElementById("hero-emergency");
      if (!hero || !narrow.matches) {
        setHidden(false);
        return;
      }
      const banner = document.querySelector<HTMLElement>('[aria-label="Aviso de cookies"]');
      const bannerHeight = banner?.offsetHeight ?? 0;
      const heroRect = hero.getBoundingClientRect();
      const bottom = window.innerHeight - INSET_PX - bannerHeight;
      const chip = {
        left: INSET_PX,
        right: INSET_PX + CHIP_PX,
        top: bottom - CHIP_PX,
        bottom,
      };
      setHidden(intersects(heroRect, chip));
    };

    measure();
    const hero = document.getElementById("hero-emergency");
    const observer = hero ? new IntersectionObserver(measure, { threshold: [0, 0.25, 0.5, 1] }) : null;
    if (hero && observer) observer.observe(hero);
    narrow.addEventListener("change", measure);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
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
      className="fixed z-30 flex h-14 w-14 items-center justify-center rounded-full bg-lime-500 text-ink-900 shadow-lime md:hidden"
      style={{
        left: "max(1rem, env(safe-area-inset-left, 0px))",
        bottom: "calc(1rem + max(var(--cookie-banner-offset, 0px), env(safe-area-inset-bottom, 0px)))",
      }}
    >
      <MessageCircle className="h-6 w-6" aria-hidden="true" />
    </a>
  );
}
