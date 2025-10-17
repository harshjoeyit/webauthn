import { bufferToBase64, base64ToBuffer } from "../utils/webauthn";

// Simulated backend API (will be replaced with real Go backend)
export const API = {
  async registerStart(username) {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);

    return {
      challenge: bufferToBase64(challenge),
      rp: {
        name: "Passkey Demo",
        id: window.location.hostname,
      },
      user: {
        id: bufferToBase64(crypto.getRandomValues(new Uint8Array(16))),
        name: username,
        displayName: username,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 }, // ES256
        { type: "public-key", alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        requireResidentKey: true,
        residentKey: "required",
        userVerification: "required",
      },
      timeout: 60000,
      attestation: "none",
    };
  },

  async registerFinish(username, credential) {
    const stored = JSON.parse(sessionStorage.getItem("passkeys") || "{}");
    stored[username] = {
      credentialId: credential.id,
      publicKey: credential.response.publicKey,
      counter: 0,
    };
    sessionStorage.setItem("passkeys", JSON.stringify(stored));
    return { success: true };
  },

  async loginStart(username) {
    const stored = JSON.parse(sessionStorage.getItem("passkeys") || "{}");
    if (!stored[username]) {
      throw new Error("User not found");
    }

    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);

    return {
      challenge: bufferToBase64(challenge),
      allowCredentials: [
        {
          type: "public-key",
          id: base64ToBuffer(stored[username].credentialId),
          transports: ["internal"],
        },
      ],
      timeout: 60000,
      userVerification: "required",
      rpId: window.location.hostname,
    };
  },

  async loginFinish(username) {
    const stored = JSON.parse(sessionStorage.getItem("passkeys") || "{}");
    if (!stored[username]) {
      throw new Error("User not found");
    }
    return { success: true };
  },
};
