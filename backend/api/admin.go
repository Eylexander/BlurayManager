package api

import (
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (api *API) ListUsers(c *gin.Context) {
	skip, limit := paging(c)
	users, err := api.ctrl.ListUsers(c.Request.Context(), skip, limit)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"users": users})
}

// userByParam loads the user named by the :id route parameter, answering
// 400/404 itself when it can't.
func (api *API) userByParam(c *gin.Context) (*models.User, bool) {
	id, ok := paramID(c)
	if !ok {
		return nil, false
	}
	user, err := api.ctrl.GetUserByID(c.Request.Context(), id)
	if err != nil {
		fail(c, http.StatusNotFound, controller.ErrUserNotFound)
		return nil, false
	}
	return user, true
}

// setRole changes user's role in memory, refusing to demote the last admin.
func (api *API) setRole(c *gin.Context, user *models.User, role models.UserRole) bool {
	if !role.Valid() {
		fail(c, http.StatusBadRequest, controller.ErrInvalidRole)
		return false
	}
	if role != models.RoleAdmin {
		if err := api.ctrl.EnsureNotLastAdmin(c.Request.Context(), user); err != nil {
			fail(c, http.StatusBadRequest, err)
			return false
		}
	}
	user.Role = role
	return true
}

func (api *API) GetUser(c *gin.Context) {
	if user, ok := api.userByParam(c); ok {
		c.JSON(http.StatusOK, gin.H{"user": user})
	}
}

func (api *API) CreateUser(c *gin.Context) {
	var req struct {
		Username string          `json:"username" binding:"required"`
		Email    string          `json:"email" binding:"required,email"`
		Password string          `json:"password" binding:"required,min=8"`
		Role     models.UserRole `json:"role"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	if req.Role == "" {
		req.Role = models.RoleUser
	}
	if !req.Role.Valid() {
		fail(c, http.StatusBadRequest, controller.ErrInvalidRole)
		return
	}

	user, err := api.ctrl.RegisterUser(c.Request.Context(), req.Username, req.Email, req.Password, req.Role)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"user": user})
}

func (api *API) UpdateUser(c *gin.Context) {
	var req struct {
		Username string          `json:"username"`
		Email    string          `json:"email" binding:"omitempty,email"`
		Role     models.UserRole `json:"role"`
		Password string          `json:"password" binding:"omitempty,min=8"` // optional new password
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	user, ok := api.userByParam(c)
	if !ok {
		return
	}
	if req.Role != "" && !api.setRole(c, user, req.Role) {
		return
	}
	if req.Username != "" {
		user.Username = req.Username
	}
	if req.Email != "" {
		user.Email = req.Email
	}

	ctx := c.Request.Context()
	var err error
	if req.Password != "" {
		err = api.ctrl.UpdatePassword(ctx, user, req.Password) // saves the other changes too
	} else {
		err = api.ctrl.UpdateUser(ctx, user)
	}
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": user})
}

func (api *API) DeleteUser(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := api.ctrl.DeleteUser(c.Request.Context(), id); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "user deleted successfully"})
}

func (api *API) UpdateUserRole(c *gin.Context) {
	var req struct {
		Role models.UserRole `json:"role" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	user, ok := api.userByParam(c)
	if !ok || !api.setRole(c, user, req.Role) {
		return
	}
	if err := api.ctrl.UpdateUser(c.Request.Context(), user); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"user": user})
}
