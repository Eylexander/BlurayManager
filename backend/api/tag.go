package api

import (
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"net/http"

	"github.com/gin-gonic/gin"
)

func (api *API) CreateTag(c *gin.Context) {
	var tag models.Tag
	if err := c.ShouldBindJSON(&tag); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	tag.CreatedBy = controller.CurrentUser(c).ID

	if err := api.ctrl.CreateTag(c.Request.Context(), &tag); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusCreated, gin.H{"tag": tag})
}

func (api *API) GetTag(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	tag, err := api.ctrl.GetTagByID(c.Request.Context(), id)
	if err != nil {
		fail(c, http.StatusNotFound, controller.ErrTagNotFound)
		return
	}
	c.JSON(http.StatusOK, gin.H{"tag": tag})
}

func (api *API) UpdateTag(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var req models.UpdateTagRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	tag, err := api.ctrl.UpdateTag(c.Request.Context(), id, &req)
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"tag": tag})
}

func (api *API) DeleteTag(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	if err := api.ctrl.DeleteTag(c.Request.Context(), id); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "Tag deleted successfully."})
}

func (api *API) ListTags(c *gin.Context) {
	tags, err := api.ctrl.ListTags(c.Request.Context())
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"tags": tags})
}
