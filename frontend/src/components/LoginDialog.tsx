"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AUTH_CHANGE_EVENT } from "../utils/authEvent";

export function LoginDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  const close = (next: boolean) => {
    if (!next) {
      setError("");
      setFormData({ username: "", password: "" });
    }
    onOpenChange(next);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsPending(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!data.success) {
        setError(data.message || "Anmeldung fehlgeschlagen.");
        return;
      }
      localStorage.setItem("userName", data.user ? data.user.username : data.username);
      if (data.token) localStorage.setItem("authToken", data.token);
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
      close(false);
    } catch (err) {
      console.error("Fehler beim Login:", err);
      setError("Der Server ist nicht erreichbar.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-lg">Anmelden</DialogTitle>
          <DialogDescription>Gibt es den Namen noch nicht, wird ein neues Konto angelegt.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAuth} className="space-y-4">
          <label className="block space-y-1">
            <span className="font-semibold">Nutzername</span>
            <Input autoComplete="username" required value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold">Passwort</span>
            <Input type="password" autoComplete="current-password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
          </label>
          {error && <p role="alert" className="font-semibold text-link">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Wird geprüft …" : "Anmelden oder registrieren"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
