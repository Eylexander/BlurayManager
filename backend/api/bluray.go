package api

import (
	"bytes"
	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"
	"io"
	"log"
	"net/http"
	"strconv"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
)

// notify records a collection change for the user who made it. The change
// already succeeded, so a failure here is only logged.
func (api *API) notify(c *gin.Context, kind models.NotificationType, bluray *models.Bluray) {
	err := api.ctrl.CreateNotification(c.Request.Context(), &models.Notification{
		UserID:   controller.CurrentUser(c).ID,
		Type:     kind,
		Title:    bluray.Title,
		BlurayID: bluray.ID,
	})
	if err != nil {
		log.Printf("failed to create notification: %v", err)
	}
}

func (api *API) CreateBluray(c *gin.Context) {
	var bluray models.Bluray
	if err := c.ShouldBindJSON(&bluray); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	bluray.AddedBy = controller.CurrentUser(c).ID

	if err := api.ctrl.CreateBluray(c.Request.Context(), &bluray); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	api.notify(c, models.NotificationBlurayAdded, &bluray)
	c.JSON(http.StatusCreated, gin.H{"bluray": bluray})
}

func (api *API) GetBluray(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	bluray, err := api.ctrl.GetBlurayByID(c.Request.Context(), id)
	if err != nil {
		fail(c, http.StatusNotFound, controller.ErrBlurayNotFound)
		return
	}
	c.JSON(http.StatusOK, gin.H{"bluray": bluray})
}

func (api *API) UpdateBluray(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var bluray models.Bluray
	if err := c.ShouldBindJSON(&bluray); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	bluray.ID = id
	if err := api.ctrl.UpdateBluray(c.Request.Context(), &bluray); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"bluray": bluray})
}

