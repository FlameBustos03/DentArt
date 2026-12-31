"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BrandLockup } from "@/components/BrandLockup";
import { SedeSelect } from "@/components/SedeSelect";
import { NavDisclosure } from "@/components/NavDisclosure";
import { UtilityBar } from "@/components/UtilityBar";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { bookingHref, clinicInfo, navLinks, serviciosNavItems } from "@/data/mockData";
import { cn, shouldRestoreFocus } from "@/lib/utils";

export interface NavbarProps {
  className?: string;
}

export function Navbar({ className }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const homeHref = pathname === "/" ? "#main-content" : "/#main-content";
  const agendarHref = bookingHref(pathname);

  useEffect(() => {
    if (!open) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const drawer = document.getElementById(drawerId);
      if (!drawer) {
        return;
      }

      const focusable = drawer.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const menuButton = menuButtonRef.current;
    const layer = layerRef.current;

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (shouldRestoreFocus(layer)) {
        menuButton?.focus({ preventScroll: true });
      }
    };
  }, [open, drawerId]);

  return (
    <header className={cn("fixed inset-x-0 top-0 z-40", className)}>
      <UtilityBar />

      <div className="glass-nav">
        <div className="header-x flex h-16 items-center justify-between gap-4 min-[1200px]:gap-6 xl:gap-8">
          <a href={homeHref} className="group min-w-0 shrink">
            <BrandLockup size="nav" />
          </a>

          <nav aria-label="Principal" className="hidden items-center gap-4 lg:flex min-[1200px]:gap-5 xl:gap-7">
            {navLinks.map((link) =>
              link.id === "servicios" ? (
                <NavDisclosure
                  key={link.id}
                  label={link.label}
                  href={link.href}
                  items={serviciosNavItems}
                />
              ) : (
                <Link
                  key={link.id}
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className={cn(
                    "type-nav underline-offset-4 hover:text-lime-800 motion-safe:hover:underline",
                    pathname === link.href && "text-lime-800",
                  )}
                >
                  {link.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex min-w-[12rem] shrink-0 items-center gap-2 min-[1200px]:gap-3 xl:gap-4">
            <SedeSelect id="sede-header" className="hidden min-w-[14.25rem] lg:flex" />
            <a
              href={`tel:${clinicInfo.phoneTel}`}
              className="hidden min-h-11 min-w-[7.25rem] items-center whitespace-nowrap text-sm font-semibold min-[1200px]:inline-flex"
            >
              {clinicInfo.phoneDisplay}
            </a>
            <ButtonLink href={agendarHref} variant="primary" size="sm" className="min-w-[8.5rem] whitespace-nowrap">
              Agendar cita
            </ButtonLink>
            <Button
              ref={menuButtonRef}
              variant="ghost"
              size="sm"
              className="!h-11 !w-11 shrink-0 !px-0 lg:hidden"
              aria-expanded={open}
              aria-controls={drawerId}
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <div ref={layerRef} className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Cerrar menú"
              className="absolute inset-0 bg-ink-900/50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              id={drawerId}
              role="dialog"
              aria-modal="true"
              aria-label="Navegación"
              className="absolute right-0 top-0 flex h-full w-[min(22rem,92vw)] flex-col bg-mist px-6 py-5 shadow-lift"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28 }}
            >
              <div className="mb-8 flex items-center justify-between">
                <p className="text-2xl font-semibold text-ink-900">Menú</p>
                <Button
                  ref={closeButtonRef}
                  variant="ghost"
                  size="sm"
                  className="!px-2.5"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                  <span className="sr-only">Cerrar menú</span>
                </Button>
              </div>
              <SedeSelect id="sede-menu" className="mb-4" />
              <nav aria-label="Navegación móvil" className="flex flex-col gap-4">
                {navLinks.map((link) =>
                  link.id === "servicios" ? (
                    <NavDisclosure
                      key={link.id}
                      label={link.label}
                      href={link.href}
                      items={serviciosNavItems}
                      variant="mobile"
                      onNavigate={() => setOpen(false)}
                    />
                  ) : (
                    <Link
                      key={link.id}
                      href={link.href}
                      className="border-b border-black/10 pb-3 font-serif text-2xl text-ink-900"
                      onClick={() => setOpen(false)}
                    >
                      {link.label}
                    </Link>
                  ),
                )}
              </nav>
              <ButtonLink href={agendarHref} variant="primary" className="mt-6" onClick={() => setOpen(false)}>
                Agendar
              </ButtonLink>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
