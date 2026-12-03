import { cn } from "@/lib/utils";

const SIZES = { sm: "size-8 p-1", md: "size-12 p-1.5", lg: "size-20 p-3" };

/** Dunkle Fläche in beiden Themes, damit auch weiße Logos sichtbar sind. Der Name steht immer daneben. */
export function TeamLogo({ src, size = "sm", className }: { src?: string; size?: keyof typeof SIZES; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-md bg-logo", SIZES[size], className)}>
      <img
        src={src || "/valorant.png"}
        alt=""
        className="max-h-full max-w-full object-contain"
        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/valorant.png"; }}
      />
    </span>
  );
}
