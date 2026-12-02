package datastore

import (
	"context"
	"errors"
	"eylexander/bluraymanager/models"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
)

func (ds *MongoDatastore) CreateTag(ctx context.Context, tag *models.Tag) error {
	tag.ID = primitive.NewObjectID()
	tag.CreatedAt = time.Now()
	tag.UpdatedAt = time.Now()
	_, err := ds.tags.InsertOne(ctx, tag)
	return err
}

func (ds *MongoDatastore) GetTagByID(ctx context.Context, id primitive.ObjectID) (*models.Tag, error) {
	var tag models.Tag
	err := ds.tags.FindOne(ctx, bson.M{"_id": id}).Decode(&tag)
	if err == mongo.ErrNoDocuments {
		return nil, errors.New("tag not found")
	}
	return &tag, err
}

func (ds *MongoDatastore) GetTagByName(ctx context.Context, name string) (*models.Tag, error) {
	var tag models.Tag
	err := ds.tags.FindOne(ctx, bson.M{"name": name}).Decode(&tag)
	if err == mongo.ErrNoDocuments {
		return nil, errors.New("tag not found")
	}
	return &tag, err
}

func (ds *MongoDatastore) UpdateTag(ctx context.Context, tag *models.Tag) error {
	tag.UpdatedAt = time.Now()
	// Only $set the editable fields so created_at / created_by are preserved
	_, err := ds.tags.UpdateOne(ctx, bson.M{"_id": tag.ID}, bson.M{"$set": bson.M{
		"name":        tag.Name,
		"color":       tag.Color,
		"description": tag.Description,
		"updated_at":  tag.UpdatedAt,
	}})
	return err
}

// DeleteTag removes the tag and detaches it from every bluray that had it.
func (ds *MongoDatastore) DeleteTag(ctx context.Context, id primitive.ObjectID) error {
	if _, err := ds.tags.DeleteOne(ctx, bson.M{"_id": id}); err != nil {
		return err
	}
	_, err := ds.blurays.UpdateMany(ctx, bson.M{"tags": id.Hex()}, bson.M{"$pull": bson.M{"tags": id.Hex()}})
	return err
}

func (ds *MongoDatastore) ListTags(ctx context.Context) ([]*models.Tag, error) {
	cursor, err := ds.tags.Find(ctx, bson.M{})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	var tags []*models.Tag
	if err := cursor.All(ctx, &tags); err != nil {
		return nil, err
	}
	return tags, nil
}

// SearchTagsByName returns tags whose name contains name (case-insensitive, literal match)
func (ds *MongoDatastore) SearchTagsByName(ctx context.Context, name string) ([]*models.Tag, error) {
	regexPattern := bson.M{"$regex": ContainsPattern(name)}
	cursor, err := ds.tags.Find(ctx, bson.M{"name": regexPattern})
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)
	var tags []*models.Tag
	if err := cursor.All(ctx, &tags); err != nil {
		return nil, err
	}
	return tags, nil
}
