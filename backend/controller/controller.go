package controller

import (
	"eylexander/bluraymanager/datastore"
	"eylexander/bluraymanager/models"

	"github.com/gin-gonic/gin"
)

type Controller struct {
	ds        datastore.Datastore
	jwtSecret []byte
}

func NewController(ds datastore.Datastore, jwtSecret string) *Controller {
	return &Controller{
		ds:        ds,
		jwtSecret: []byte(jwtSecret),
	}
}

// CurrentUser is the authenticated caller, loaded by AuthMiddleware.
func CurrentUser(ctx *gin.Context) *models.User {
	return ctx.MustGet("user").(*models.User)
}
