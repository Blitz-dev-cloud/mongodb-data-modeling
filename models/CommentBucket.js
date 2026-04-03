const mongoose = require("mongoose");

const commentItemSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  userName: {
    type: String,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  excerpt: {
    type: String,
    required: true,
  },
  isOutlier: {
    type: Boolean,
    default: false,
  },
  outlierId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CommentOutlier",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const commentBucketSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true,
    },
    bucketKey: {
      type: String,
      required: true,
    },
    isClosed: {
      type: Boolean,
      default: false,
    },
    comments: {
      type: [commentItemSchema],
      default: [],
    },
    commentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    autoIndex: false,
    collection: "comments",
  },
);

commentBucketSchema.index({ postId: 1, bucketKey: 1 }, { unique: true });
commentBucketSchema.index({ postId: 1, createdAt: -1 });

module.exports = mongoose.model("CommentBucket", commentBucketSchema);
