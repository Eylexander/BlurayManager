package api

import (
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

// respondWithSession answers a successful sign-in or sign-up with the user and a fresh token.
func (api *API) respondWithSession(c *gin.Context, status int, user *models.User) {
	token, err := api.ctrl.GenerateToken(user)
	if err != nil {
		fail(c, http.StatusInternalServerError, controller.ErrTokenFailed)
		return
	}
	c.JSON(status, gin.H{"user": user, "token": token})
}

func (api *API) Register(c *gin.Context) {
	var req struct {
		Username string `json:"username" binding:"required"`
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	// Public sign-up always yields a regular user; elevated roles are granted
	// by an admin through the /admin/users routes.
	user, err := api.ctrl.RegisterUser(c.Request.Context(), req.Username, req.Email, req.Password, models.RoleUser)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	api.respondWithSession(c, http.StatusCreated, user)
}

func (api *API) Login(c *gin.Context) {
	var req struct {
		Identifier string `json:"identifier"` // email or username
		Password   string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	if req.Identifier == "" {
		fail(c, http.StatusBadRequest, controller.ErrIdentifierRequired)
		return
	}

	user, err := api.ctrl.Login(c.Request.Context(), req.Identifier, req.Password)
	if err != nil {
		fail(c, http.StatusUnauthorized, err)
		return
	}
	api.respondWithSession(c, http.StatusOK, user)
}

func (api *API) GetCurrentUser(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{"user": controller.CurrentUser(c)})
}

func (api *API) UpdateUserSettings(c *gin.Context) {
	var req models.UpdateUserSettingsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	user := controller.CurrentUser(c)
	if req.Theme != nil {
		user.Settings.Theme = *req.Theme
	}
	if req.Language != nil {
		user.Settings.Language = *req.Language
	}
	if req.JellyfinURL != nil {
		jellyfinURL, ok := NormalizeJellyfinURL(*req.JellyfinURL)
		if !ok {
			fail(c, http.StatusBadRequest, controller.ErrInvalidJellyfinURL)
			return
		}
		user.Settings.JellyfinURL = jellyfinURL
	}

	if err := api.ctrl.UpdateUser(c.Request.Context(), user); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"settings": user.Settings})
}

// NormalizeJellyfinURL trims a Jellyfin server URL down to its base (without
// the /web client path) and checks it is an http(s) URL; an empty input is
// valid and clears the setting.
func NormalizeJellyfinURL(raw string) (string, bool) {
	raw = strings.TrimRight(strings.TrimSpace(raw), "/")
	raw = strings.TrimRight(strings.TrimSuffix(raw, "/web"), "/")
	if raw == "" {
		return "", true
	}
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || u.Host == "" {
		return "", false
	}
	return raw, true
}

func (api *API) UpdateUsername(c *gin.Context) {
	var req struct {
		Username string `json:"username" binding:"required,min=3,max=50"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	user := controller.CurrentUser(c)
	if existing, _ := api.ctrl.GetUserByUsername(c.Request.Context(), req.Username); existing != nil && existing.ID != user.ID {
		fail(c, http.StatusBadRequest, controller.ErrUsernameTaken)
		return
	}

	user.Username = req.Username
	if err := api.ctrl.UpdateUser(c.Request.Context(), user); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": user})
}

func (api *API) UpdatePassword(c *gin.Context) {
	var req struct {
		CurrentPassword string `json:"current_password" binding:"required"`
		NewPassword     string `json:"new_password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	user := controller.CurrentUser(c)
	if err := api.ctrl.VerifyPassword(user, req.CurrentPassword); err != nil {
		fail(c, http.StatusUnauthorized, controller.ErrInvalidCurrentPass)
		return
	}
	if err := api.ctrl.UpdatePassword(c.Request.Context(), user, req.NewPassword); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Password updated successfully."})
}
