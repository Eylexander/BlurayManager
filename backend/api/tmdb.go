package api

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"eylexander/bluraymanager/controller"
	"eylexander/bluraymanager/models"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson"
)

const tmdbBaseURL = "https://api.themoviedb.org/3"

// tmdbClient bounds every TMDB call. Without a timeout, a stalled DNS lookup
// or connection hangs the request until the browser gives up.
var tmdbClient = &http.Client{Timeout: 10 * time.Second}

// TMDBStatusError is a non-200 answer from TMDB.
type TMDBStatusError struct{ Status int }

func (e *TMDBStatusError) Error() string { return fmt.Sprintf("TMDB returned status %d", e.Status) }

// TMDBFailure logs why a TMDB call failed and answers 502: the upstream
// service failed, not this server. A rejected API key gets its own error
// since it is a configuration problem the admin can fix.
func TMDBFailure(c *gin.Context, err error) {
	log.Printf("TMDB %s %s: %v", c.Request.Method, c.Request.URL.Path, err)
	var statusErr *TMDBStatusError
	if errors.As(err, &statusErr) && statusErr.Status == http.StatusUnauthorized {
		fail(c, http.StatusBadGateway, controller.ErrTMDBInvalidKey)
		return
	}
	fail(c, http.StatusBadGateway, controller.ErrTMDBFailed)
}

// tmdbMediaType maps the frontend's "series" to TMDB's "tv" and reports
// whether the type is known. The type ends up in TMDB URL paths, so callers
// must reject unknown ones.
func tmdbMediaType(t string) (string, bool) {
	if t == "series" {
		t = "tv"
	}
	return t, t == "movie" || t == "tv"
}

// SearchTMDB handles the search endpoint
func (api *API) SearchTMDB(c *gin.Context) {
	query := c.Query("query")
	year := c.Query("year")
	lang := requestLang(c)

	if c.Query("type") == "" || query == "" {
		fail(c, http.StatusBadRequest, controller.ErrTMDBParamsRequired)
		return
	}
	mediaType, ok := tmdbMediaType(c.Query("type"))
	if !ok {
		fail(c, http.StatusBadRequest, controller.ErrTMDBInvalidType)
		return
	}
	isTVSeries := mediaType == "tv"

	params := url.Values{}
	params.Add("api_key", os.Getenv("TMDB_API_KEY"))
	params.Add("query", query)
	params.Add("language", lang)

	// Add year filter if provided
	if year != "" {
		if isTVSeries {
			params.Add("first_air_date_year", year)
		} else {
			params.Add("year", year)
		}
	}

	reqURL := fmt.Sprintf("%s/search/%s?%s", tmdbBaseURL, mediaType, params.Encode())

	result, err := api.FetchTMDB(c.Request.Context(), reqURL)
	if err != nil {
		TMDBFailure(c, err)
		return
	}

	// Filter results by exact year match if year parameter was provided
	if year != "" {
		if results, ok := result["results"].([]interface{}); ok {
			filteredResults := make([]interface{}, 0)
			for _, item := range results {
				if resultMap, ok := item.(map[string]interface{}); ok {
					// Get release date based on media type
					var releaseDate string
					if isTVSeries {
						if date, ok := resultMap["first_air_date"].(string); ok {
							releaseDate = date
						}
					} else {
						if date, ok := resultMap["release_date"].(string); ok {
							releaseDate = date
						}
					}

					// Extract year from date (format: YYYY-MM-DD)
					if len(releaseDate) >= 4 {
						resultYear := releaseDate[:4]
						if resultYear == year {
							filteredResults = append(filteredResults, item)
						}
					}
				}
			}

			// Only use filtered results if we found matches
			if len(filteredResults) > 0 {
				result["results"] = filteredResults
				result["total_results"] = len(filteredResults)
			}
		}
	}

	c.JSON(http.StatusOK, result)
}

// GetTMDBDetails handles the details endpoint for movies and tv
func (api *API) GetTMDBDetails(c *gin.Context) {
	mediaType, ok := tmdbMediaType(c.Param("type"))
	if !ok {
		fail(c, http.StatusBadRequest, controller.ErrTMDBInvalidType)
		return
	}
	result, err := api.tmdbDetails(c.Request.Context(), mediaType, c.Param("id"), requestLang(c))
	if err != nil {
		TMDBFailure(c, err)
		return
	}
	c.JSON(http.StatusOK, result)
}

