package controller

import (
	"context"
	"eylexander/bluraymanager/models"

	"go.mongodb.org/mongo-driver/bson/primitive"
	"golang.org/x/crypto/bcrypt"
)

func (c *Controller) RegisterUser(ctx context.Context, username, email, password string, role models.UserRole) (*models.User, error) {
	// Check if user already exists
	if _, err := c.ds.GetUserByEmail(ctx, email); err == nil {
		return nil, ErrEmailTaken
	}
	if _, err := c.ds.GetUserByUsername(ctx, username); err == nil {
		return nil, ErrUsernameTaken
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &models.User{
		Username:     username,
		Email:        email,
		PasswordHash: string(hashedPassword),
		Role:         role,
	}

	if err := c.ds.CreateUser(ctx, user); err != nil {
		return nil, err
	}

	return user, nil
}

func (c *Controller) Login(ctx context.Context, identifier, password string) (*models.User, error) {
	// Try to find user by email or username
	var user *models.User
	var err error

	user, err = c.ds.GetUserByEmail(ctx, identifier)
	if err != nil {
		user, err = c.ds.GetUserByUsername(ctx, identifier)
		if err != nil {
			return nil, ErrInvalidCredentials
		}
	}

	if err := c.VerifyPassword(user, password); err != nil {
		return nil, ErrInvalidCredentials
	}

	return user, nil
}

func (c *Controller) GetUserByID(ctx context.Context, id primitive.ObjectID) (*models.User, error) {
	return c.ds.GetUserByID(ctx, id)
}

func (c *Controller) UpdateUser(ctx context.Context, user *models.User) error {
	return c.ds.UpdateUser(ctx, user)
}

func (c *Controller) VerifyPassword(user *models.User, password string) error {
	return bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password))
}

func (c *Controller) UpdatePassword(ctx context.Context, user *models.User, newPassword string) error {
	hash, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	user.PasswordHash = string(hash)
	return c.ds.UpdateUser(ctx, user)
}

func (c *Controller) GetUserByUsername(ctx context.Context, username string) (*models.User, error) {
	return c.ds.GetUserByUsername(ctx, username)
}

func (c *Controller) DeleteUser(ctx context.Context, id primitive.ObjectID) error {
	user, err := c.ds.GetUserByID(ctx, id)
	if err != nil {
		return err
	}
	if err := c.EnsureNotLastAdmin(ctx, user); err != nil {
		return err
	}
	return c.ds.DeleteUser(ctx, id)
}

// EnsureNotLastAdmin refuses to remove or demote user when it is the only
// admin: with no admin left, the public /setup/install route would let
// anyone create one.
func (c *Controller) EnsureNotLastAdmin(ctx context.Context, user *models.User) error {
	if user.Role != models.RoleAdmin {
		return nil
	}
	admins, err := c.ds.CountUsersWithRole(ctx, models.RoleAdmin)
	if err != nil {
		return err
	}
	if admins <= 1 {
		return ErrLastAdmin
	}
	return nil
}

func (c *Controller) ListUsers(ctx context.Context, skip, limit int) ([]*models.User, error) {
	return c.ds.ListUsers(ctx, skip, limit)
}

// HasAdmin reports whether at least one admin account exists.
func (c *Controller) HasAdmin(ctx context.Context) (bool, error) {
	admins, err := c.ds.CountUsersWithRole(ctx, models.RoleAdmin)
	return admins > 0, err
}
