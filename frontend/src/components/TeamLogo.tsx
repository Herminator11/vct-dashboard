"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { initials } from "../utils/teamLogo";

const SIZES = {
  sm: "size-8 p-1 text-xs",
  md: "size-12 p-1.5 text-sm",
  lg: "size-20 p-3 text-xl",
};

/** Dunkle Fläche in beiden Themes, damit auch weiße Logos sichtbar sind. Ohne Logo erscheinen die Initialen. Der Name steht immer daneben. */
export function TeamLogo({ src, name, size = "sm", className }: { src?: string | null; name: string; size?: keyof typeof SIZES; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = name === "TBD" ? "/valorant.png" : src && src !== failedSrc ? src : null;
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-md bg-logo font-semibold text-logo-foreground", SIZES[size], className)}>
      {url ? (
        <img src={url} alt="" className="max-h-full max-w-full object-contain" onError={() => setFailedSrc(url)} />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
