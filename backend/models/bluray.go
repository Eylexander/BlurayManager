package models

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

// MediaType defines the type of bluray media
type MediaType string

const (
	MediaTypeMovie  MediaType = "movie"
	MediaTypeSeries MediaType = "series"
)

// I18nText represents text in multiple languages
type I18nText struct {
	En string `bson:"en-US,omitempty" json:"en-US,omitempty"`
	Fr string `bson:"fr-FR,omitempty" json:"fr-FR,omitempty"`
}

type I18nTextArray struct {
	En []string `bson:"en-US,omitempty" json:"en-US,omitempty"`
	Fr []string `bson:"fr-FR,omitempty" json:"fr-FR,omitempty"`
}

// Bluray represents a physical bluray in the collection
type Bluray struct {
	ID    primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Title string             `bson:"title" json:"title" binding:"required"` // original title
	Type  MediaType          `bson:"type" json:"type" binding:"required"`
	// Titles holds the localized titles shown in the UI, falling back to Title.
	Titles I18nText `bson:"titles,omitempty" json:"titles,omitempty"`

	// For movies
	ReleaseYear int    `bson:"release_year,omitempty" json:"release_year,omitempty"`
	Director    string `bson:"director,omitempty" json:"director,omitempty"`
	Runtime     int    `bson:"runtime,omitempty" json:"runtime,omitempty"` // in minutes

	// For series
	Seasons       []Season `bson:"seasons,omitempty" json:"seasons,omitempty"`
	TotalEpisodes int      `bson:"total_episodes,omitempty" json:"total_episodes,omitempty"`

	// Common fields
	Description   I18nText      `bson:"description" json:"description"`
	Genre         I18nTextArray `bson:"genre" json:"genre"`
	CoverImageURL string        `bson:"cover_image_url" json:"cover_image_url"`
	BackdropURL   string        `bson:"backdrop_url" json:"backdrop_url"`
	PurchasePrice float64       `bson:"purchase_price" json:"purchase_price"`
	PurchaseDate  time.Time     `bson:"purchase_date" json:"purchase_date"`
	Tags          []string      `bson:"tags" json:"tags"`
	Rating        float64       `bson:"rating" json:"rating"` // Personal rating

	// External IDs
	TMDBID string `bson:"tmdb_id,omitempty" json:"tmdb_id,omitempty"`

	// Metadata
	AddedBy   primitive.ObjectID `bson:"added_by" json:"added_by"`
	CreatedAt time.Time          `bson:"created_at" json:"created_at"`
	UpdatedAt time.Time          `bson:"updated_at" json:"updated_at"`
}

// SeasonEpisodeCount sums the episode counts of the bluray's seasons
func (b *Bluray) SeasonEpisodeCount() int {
	total := 0
	for _, s := range b.Seasons {
		total += s.EpisodeCount
	}
	return total
}

// SimplifiedBluray is a simplified version of Bluray for listings
type SimplifiedBluray struct {
	ID    primitive.ObjectID `bson:"_id,omitempty" json:"id"`
	Title string             `bson:"title" json:"title" binding:"required"` // original title
	Type  MediaType          `bson:"type" json:"type" binding:"required"`
	// Titles holds the localized titles shown in the UI, falling back to Title.
	Titles I18nText `bson:"titles,omitempty" json:"titles,omitempty"`

	// For movies
	ReleaseYear int    `bson:"release_year,omitempty" json:"release_year,omitempty"`
	Director    string `bson:"director,omitempty" json:"director,omitempty"`

	// For series
	Seasons       []Season `bson:"seasons,omitempty" json:"seasons,omitempty"`
	TotalEpisodes int      `bson:"total_episodes,omitempty" json:"total_episodes,omitempty"`

	// Common fields
	Genre         I18nTextArray `bson:"genre" json:"genre"`
	CoverImageURL string        `bson:"cover_image_url" json:"cover_image_url"`
	BackdropURL   string        `bson:"backdrop_url" json:"backdrop_url"`
	Rating        float64       `bson:"rating" json:"rating"`
	Tags          []string      `bson:"tags" json:"tags"`
}

// Season represents a season in a series
type Season struct {
	Number       int `bson:"number" json:"number"`
	EpisodeCount int `bson:"episode_count" json:"episode_count"`
	Year         int `bson:"year,omitempty" json:"year,omitempty"`
}