func (api *API) UpdateBlurayTags(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	var req struct {
		Tags []string `json:"tags"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	bluray, err := api.ctrl.GetBlurayByID(c.Request.Context(), id)
	if err != nil {
		fail(c, http.StatusNotFound, controller.ErrBlurayNotFound)
		return
	}
	bluray.Tags = req.Tags
	if err := api.ctrl.UpdateBluray(c.Request.Context(), bluray); err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"bluray": bluray})
}

func (api *API) DeleteBluray(c *gin.Context) {
	id, ok := paramID(c)
	if !ok {
		return
	}
	// Read it first: the notification needs its title.
	bluray, err := api.ctrl.GetBlurayByID(c.Request.Context(), id)
	if err != nil {
		fail(c, http.StatusNotFound, controller.ErrBlurayNotFound)
		return
	}
	if err := api.ctrl.DeleteBluray(c.Request.Context(), id); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	api.notify(c, models.NotificationBlurayRemoved, bluray)
	c.JSON(http.StatusOK, gin.H{"message": "bluray deleted successfully"})
}

// listFilters reads the exact-match filters shared by the list endpoints.
func listFilters(c *gin.Context) map[string]interface{} {
	filters := map[string]interface{}{}
	for _, key := range []string{"type", "genre", "tmdb_id"} {
		if v := c.Query(key); v != "" {
			filters[key] = v
		}
	}
	return filters
}

func (api *API) ListBlurays(c *gin.Context) {
	skip, limit := paging(c)
	blurays, err := api.ctrl.ListBlurays(c.Request.Context(), listFilters(c), skip, limit)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"blurays": blurays})
}

func (api *API) ListSimplifiedBlurays(c *gin.Context) {
	skip, limit := paging(c)
	blurays, err := api.ctrl.ListSimplifiedBlurays(c.Request.Context(), listFilters(c), skip, limit)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"blurays": blurays})
}

func (api *API) SearchBlurays(c *gin.Context) {
	query := c.Query("q")
	if query == "" {
		fail(c, http.StatusBadRequest, controller.ErrSearchQueryRequired)
		return
	}
	skip, limit := paging(c)
	blurays, err := api.ctrl.SearchBlurays(c.Request.Context(), query, skip, limit)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"blurays": blurays})
}

// ExportBlurays downloads the collection as CSV. With ?template=true it
// returns only the header row, as a starting point for hand-made imports.
func (api *API) ExportBlurays(c *gin.Context) {
	ctx := c.Request.Context()
	var blurays []*models.Bluray
	if c.Query("template") != "true" {
		var err error
		blurays, err = api.ctrl.ListBlurays(ctx, map[string]interface{}{}, 0, 0)
		if err != nil {
			fail(c, http.StatusInternalServerError, err)
			return
		}

		// Write tag names rather than IDs so the file can be imported elsewhere.
		tags, err := api.ctrl.ListTags(ctx)
		if err != nil {
			fail(c, http.StatusInternalServerError, err)
			return
		}
		resolver := NewTagResolver(tags)
		for i, b := range blurays {
			named := *b
			named.Tags = resolver.Names(b.Tags)
			blurays[i] = &named
		}
	}

	var buf bytes.Buffer
	if err := WriteBluraysCSV(&buf, blurays); err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}

	c.Header("Content-Disposition", "attachment; filename=bluray-collection.csv")
	c.Data(http.StatusOK, "text/csv; charset=utf-8", buf.Bytes())
}

func (api *API) ImportBlurays(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		fail(c, http.StatusBadRequest, controller.ErrFileRequired)
		return
	}

	f, err := file.Open()
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	defer f.Close()

	content, err := io.ReadAll(f)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}

	if !utf8.Valid(content) {
		fail(c, http.StatusBadRequest, controller.ErrInvalidEncoding)
		return
	}

	records, err := ReadBluraysCSV(bytes.NewReader(content))
	if err != nil {
		fail(c, http.StatusBadRequest, err)
		return
	}

	ctx := c.Request.Context()
	success, failed, skipped, tagsCreated := 0, 0, 0, 0
	lineErrors := []string{}

	tags, err := api.ctrl.ListTags(ctx)
	if err != nil {
		fail(c, http.StatusInternalServerError, err)
		return
	}
	tagResolver := NewTagResolver(tags)
	userID := controller.CurrentUser(c).ID

	for i, fields := range records {
		// +2: records exclude the header row, and file lines are 1-indexed.
		line := "Line " + strconv.Itoa(i+2) + ": "

		bluray, err := RecordToBluray(fields)
		if err != nil {
			lineErrors = append(lineErrors, line+err.Error())
			failed++
			continue
		}

		// Skip duplicates based on title, type, and release year
		filters := map[string]interface{}{
			"title": bluray.Title,
			"type":  string(bluray.Type),
		}
		if bluray.ReleaseYear != 0 {
			filters["release_year"] = bluray.ReleaseYear
		}
		existing, err := api.ctrl.ListBlurays(ctx, filters, 0, 1)
		if err == nil && len(existing) > 0 {
			skipped++
			continue
		}

		// Map tag names (or IDs from older exports) to this instance's tags,
		// creating the ones that don't exist yet.
		tagIDs, missing := tagResolver.Resolve(bluray.Tags)
		for _, name := range missing {
			tag := &models.Tag{Name: name, Color: defaultTagColor, CreatedBy: userID}
			if err := api.ctrl.CreateTag(ctx, tag); err != nil {
				lineErrors = append(lineErrors, line+"tag \""+name+"\": "+err.Error())
				continue
			}
			tagResolver.add(tag)
			tagIDs = append(tagIDs, tag.ID.Hex())
			tagsCreated++
		}
		bluray.Tags = tagIDs
		bluray.AddedBy = userID

		if err := api.ctrl.CreateBluray(ctx, bluray); err != nil {
			lineErrors = append(lineErrors, line+err.Error())
			failed++
		} else {
			success++
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"success": success,
		"failed":  failed,
		"skipped": skipped,
		"errors":  lineErrors,
		// Tags created because the file referenced names this instance lacked
		"tagsCreated": tagsCreated,
	})
}
