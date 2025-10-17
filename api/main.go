package main

import (
	"encoding/json"
	"log"
	"net/http"
	"passkey-backend/auth"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/go-webauthn/webauthn/webauthn"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

const (
	UI_URL = "http://localhost:5173"
)

// Server holds application dependencies
type Server struct {
	db       *gorm.DB
	webAuthn *webauthn.WebAuthn
	sessions map[string]interface{} // In production, use Redis/proper session store
}

func main() {
	// Initialize database
	db, err := gorm.Open(sqlite.Open("passkey.db"), &gorm.Config{})
	if err != nil {
		log.Fatal("Failed to connect to database:", err)
	}

	// Auto migrate schemas
	db.AutoMigrate(&auth.User{}, &auth.Credential{})

	// Initialize WebAuthn
	server := &Server{
		db:       db,
		webAuthn: auth.GetWebAuthnConfig(),
		sessions: make(map[string]interface{}),
	}

	// Setup Gin router
	r := gin.Default()

	// CORS configuration
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{UI_URL},
		AllowMethods:     []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Accept"},
		AllowCredentials: true,
	}))

	// Routes
	r.POST("/register/start", server.registerStart)
	r.POST("/register/finish", server.registerFinish)
	r.POST("/login/start", server.loginStart)
	r.POST("/login/finish", server.loginFinish)

	log.Println("Server starting on :8080")
	r.Run(":8080")
}

type RegisterStartRequest struct {
	Username string `json:"username" binding:"required"`
}

func (s *Server) registerStart(c *gin.Context) {
	var req RegisterStartRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Check if user already exists
	var existingUser auth.User
	result := s.db.Where("username = ?", req.Username).First(&existingUser)
	if result.Error == nil {
		c.JSON(http.StatusConflict, gin.H{"error": "User already exists"})
		return
	}

	// Create new user
	user := auth.User{
		Username: req.Username,
	}

	// Generate registration options
	options, sessionData, err := s.webAuthn.BeginRegistration(&user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to begin registration"})
		return
	}

	log.Printf("user: %+v, sessionData: %+v", user, sessionData)

	// Store session data (in production, use proper session management)
	s.sessions[req.Username+"_registration"] = sessionData

	c.JSON(http.StatusOK, options)
}

func (s *Server) registerFinish(c *gin.Context) {
	username := c.Query("username")
	if username == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Username required"})
		return
	}

	// Retrieve session data
	sessionDataInterface, exists := s.sessions[username+"_registration"]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Session not found"})
		return
	}
	sessionData := sessionDataInterface.(*webauthn.SessionData)

	// Create temporary user for verification
	user := auth.User{
		Username: username,
	}

	// Parse and verify the credential
	credential, err := s.webAuthn.FinishRegistration(&user, *sessionData, c.Request)
	if err != nil {
		log.Printf("Registration verification failed: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Verification failed: " + err.Error()})
		return
	}

	// Store user and credential in database
	result := s.db.Create(&user)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	// Serialize transports
	transportsJSON, _ := json.Marshal(credential.Transport)

	dbCredential := auth.Credential{
		UserID:       user.ID,
		CredentialID: credential.ID,
		PublicKey:    credential.PublicKey,
		Counter:      credential.Authenticator.SignCount,
		AAGUID:       credential.Authenticator.AAGUID,
		Transports:   string(transportsJSON),
	}

	result = s.db.Create(&dbCredential)
	if result.Error != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to store credential"})
		return
	}

	// Clean up session
	delete(s.sessions, username+"_registration")

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Registration successful",
	})
}

type LoginStartRequest struct {
	Username string `json:"username" binding:"required"`
}

func (s *Server) loginStart(c *gin.Context) {
	var req LoginStartRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Find user with credentials
	var user auth.User
	result := s.db.Preload("Credentials").Where("username = ?", req.Username).First(&user)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	if len(user.Credentials) == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "No credentials found for user"})
		return
	}

	// Generate authentication options
	options, sessionData, err := s.webAuthn.BeginLogin(&user)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to begin login"})
		return
	}

	// Store session data
	s.sessions[req.Username+"_login"] = sessionData

	c.JSON(http.StatusOK, options)
}

func (s *Server) loginFinish(c *gin.Context) {
	username := c.Query("username")
	if username == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Username required"})
		return
	}

	// Retrieve session data
	sessionDataInterface, exists := s.sessions[username+"_login"]
	if !exists {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Session not found"})
		return
	}
	sessionData := sessionDataInterface.(*webauthn.SessionData)

	// Find user with credentials
	var user auth.User
	result := s.db.Preload("Credentials").Where("username = ?", username).First(&user)
	if result.Error != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	log.Printf("Session: %+v", sessionData)

	// Parse and verify the credential
	credential, err := s.webAuthn.FinishLogin(&user, *sessionData, c.Request)
	if err != nil {
		log.Printf("Login verification failed: %v", err)
		log.Printf("credential: %+v", credential)
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication failed: " + err.Error()})
		return
	}

	// Update credential counter (prevents replay attacks)
	s.db.Model(&auth.Credential{}).
		Where("credential_id = ?", credential.ID).
		Update("counter", credential.Authenticator.SignCount)

	// Clean up session
	delete(s.sessions, username+"_login")

	c.JSON(http.StatusOK, gin.H{
		"success": true,
		"message": "Login successful",
		"user":    username,
	})
}
