package auth

import (
	"log"

	"github.com/go-webauthn/webauthn/webauthn"
)

const (
	// RPDisplayName is the display name for the Relying Party
	RPDisplayName = "Passkey Demo"
	// RPID is the Relying Party ID for WebAuthn
	RPID = "localhost"
	// RPOrigins is the list of allowed origins for the Relying Party
	RPOrigins = "http://localhost:5173"
	// Timeout for WebAuthn operations in milliseconds
	Timeout = 60000
)

// GetWebAuthnConfig returns the WebAuthn configuration
func GetWebAuthnConfig() *webauthn.WebAuthn {
	wconfig := &webauthn.Config{
		RPDisplayName: RPDisplayName,
		RPID:          RPID,
		RPOrigins:     []string{RPOrigins},
		Timeouts: webauthn.TimeoutsConfig{
			Login: webauthn.TimeoutConfig{
				Enforce:    true,
				Timeout:    Timeout,
				TimeoutUVD: Timeout,
			},
			Registration: webauthn.TimeoutConfig{
				Enforce:    true,
				Timeout:    Timeout,
				TimeoutUVD: Timeout,
			},
		},
	}

	webAuthn, err := webauthn.New(wconfig)
	if err != nil {
		log.Fatal("Failed to create WebAuthn:", err)
	}

	return webAuthn
}
