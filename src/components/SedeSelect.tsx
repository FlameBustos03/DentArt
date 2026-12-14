"use client";

import { useClinicLocation } from "@/components/LocationProvider";
import { cn } from "@/lib/utils";
import type { LocationId } from "@/types";

export function SedeSelect({ id, className }: { id: string; className?: string }) {
  const { locationId, locations, setLocationId } = useClinicLocation();

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <label htmlFor={id} className="shrink-0 text-sm text-black/60">
        Sede
      </label>
      <select
        id={id}
        value={locationId}
        onChange={(event) => setLocationId(event.target.value as LocationId)}
        className="min-h-11 min-w-0 rounded-full border border-black/20 bg-white px-3 py-2 text-sm font-semibold text-ink-900"
      >
        {locations.map((location) => (
          <option key={location.id} value={location.id}>
            {location.city}
            {location.id === "poza-rica" ? " (principal)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
