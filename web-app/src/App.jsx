import React, { useState } from "react";
import Header from "./components/Header";
import AuthForm from "./components/AuthForm";
import StatusAlert from "./components/StatusAlert";
import Protected from "./components/Protected";
import { API } from "./services/api";
import { bufferToBase64, base64ToBuffer } from "./utils/webauthn";

function App() {
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!username.trim()) {
      setStatus({ type: "error", message: "Please enter a username" });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      // Step 1: Get registration options from server
      const {publicKey: options} = await API.registerStart(username);
      console.log("Received registration options from server:", options);

      // Step 2: Create credential with WebAuthn
      const publicKeyOptions = {
        challenge: base64ToBuffer(options.challenge),
        rp: options.rp,
        user: {
          id: base64ToBuffer(options.user.id),
          name: options.user.name,
          displayName: options.user.displayName,
        },
        pubKeyCredParams: options.pubKeyCredParams,
        authenticatorSelection: options.authenticatorSelection,
        timeout: options.timeout,
        attestation: options.attestation,
      };

      const credential = await navigator.credentials.create({ 
        publicKey: publicKeyOptions 
      });

      console.log("Created credential by WebAuthn, id:", 
        credential.id, ", type:", credential.type, ", value:", credential);

      // Step 3: Send credential to server
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64(credential.rawId),
        response: {
          clientDataJSON: bufferToBase64(credential.response.clientDataJSON),
          attestationObject: bufferToBase64(credential.response.attestationObject),
          publicKey: credential.id,
        },
        type: credential.type,
      };

      const resp = await API.registerFinish(username, credentialData);
      console.log("Registration response from server:", resp);

      setStatus({ 
        type: "success", 
        message: `Registration successful! You can now sign in with your passkey.`
      });
      setUsername("");
    } catch (error) {
      console.error("Registration error:", error);
      setStatus({
        type: "error",
        message: `Registration failed: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!username.trim()) {
      setStatus({ type: "error", message: "Please enter a username" });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      // Step 1: Get authentication options from server
      const {publicKey: options} = await API.loginStart(username);
      console.log("Login start, received authentication options from server:", options);

      // Step 2: Get credential with WebAuthn
      const publicKeyOptions = {
        challenge: base64ToBuffer(options.challenge),
        allowCredentials: options.allowCredentials.map((cred) => ({
          ...cred,
          id: base64ToBuffer(cred.id),
        })),
        timeout: options.timeout,
        userVerification: options.userVerification,
        rpId: options.rpId,
      };

      const credential = await navigator.credentials.get({ 
        publicKey: publicKeyOptions 
      });

      // Step 3: Send credential to server for verification
      const credentialData = {
        id: credential.id,
        rawId: bufferToBase64(credential.rawId),
        response: {
          clientDataJSON: bufferToBase64(credential.response.clientDataJSON),
          authenticatorData: bufferToBase64(credential.response.authenticatorData),
          signature: bufferToBase64(credential.response.signature),
          userHandle: credential.response.userHandle ? bufferToBase64(credential.response.userHandle) : null,
        },
        type: credential.type,
      };

      const resp = await API.loginFinish(username, credentialData);
      console.log("Login finish, response from server:", resp);

      setStatus({ type: "success", message: `Welcome back, ${username}!` });
      setIsLoggedIn(true);
      setCurrentUser(username);
      setUsername("");
    } catch (error) {
      console.error("Login error:", error);
      setStatus({
        type: "error",
        message: `Login failed: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setCurrentUser("");
    setStatus({ type: "", message: "" });
  };

  if (isLoggedIn) {
    return <Protected user={currentUser} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md">
        <Header />
        <StatusAlert status={status} />
        <AuthForm username={username} setUsername={setUsername} loading={loading} onLogin={handleLogin} onRegister={handleRegister} />

        <div className="mt-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-800">
            <strong>Note:</strong> This prototype uses session storage for demo purposes. The Go backend will provide persistent, secure credential storage.
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
