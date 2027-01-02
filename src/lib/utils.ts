export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function scrollToId(id: string): void {
  const target = document.getElementById(id);
  if (!target) {
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  if (target.hasAttribute("tabindex")) {
    target.focus({ preventScroll: true });
  }
}

export function shouldRestoreFocus(container: HTMLElement | null): boolean {
  const active = document.activeElement;
  if (!active || active === document.body) {
    return true;
  }
  return Boolean(container?.contains(active));
}

/** Hash links work from inner routes such as /aviso-de-privacidad. */
export function withSiteHash(href: string): string {
  return href.startsWith("#") ? `/${href}` : href;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${phoneDigits}?text=${encoded}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
