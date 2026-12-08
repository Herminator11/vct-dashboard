import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mb-4 inline-flex items-center gap-2 rounded-md text-sm text-muted-foreground hover:text-link">
      <ArrowLeftIcon className="size-4" />
      {children}
    </Link>
  );
}
