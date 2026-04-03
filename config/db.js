const mongoose = require("mongoose");

const validators = {
  users: {
    bsonType: "object",
    required: ["name", "postCount"],
    properties: {
      name: { bsonType: "string", minLength: 1 },
      postCount: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
      metadata: { bsonType: ["object", "null"] },
    },
  },
  posts: {
    bsonType: "object",
    required: ["userId", "userName", "content", "type", "likeCount", "version"],
    properties: {
      userId: { bsonType: "objectId" },
      userName: { bsonType: "string", minLength: 1 },
      content: { bsonType: "string", minLength: 1 },
      type: { enum: ["text", "image", "video"] },
      likeCount: { bsonType: ["int", "long", "double", "decimal"], minimum: 0 },
      tags: { bsonType: ["array", "null"], items: { bsonType: "string" } },
      metadata: { bsonType: ["object", "null"] },
      version: { bsonType: ["int", "long", "double", "decimal"], minimum: 1 },
      versionHistory: {
        bsonType: ["array", "null"],
        items: {
          bsonType: "object",
          required: ["version", "content", "editedAt"],
          properties: {
            version: {
              bsonType: ["int", "long", "double", "decimal"],
              minimum: 1,
            },
            content: { bsonType: "string" },
            editedAt: { bsonType: "date" },
            editedBy: {
              bsonType: ["object", "null"],
              properties: {
                userId: { bsonType: ["objectId", "null"] },
                userName: { bsonType: ["string", "null"] },
              },
            },
          },
        },
      },
    },
  },
  comments: {
    bsonType: "object",
    required: ["postId", "bucketKey", "isClosed", "comments", "commentCount"],
    properties: {
      postId: { bsonType: "objectId" },
      bucketKey: { bsonType: "string", minLength: 1 },
      isClosed: { bsonType: "bool" },
      commentCount: {
        bsonType: ["int", "long", "double", "decimal"],
        minimum: 0,
      },
      comments: {
        bsonType: "array",
        items: {
          bsonType: "object",
          required: ["userId", "userName", "content", "excerpt"],
          properties: {
            userId: { bsonType: "objectId" },
            userName: { bsonType: "string", minLength: 1 },
            content: { bsonType: "string", minLength: 1 },
            excerpt: { bsonType: "string", minLength: 1 },
            isOutlier: { bsonType: ["bool", "null"] },
            outlierId: { bsonType: ["objectId", "null"] },
            createdAt: { bsonType: ["date", "null"] },
          },
        },
      },
    },
  },
  commentOutliers: {
    bsonType: "object",
    required: ["postId", "userId", "content"],
    properties: {
      postId: { bsonType: "objectId" },
      userId: { bsonType: "objectId" },
      content: { bsonType: "string", minLength: 1 },
      createdAt: { bsonType: ["date", "null"] },
    },
  },
};

async function ensureCollectionValidator(collectionName, schema) {
  const db = mongoose.connection.db;
  const validator = { $jsonSchema: schema };
  const collection = await db
    .listCollections({ name: collectionName }, { nameOnly: true })
    .toArray();

  if (collection.length === 0) {
    await db.createCollection(collectionName, {
      validator,
      validationLevel: "strict",
      validationAction: "error",
    });
    return;
  }

  await db.command({
    collMod: collectionName,
    validator,
    validationLevel: "strict",
    validationAction: "error",
  });
}

function isCollModPermissionError(error) {
  if (!error) {
    return false;
  }

  const message = (error.message || "").toLowerCase();
  const codeName = (error.codeName || "").toLowerCase();
  return (
    message.includes("not allowed to do action [collmod]") ||
    codeName === "atlaserror" ||
    error.code === 8000 ||
    error.code === 13
  );
}

async function applySchemaValidation() {
  const mode = (
    process.env.DB_SCHEMA_VALIDATION_MODE || "best-effort"
  ).toLowerCase();
  if (mode === "off") {
    console.log(
      "Database schema validation skipped (DB_SCHEMA_VALIDATION_MODE=off)",
    );
    return;
  }

  for (const [collectionName, schema] of Object.entries(validators)) {
    try {
      await ensureCollectionValidator(collectionName, schema);
    } catch (error) {
      const strictMode = mode === "strict";
      if (isCollModPermissionError(error) && !strictMode) {
        console.warn(
          `Skipping DB validator update for ${collectionName}: ${error.message}`,
        );
        continue;
      }
      throw error;
    }
  }
}

async function connectDatabase() {
  const uri =
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/data-modeling-demo";

  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || undefined,
    family: 4,
    serverSelectionTimeoutMS: 15000,
  });

  await applySchemaValidation();

  return mongoose.connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
