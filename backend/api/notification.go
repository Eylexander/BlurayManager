package api

import (
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (api *API) GetNotifications(c *gin.Context) {
	notifications, err := api.ctrl.GetUserNotifications(c.Request.Context(), controller.CurrentUser(c).ID, 50)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	if notifications == nil {
		notifications = []*models.Notification{}
	}
	c.JSON(http.StatusOK, gin.H{"notifications": notifications})
}

func (api *API) MarkNotificationRead(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := api.ctrl.MarkNotificationAsRead(c.Request.Context(), controller.CurrentUser(c).ID, id); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "notification marked as read"})
}

func (api *API) MarkAllNotificationsRead(c *gin.Context) {
	if err := api.ctrl.MarkAllNotificationsAsRead(c.Request.Context(), controller.CurrentUser(c).ID); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "all notifications marked as read"})
}
