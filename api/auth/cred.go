package auth

// Credential stores WebAuthn credential data
type Credential struct {
	ID           uint   `gorm:"primaryKey"`
	UserID       uint   `gorm:"not null"`
	CredentialID []byte `gorm:"unique;not null"`
	PublicKey    []byte `gorm:"not null"`
	Counter      uint32 `gorm:"not null"`
	AAGUID       []byte
	Transports   string // JSON array of transport types
}
