import React from "react";
import { LogIn, UserPlus } from "lucide-react";

export default function AuthForm({ username, setUsername, loading, onLogin, onRegister }) {
  return (
    <>
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onLogin()}
          placeholder="Enter your username"
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition"
          disabled={loading}
        />
      </div>

      <div className="space-y-3">
        <button
          onClick={onLogin}
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <LogIn className="w-5 h-5" />
          {loading ? "Processing..." : "Sign In with Passkey"}
        </button>

        <button
          onClick={onRegister}
          disabled={loading}
          className="w-full bg-white hover:bg-gray-50 text-indigo-600 font-semibold py-3 px-4 rounded-lg border-2 border-indigo-600 transition duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UserPlus className="w-5 h-5" />
          {loading ? "Processing..." : "Register New Passkey"}
        </button>
      </div>
    </>
  );
}
