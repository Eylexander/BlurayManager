package controller

import (
	"errors"

	"github.com/gin-gonic/gin"
)

// Error is a client-facing failure. Code is a stable key the frontend
// translates (messages/*.json "apiErrors"); Message is the English fallback.
type Error struct {
	Code    string
	Message string
}

func (e *Error) Error() string { return e.Message }

var (
	ErrInvalidID           = &Error{"invalidId", "Invalid ID."}
	ErrInvalidRequest      = &Error{"invalidRequest", "Invalid request."}
	ErrAuthHeaderRequired  = &Error{"authHeaderRequired", "Authorization header is required."}
	ErrInvalidAuthHeader   = &Error{"invalidAuthHeader", "Invalid authorization header format."}
	ErrInvalidToken        = &Error{"invalidToken", "Invalid or expired session."}
	ErrForbidden           = &Error{"forbidden", "Insufficient permissions."}
	ErrTooManyRequests     = &Error{"tooManyRequests", "Too many requests, please try again later."}
	ErrTokenFailed         = &Error{"tokenFailed", "Failed to generate token."}
	ErrIdentifierRequired  = &Error{"identifierRequired", "Identifier is required."}
	ErrInvalidCredentials  = &Error{"invalidCredentials", "Invalid credentials."}
	ErrInvalidCurrentPass  = &Error{"invalidCurrentPassword", "Invalid current password."}
	ErrEmailTaken          = &Error{"emailTaken", "Email is already registered."}
	ErrUsernameTaken       = &Error{"usernameTaken", "Username is already taken."}
	ErrUserNotFound        = &Error{"userNotFound", "User not found."}
	ErrInvalidRole         = &Error{"invalidRole", "Invalid role."}
	ErrLastAdmin           = &Error{"lastAdmin", "The last admin can't be removed or demoted."}
	ErrAdminExists         = &Error{"adminExists", "Admin already exists."}
	ErrInvalidJellyfinURL  = &Error{"invalidJellyfinUrl", "Jellyfin URL must start with http:// or https://."}
	ErrTitleRequired       = &Error{"titleRequired", "Title is required."}
	ErrDuplicateTMDBID     = &Error{"duplicateTmdbId", "A bluray with the same TMDB ID already exists."}
	ErrBlurayNotFound      = &Error{"blurayNotFound", "Bluray not found."}
	ErrSearchQueryRequired = &Error{"searchQueryRequired", "Search query is required."}
	ErrFileRequired        = &Error{"fileRequired", "File is required."}
	ErrInvalidEncoding     = &Error{"invalidEncoding", "The file is not valid UTF-8."}
	ErrTagNameRequired     = &Error{"tagNameRequired", "Tag name is required."}
	ErrTagNameTaken        = &Error{"tagNameTaken", "A tag with that name already exists."}
	ErrTagNotFound         = &Error{"tagNotFound", "Tag not found."}
	ErrEmailNotConfigured  = &Error{"emailNotConfigured", "Email service is not configured."}
	ErrResetEmailFailed    = &Error{"resetEmailFailed", "Failed to send reset email."}
	ErrInvalidResetToken   = &Error{"invalidResetToken", "Invalid or expired reset token."}
	ErrTMDBParamsRequired  = &Error{"tmdbParamsRequired", "Type and query are required."}
	ErrTMDBInvalidType     = &Error{"tmdbInvalidType", "Type must be 'movie' or 'tv'."}
	ErrTMDBInvalidKey      = &Error{"tmdbInvalidKey", "TMDB rejected the API key. Check TMDB_API_KEY in the server configuration."}
	ErrTMDBFailed          = &Error{"tmdbFailed", "The TMDB request failed."}
	ErrTMDBNoResults       = &Error{"tmdbNoResults", "No results found for the provided ID."}
	ErrBarcodeRequired     = &Error{"barcodeRequired", "Barcode is required."}
	ErrBarcodeRateLimited  = &Error{"barcodeRateLimited", "Barcode lookup rate limited, retry shortly."}
	ErrBarcodeLookupFailed = &Error{"barcodeLookupFailed", "Barcode lookup failed."}
)

// Fail aborts the request with err as JSON, adding its code when it has one.
func Fail(ctx *gin.Context, status int, err error) {
	body := gin.H{"error": err.Error()}
	var e *Error
	if errors.As(err, &e) {
		body["code"] = e.Code
	}
	ctx.AbortWithStatusJSON(status, body)
}