// tmdbDetails fetches a movie or show in lang, adds the other language's
// title, overview and genres (see enrichWithLocalization), and flattens the
// director or creator into the result.
func (api *API) tmdbDetails(ctx context.Context, mediaType, id, lang string) (map[string]interface{}, error) {
	apiKey := os.Getenv("TMDB_API_KEY")
	params := url.Values{}
	params.Add("api_key", apiKey)
	params.Add("language", lang)
	if mediaType == "movie" {
		params.Add("append_to_response", "credits")
	}

	result, err := api.FetchTMDB(ctx, fmt.Sprintf("%s/%s/%s?%s", tmdbBaseURL, mediaType, url.PathEscape(id), params.Encode()))
	if err != nil {
		return nil, err
	}
	api.enrichWithLocalization(ctx, result, mediaType, id, lang, apiKey)

	switch mediaType {
	case "movie":
		extractMovieDirector(result)
		delete(result, "credits")
	case "tv":
		extractTVCreator(result)
		result["title"] = displayTitle(result)
	}
	return result, nil
}

// FetchTMDB handles the HTTP GET and JSON decoding
func (api *API) FetchTMDB(ctx context.Context, rawURL string) (map[string]interface{}, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return nil, err
	}
	resp, err := tmdbClient.Do(req)
	if err != nil {
		// url.Error embeds the full URL, which carries the API key.
		var urlErr *url.Error
		if errors.As(err, &urlErr) {
			urlErr.URL, _, _ = strings.Cut(urlErr.URL, "?")
		}
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, &TMDBStatusError{Status: resp.StatusCode}
	}

	var result map[string]interface{}
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return nil, err
	}
	return result, nil
}

// enrichWithLocalization handles the logic for swapping EN/FR data
// A failed fetch of the other language leaves result as it was.
func (api *API) enrichWithLocalization(ctx context.Context, result map[string]interface{}, mediaType, id, currentLang, apiKey string) {

	otherLang := "en-US"
	if currentLang == "en-US" {
		otherLang = "fr-FR"
	}

	params := url.Values{}
	params.Add("api_key", apiKey)
	params.Add("language", otherLang)

	urlLocalized := fmt.Sprintf("%s/%s/%s?%s", tmdbBaseURL, mediaType, url.PathEscape(id), params.Encode())

	localizedResult, err := api.FetchTMDB(ctx, urlLocalized)
	if err != nil {
		return
	}

	frData := make(map[string]interface{})
	var frPoster interface{}

	if otherLang == "fr-FR" {
		// Current is English, we fetched French
		frPoster = localizedResult["poster_path"]
		frData["title"] = displayTitle(localizedResult)
		frData["overview"] = localizedResult["overview"]
		if genres, ok := localizedResult["genres"]; ok {
			frData["genres"] = genres
		}
	} else {
		// Current is French, we fetched English
		frPoster = result["poster_path"]
		frData["title"] = displayTitle(result)
		frData["overview"] = result["overview"]
		frData["genres"] = result["genres"]

		// Overwrite with localized English data
		result["title"] = displayTitle(localizedResult)
		result["poster_path"] = localizedResult["poster_path"]
		result["overview"] = localizedResult["overview"]
		if genres, ok := localizedResult["genres"]; ok {
			result["genres"] = genres
		}
	}

	// French films (and shows) keep their French poster, the one on the case
	if result["original_language"] == "fr" && frPoster != nil {
		result["poster_path"] = frPoster
	}

	result["fr"] = frData
}

// displayTitle is a TMDB result's title in the language it was fetched in:
// "title" for movies, "name" for TV shows.
func displayTitle(result map[string]interface{}) interface{} {
	if title, ok := result["title"]; ok && title != nil {
		return title
	}
	return result["name"]
}

func extractMovieDirector(result map[string]interface{}) {
	creditsRaw, ok := result["credits"].(map[string]interface{})
	if !ok {
		return
	}
	crew, ok := creditsRaw["crew"].([]interface{})
	if !ok {
		return
	}
	for _, member := range crew {
		crewMember, ok := member.(map[string]interface{})
		if !ok {
			continue
		}
		job, okJob := crewMember["job"].(string)
		name, okName := crewMember["name"].(string)
		if okJob && okName && job == "Director" {
			result["director"] = name
			return
		}
	}
}

