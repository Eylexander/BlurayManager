package api

import (
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

// CheckSetup checks if the system needs initial setup (no admin exists)
func (api *API) CheckSetup(c *gin.Context) {
	hasAdmin, err := api.ctrl.HasAdmin(c.Request.Context())
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"needsSetup": !hasAdmin})
}

// InitialSetup creates the first admin user
func (api *API) InitialSetup(c *gin.Context) {
	ctx := c.Request.Context()

	hasAdmin, err := api.ctrl.HasAdmin(ctx)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	if hasAdmin {
		fail(c, http.StatusBadRequest, controller.ErrAdminExists)
		return
	}

	var req struct {
		Username string `json:"username" binding:"required,min=3"`
		Email    string `json:"email" binding:"required,email"`
		Password string `json:"password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	user, err := api.ctrl.RegisterUser(ctx, req.Username, req.Email, req.Password, models.RoleAdmin)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "Admin account created successfully", "user": user})
}
