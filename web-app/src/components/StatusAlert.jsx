import React from "react";
import { AlertCircle, CheckCircle } from "lucide-react";

export default function StatusAlert({ status }) {
  if (!status || !status.message) return null;

  const isError = status.type === "error";
  return (
    <div className={`mb-6 p-4 rounded-lg flex items-start gap-3 ${isError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
      {isError ? (
        <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
      ) : (
        <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
      )}
      <p className="text-sm">{status.message}</p>
    </div>
  );
}
