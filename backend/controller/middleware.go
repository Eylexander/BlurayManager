package controller

import (
	"errors"
	"eylexander/bluraymanager/datastore"
	"eylexander/bluraymanager/models"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

// AuthMiddleware validates the JWT and loads the caller into the context
// (see CurrentUser). The user is re-read from the database on every request:
// a token lives for 24h, and a role change or account deletion must apply
// immediately rather than when the token expires.
func (c *Controller) AuthMiddleware() gin.HandlerFunc {
	return func(ctx *gin.Context) {
		authHeader := ctx.GetHeader("Authorization")
		if authHeader == "" {
			Fail(ctx, http.StatusUnauthorized, ErrAuthHeaderRequired)
			return
		}
		tokenString, ok := strings.CutPrefix(authHeader, "Bearer ")
		if !ok {
			Fail(ctx, http.StatusUnauthorized, ErrInvalidAuthHeader)
			return
		}

		claims, err := c.ValidateToken(tokenString)
		if err != nil {
			Fail(ctx, http.StatusUnauthorized, ErrInvalidToken)
			return
		}
		userID, err := primitive.ObjectIDFromHex(claims.UserID)
		if err != nil {
			Fail(ctx, http.StatusUnauthorized, ErrInvalidToken)
			return
		}
		user, err := c.ds.GetUserByID(ctx.Request.Context(), userID)
		if errors.Is(err, datastore.ErrUserNotFound) {
			Fail(ctx, http.StatusUnauthorized, ErrInvalidToken)
			return
		}
		if err != nil {
			Fail(ctx, http.StatusInternalServerError, err)
			return
		}

		ctx.Set("user", user)
		ctx.Next()
	}
}

// RequireRole only lets callers with one of the given roles through.
func (c *Controller) RequireRole(allowedRoles ...models.UserRole) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		if !slices.Contains(allowedRoles, CurrentUser(ctx).Role) {
			Fail(ctx, http.StatusForbidden, ErrForbidden)
			return
		}
		ctx.Next()
	}
}

// DenyRole rejects callers with any of the given roles. Used to keep the
// shared guest account from changing its own credentials, which would lock
// everyone else out of guest access.
func (c *Controller) DenyRole(deniedRoles ...models.UserRole) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		if slices.Contains(deniedRoles, CurrentUser(ctx).Role) {
			Fail(ctx, http.StatusForbidden, ErrForbidden)
			return
		}
		ctx.Next()
	}
}

// CORSMiddleware handles CORS. With no allowed origins configured every
// origin is accepted, which is safe because auth travels in the
// Authorization header rather than in cookies. In production the frontend
// and API share one origin behind the reverse proxy, so CORS never applies.
func (c *Controller) CORSMiddleware(allowedOrigins []string) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		header := ctx.Writer.Header()
		if len(allowedOrigins) == 0 {
			header.Set("Access-Control-Allow-Origin", "*")
		} else {
			header.Add("Vary", "Origin")
			if origin := ctx.GetHeader("Origin"); slices.Contains(allowedOrigins, origin) {
				header.Set("Access-Control-Allow-Origin", origin)
			}
		}
		header.Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, Accept-Language, Authorization, accept, origin, Cache-Control, X-Requested-With")
		header.Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE, PATCH")

		if ctx.Request.Method == http.MethodOptions {
			ctx.AbortWithStatus(http.StatusNoContent)
			return
		}

		ctx.Next()
	}
}

// SecurityHeaders sets baseline hardening headers on every response.
func SecurityHeaders() gin.HandlerFunc {
	return func(ctx *gin.Context) {
		header := ctx.Writer.Header()
		header.Set("X-Content-Type-Options", "nosniff")
		header.Set("X-Frame-Options", "DENY")
		header.Set("Referrer-Policy", "strict-origin-when-cross-origin")
		ctx.Next()
	}
}

// MaxBodySize rejects request bodies larger than the given number of bytes.
func MaxBodySize(limit int64) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		ctx.Request.Body = http.MaxBytesReader(ctx.Writer, ctx.Request.Body, limit)
		ctx.Next()
	}
}

// RateLimiter caps requests per client IP within a fixed window. It is
// in-memory and per-instance, which is enough for a single-replica deployment.
type RateLimiter struct {
	mu       sync.Mutex
	max      int
	window   time.Duration
	visitors map[string]*visitor
}

type visitor struct {
	count   int
	resetAt time.Time
}

func NewRateLimiter(maxRequests int, window time.Duration) *RateLimiter {
	return &RateLimiter{max: maxRequests, window: window, visitors: map[string]*visitor{}}
}

// Allow records a request from ip at now and reports whether it is within the limit.
func (rl *RateLimiter) Allow(ip string, now time.Time) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	v, ok := rl.visitors[ip]
	if !ok || now.After(v.resetAt) {
		// Sweep expired entries on insert so the map can't grow without bound.
		for key, old := range rl.visitors {
			if now.After(old.resetAt) {
				delete(rl.visitors, key)
			}
		}
		v = &visitor{resetAt: now.Add(rl.window)}
		rl.visitors[ip] = v
	}
	v.count++
	return v.count <= rl.max
}

// Size is the number of clients currently tracked.
func (rl *RateLimiter) Size() int {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	return len(rl.visitors)
}

func (c *Controller) RateLimit(rl *RateLimiter) gin.HandlerFunc {
	return func(ctx *gin.Context) {
		if !rl.Allow(ctx.ClientIP(), time.Now()) {
			Fail(ctx, http.StatusTooManyRequests, ErrTooManyRequests)
			return
		}
		ctx.Next()
	}
}
