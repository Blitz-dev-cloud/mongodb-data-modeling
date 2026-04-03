const mongoose = require("mongoose");

const versionSchema = new mongoose.Schema(
  {
    version: Number,
    content: String,
    editedAt: Date,
    editedBy: {
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      userName: String,
    },
  },
  {
    _id: false,
  },
);

const postSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["text", "image", "video"],
      default: "text",
    },
    media: {
      url: String,
      mimeType: String,
      size: Number,
    },
    likeCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tags: {
      type: [String],
      default: [],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    versionHistory: {
      type: [versionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    autoIndex: false,
    collection: "posts",
  },
);

postSchema.index({ userId: 1, createdAt: -1 });
postSchema.index({ userId: 1, createdAt: -1, type: 1 });
postSchema.index({ likeCount: -1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