func extractTVCreator(result map[string]interface{}) {
	createdBy, ok := result["created_by"].([]interface{})
	if !ok || len(createdBy) == 0 {
		return
	}
	creator, ok := createdBy[0].(map[string]interface{})
	if !ok {
		return
	}
	if name, ok := creator["name"].(string); ok {
		result["director"] = name
	}
}

// FindByExternalID finds media by IMDB ID (TMDB's find endpoint) or, with
// ?source=tmdb_id, fetches its details directly.
func (api *API) FindByExternalID(c *gin.Context) {
	externalID := c.Param("external_id")
	lang := requestLang(c)

	if c.Query("source") == "tmdb_id" {
		// A TMDB ID alone doesn't say movie or show; default to movie.
		mediaType, ok := tmdbMediaType(c.DefaultQuery("type", "movie"))
		if !ok {
			fail(c, http.StatusBadRequest, controller.ErrTMDBInvalidType)
			return
		}
		result, err := api.tmdbDetails(c.Request.Context(), mediaType, externalID, lang)
		if err != nil {
			TMDBFailure(c, err)
			return
		}
		result["media_type"] = mediaType
		c.JSON(http.StatusOK, result)
		return
	}

	source := c.DefaultQuery("source", "imdb_id")
	// For IMDB ID, use TMDB's find endpoint
	apiKey := os.Getenv("TMDB_API_KEY")
	params := url.Values{}
	params.Add("api_key", apiKey)
	params.Add("language", lang)
	params.Add("external_source", source)

	reqURL := fmt.Sprintf("%s/find/%s?%s", tmdbBaseURL, url.PathEscape(externalID), params.Encode())

	result, err := api.FetchTMDB(c.Request.Context(), reqURL)
	if err != nil {
		TMDBFailure(c, err)
		return
	}

	// The find endpoint returns movie_results and tv_results arrays
	movieResults, hasMovies := result["movie_results"].([]interface{})
	tvResults, hasTVs := result["tv_results"].([]interface{})

	var foundResult map[string]interface{}
	var mediaType string

	if hasMovies && len(movieResults) > 0 {
		foundResult, _ = movieResults[0].(map[string]interface{})
		mediaType = "movie"
	} else if hasTVs && len(tvResults) > 0 {
		foundResult, _ = tvResults[0].(map[string]interface{})
		mediaType = "tv"
	} else {
		fail(c, http.StatusNotFound, controller.ErrTMDBNoResults)
		return
	}

	if foundResult == nil {
		fail(c, http.StatusNotFound, controller.ErrTMDBNoResults)
		return
	}

	// Add media_type to the result
	foundResult["media_type"] = mediaType

	c.JSON(http.StatusOK, foundResult)
}

// BackfillTitles fills the localized titles of blurays saved before titles
// were stored, so existing collections show French titles too. It runs in the
// background at startup; a bluray TMDB fails on is retried on the next start.
func (api *API) BackfillTitles(ctx context.Context) {
	apiKey := os.Getenv("TMDB_API_KEY")
	if apiKey == "" {
		return
	}

	filter := map[string]interface{}{
		"tmdb_id":      bson.M{"$nin": bson.A{"", nil}},
		"titles.en-US": bson.M{"$exists": false},
	}
	blurays, err := api.ctrl.ListBlurays(ctx, filter, 0, 0)
	if err != nil {
		log.Printf("title backfill: %v", err)
		return
	}

	filled := 0
	for _, b := range blurays {
		mediaType := "movie"
		if b.Type == models.MediaTypeSeries {
			mediaType = "tv"
		}

		var titles models.I18nText
		for _, lang := range []string{"en-US", "fr-FR"} {
			params := url.Values{"api_key": {apiKey}, "language": {lang}}
			result, err := api.FetchTMDB(ctx, fmt.Sprintf("%s/%s/%s?%s", tmdbBaseURL, mediaType, url.PathEscape(b.TMDBID), params.Encode()))
			if err != nil {
				log.Printf("title backfill %q: %v", b.Title, err)
				break
			}
			title, _ := displayTitle(result).(string)
			if lang == "en-US" {
				titles.En = title
			} else {
				titles.Fr = title
			}
		}
		if titles.En == "" || titles.Fr == "" {
			continue
		}

		if err := api.ctrl.SetBlurayTitles(ctx, b.ID, titles); err != nil {
			log.Printf("title backfill %q: %v", b.Title, err)
			continue
		}
		filled++
	}
	if filled > 0 {
		log.Printf("title backfill: added localized titles to %d blurays", filled)
	}
}
