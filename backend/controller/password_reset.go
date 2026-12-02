package controller

import (
	"crypto/rand"
	"log"
	"net/http"
	"strings"
	"time"

	"eylexander/bluraymanager/datastore"
	"eylexander/bluraymanager/services"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type PasswordResetHandler struct {
	store        datastore.Datastore
	emailService *services.EmailService
	ctrl         *Controller
	appURL       string
}

type RequestPasswordResetRequest struct {
	Email string `json:"email" binding:"required,email"`
}

type ResetPasswordRequest struct {
	Token       string `json:"token" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=8"`
}

// NewPasswordResetHandler builds the reset flow. appURL is the public
// frontend URL used in reset links; when empty, the request's Origin header
// is used instead, which a caller can forge to point the emailed link (and
// its token) at another host, so APP_URL should be set in production.
func (c *Controller) NewPasswordResetHandler(store datastore.Datastore, emailService *services.EmailService, appURL string) *PasswordResetHandler {
	return &PasswordResetHandler{
		store:        store,
		emailService: emailService,
		ctrl:         c,
		appURL:       strings.TrimRight(appURL, "/"),
	}
}

// RequestPasswordReset emails a reset link. It answers the same whether or
// not the email belongs to an account, so the endpoint can't be used to probe
// for registered addresses.
func (h *PasswordResetHandler) RequestPasswordReset(ctx *gin.Context) {
	var req RequestPasswordResetRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		Fail(ctx, http.StatusBadRequest, ErrInvalidRequest)
		return
	}
	if !h.emailService.IsConfigured() {
		Fail(ctx, http.StatusServiceUnavailable, ErrEmailNotConfigured)
		return
	}

	const sent = "If an account with that email exists, a reset link has been sent."
	reqCtx := ctx.Request.Context()
	user, err := h.store.GetUserByEmail(reqCtx, req.Email)
	if err != nil {
		ctx.JSON(http.StatusOK, gin.H{"message": sent})
		return
	}

	token := rand.Text()
	if err := h.store.CreatePasswordResetToken(reqCtx, user.ID.Hex(), token, time.Now().Add(time.Hour)); err != nil {
		Fail(ctx, http.StatusInternalServerError, err)
		return
	}

	appURL := h.appURL
	if appURL == "" {
		appURL = ctx.GetHeader("Origin")
	}
	if appURL == "" {
		appURL = "http://localhost:3000"
	}
	if err := h.emailService.SendPasswordResetEmail(user.Email, token, appURL); err != nil {
		log.Printf("failed to send password reset email: %v", err)
		Fail(ctx, http.StatusInternalServerError, ErrResetEmailFailed)
		return
	}

	ctx.JSON(http.StatusOK, gin.H{"message": sent})
}

// ResetPassword sets a new password for the account a valid reset token belongs to.
func (h *PasswordResetHandler) ResetPassword(ctx *gin.Context) {
	var req ResetPasswordRequest
	if err := ctx.ShouldBindJSON(&req); err != nil {
		Fail(ctx, http.StatusBadRequest, ErrInvalidRequest)
		return
	}

	reqCtx := ctx.Request.Context()
	userID, err := h.store.VerifyPasswordResetToken(reqCtx, req.Token)
	if err != nil {
		Fail(ctx, http.StatusBadRequest, ErrInvalidResetToken)
		return
	}
	id, err := primitive.ObjectIDFromHex(userID)
	if err != nil {
		Fail(ctx, http.StatusBadRequest, ErrInvalidResetToken)
		return
	}
	user, err := h.store.GetUserByID(reqCtx, id)
	if err != nil {
		Fail(ctx, http.StatusBadRequest, ErrInvalidResetToken)
		return
	}
	if err := h.ctrl.UpdatePassword(reqCtx, user, req.NewPassword); err != nil {
		Fail(ctx, http.StatusInternalServerError, err)
		return
	}

	// The password is already changed; a leftover token just expires on its own.
	if err := h.store.DeletePasswordResetToken(reqCtx, req.Token); err != nil {
		log.Printf("failed to delete used password reset token: %v", err)
	}

	ctx.JSON(http.StatusOK, gin.H{"message": "Password has been reset successfully."})
}
