"use client";
import { useState, useEffect, useCallback } from "react";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "../components/Header";
import { LoginDialog } from "../components/LoginDialog";
import { AuthDialogContext } from "../components/AuthDialogContext";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [userName, setUserName] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const openLogin = useCallback(() => setShowLogin(true), []);

  useEffect(() => {
    const sync = () => setUserName(localStorage.getItem("userName"));
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, sync);
  }, []);

  return (
    <AuthDialogContext.Provider value={openLogin}>
      <Header userName={userName} onLogin={openLogin} />
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <LoginDialog open={showLogin} onOpenChange={setShowLogin} />
      <Toaster position="bottom-center" />
    </AuthDialogContext.Provider>
  );
}
