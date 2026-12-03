"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SearchBar } from "./SearchBar";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

const NAV = [
  { label: "Start", path: "/" },
  { label: "Teams", path: "/teams" },
  { label: "Events", path: "/events" },
  { label: "Favoriten", path: "/favorites" },
];

export function Header({ userName, onLogin }: { userName: string | null; onLogin: () => void }) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();

  const logout = () => {
    localStorage.removeItem("userName");
    localStorage.removeItem("authToken");
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4">
        <Link href="/" className="flex h-14 items-center text-base font-semibold">
          VCT<span className="text-link">DASH</span>
        </Link>
        <nav aria-label="Hauptnavigation" className="order-last flex w-full gap-1 pb-2 md:order-none md:w-auto md:pb-0">
          {NAV.map(({ label, path }) => {
            const active = path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`) || (path === "/teams" && pathname.startsWith("/players/"));
            return (
              <Link
                key={path}
                href={path}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm ${active ? "bg-muted font-semibold text-link" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex h-14 min-w-0 items-center gap-2">
          <SearchBar />
          <Button variant="ghost" size="icon" aria-label="Farbschema wechseln" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="dark:hidden" />
          </Button>
          {userName ? (
            <>
              <span className="hidden max-w-32 truncate text-sm lg:inline">{userName}</span>
              <Button variant="secondary" onClick={logout}>Abmelden</Button>
            </>
          ) : (
            <Button onClick={onLogin}>Anmelden</Button>
          )}
        </div>
      </div>
    </header>
  );
}
