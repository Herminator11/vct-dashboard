"use client";
import { useState, useEffect } from "react";
import { Header } from "../components/Header";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("userName");
    if (stored) setUserName(stored);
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