"use client";
import { useState, useEffect } from "react";
import { Header } from "../components/Header";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setUserName(localStorage.getItem("userName"));
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, sync);
  }, []);

  return (
    <>
      <Header
        health="online"
        userName={userName}
        onLogin={(name) => setUserName(name)}
        onLogout={() => setUserName(null)}
      />
      <main className="max-w-7xl mx-auto px-6 py-10">
        {children}
      </main>
    </>
  );
}