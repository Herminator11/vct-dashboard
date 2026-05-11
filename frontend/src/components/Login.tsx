import { useState } from "react";

interface LoginProps {
  onLogin: (name: string) => void;
  onLogout: () => void;
  userName: string | null;
}

export function Login({ onLogin, onLogout, userName }: LoginProps) {
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Bitte Namen eingeben");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!response.ok) {
        throw new Error("Login fehlgeschlagen");
      }

      const data = await response.json();
      onLogin(data.name);
    } catch (err) {
      setError("Login fehlgeschlagen");
    } finally {
      setIsLoading(false);
    }
  };

  if (userName) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600 dark:text-gray-300">
          Hallo, <span className="font-semibold text-red-500">{userName}</span>
        </span>
        <button
          onClick={onLogout}
          className="text-xs px-3 py-1.5 rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          Logout
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
        className="w-28 px-3 py-1.5 text-sm rounded-md bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500"
      />
      <button
        type="submit"
        disabled={isLoading}
        className="px-3 py-1.5 text-sm font-semibold rounded-md bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
      >
        {isLoading ? "..." : "Login"}
      </button>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </form>
  );
}