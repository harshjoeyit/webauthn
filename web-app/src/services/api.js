import { base64ToBuffer } from "../utils/webauthn";

// Backend base URL. Prefer Vite env variable if present.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const API = {
  // Begin registration on backend. Expects { username } JSON body and returns
  // WebAuthn options. Caller converts base64 fields before calling navigator.
  async registerStart(username) {
    const res = await fetch(`${BASE}/register/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Failed to start registration");
    }

    return res.json();
  },

  // Finish registration by sending the credential JSON to the backend.
  async registerFinish(username, credential) {
    const res = await fetch(`${BASE}/register/finish?username=${encodeURIComponent(username)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(credential),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Registration failed");
    }

    return res.json();
  },

  // Begin authentication. Backend returns options where allowCredentials[].id
  // is a base64 string — convert to ArrayBuffer for navigator.credentials.get
  async loginStart(username) {
    const res = await fetch(`${BASE}/login/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username }),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Failed to start login");
    }

    const options = await res.json();

    if (options.allowCredentials && Array.isArray(options.allowCredentials)) {
      options.allowCredentials = options.allowCredentials.map((cred) => ({
        ...cred,
        id: base64ToBuffer(cred.id),
      }));
    }

    return options;
  },

  // Finish login by sending the credential JSON to the backend for verification.
  async loginFinish(username, credential) {
    const res = await fetch(`${BASE}/login/finish?username=${encodeURIComponent(username)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(credential),
    });

    if (!res.ok) {
      const txt = await res.text();
      throw new Error(txt || "Login failed");
    }

    return res.json();
  },
};
