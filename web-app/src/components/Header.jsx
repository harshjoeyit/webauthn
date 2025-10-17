import React from "react";
import { Key } from "lucide-react";

export default function Header() {
  return (
    <div className="text-center mb-8">
      <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
        <Key className="w-8 h-8 text-indigo-600" />
      </div>
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Passkey Authentication</h1>
      <p className="text-gray-600">Secure, passwordless authentication</p>
    </div>
  );
}
