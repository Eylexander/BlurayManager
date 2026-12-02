package datastore

import (
	"context"
	"errors"
	"eylexander/bluraymanager/models"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

var errResetTokenInvalid = errors.New("invalid or expired reset token")

func (ds *MongoDatastore) CreatePasswordResetToken(ctx context.Context, userID, token string, expiresAt time.Time) error {
	_, err := ds.resetTokens.InsertOne(ctx, models.PasswordResetToken{
		ID:        primitive.NewObjectID(),
		UserID:    userID,
		Token:     token,
		ExpiresAt: expiresAt,
		CreatedAt: time.Now(),
	})
	return err
}

// VerifyPasswordResetToken returns the user ID an unexpired token belongs to.
// Expired tokens are also purged by the TTL index on expires_at, but that
// sweep runs only once a minute, so expiry is checked here too.
func (ds *MongoDatastore) VerifyPasswordResetToken(ctx context.Context, token string) (string, error) {
	var resetToken models.PasswordResetToken
	err := ds.resetTokens.FindOne(ctx, bson.M{"token": token, "expires_at": bson.M{"$gt": time.Now()}}).Decode(&resetToken)
	if err != nil {
		return "", errResetTokenInvalid
	}
	return resetToken.UserID, nil
}

func (ds *MongoDatastore) DeletePasswordResetToken(ctx context.Context, token string) error {
	_, err := ds.resetTokens.DeleteOne(ctx, bson.M{"token": token})
	return err
}
