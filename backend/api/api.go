package api

import (
	"net/http"
	"strconv"
	"strings"

	"eylexander/bluraymanager/controller"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

type API struct {
	ctrl *controller.Controller
}

func NewAPI(ctrl *controller.Controller) *API {
	return &API{ctrl: ctrl}
}

// fail is controller.Fail, shortened since every handler uses it.
var fail = controller.Fail

// paramID parses the :id route parameter, answering 400 when it isn't an ObjectID.
func paramID(c *gin.Context) (primitive.ObjectID, bool) {
	id, err := primitive.ObjectIDFromHex(c.Param("id"))
	if err != nil {
		fail(c, http.StatusBadRequest, controller.ErrInvalidID)
		return id, false
	}
	return id, true
}

// paging reads ?skip= and ?limit=, defaulting to the first 20 items.
func paging(c *gin.Context) (skip, limit int) {
	skip, _ = strconv.Atoi(c.DefaultQuery("skip", "0"))
	limit, _ = strconv.Atoi(c.DefaultQuery("limit", "20"))
	return skip, limit
}

// requestLang is the content language asked for in Accept-Language: "fr-FR"
// for any French preference, "en-US" otherwise. Only TMDB data and genre
// statistics are localized; UI text is translated by the frontend.
func requestLang(c *gin.Context) string {
	if strings.HasPrefix(strings.ToLower(strings.TrimSpace(c.GetHeader("Accept-Language"))), "fr") {
		return "fr-FR"
	}
	return "en-US"
}
