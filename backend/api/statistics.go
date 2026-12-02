package api

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

func (api *API) GetStatistics(c *gin.Context) {
	stats, err := api.ctrl.GetStatistics(c.Request.Context(), requestLang(c))
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"statistics": stats})
}

func (api *API) GetSimplifiedStatistics(c *gin.Context) {
	stats, err := api.ctrl.GetSimplifiedStatistics(c.Request.Context())
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"statistics": stats})
}
