const mongoose = require("mongoose");

const CommentBucket = require("../models/CommentBucket");
const CommentOutlier = require("../models/CommentOutlier");
const Post = require("../models/Post");
const User = require("../models/User");

const BUCKET_SIZE = 20;
const OUTLIER_THRESHOLD = 1000;

async function createComment(req, res, next) {
  try {
    const [post, user] = await Promise.all([
      Post.findById(req.body.postId).lean(),
      User.findById(req.body.userId).lean(),
    ]);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isOutlier = req.body.content.length > OUTLIER_THRESHOLD;
    const excerpt = isOutlier
      ? `${req.body.content.slice(0, 180)}...`
      : req.body.content;

    let outlierId;
    if (isOutlier) {
      const outlier = await CommentOutlier.create({
        postId: post._id,
        userId: user._id,
        content: req.body.content,
      });
      outlierId = outlier._id;
    }

    const bucketKey = new Date().toISOString().slice(0, 13);
    const existingBucket = await CommentBucket.findOne({
      postId: post._id,
      bucketKey,
      isClosed: false,
      $expr: { $lt: ["$commentCount", BUCKET_SIZE] },
    });

    const commentDocument = {
      userId: user._id,
      userName: user.name,
      content: req.body.content,
      excerpt,
      isOutlier,
      outlierId,
      createdAt: new Date(),
    };

    let bucket;
    if (existingBucket) {
      existingBucket.comments.push(commentDocument);
      existingBucket.commentCount = existingBucket.comments.length;
      if (existingBucket.commentCount >= BUCKET_SIZE) {
        existingBucket.isClosed = true;
      }
      bucket = await existingBucket.save();
    } else {
      bucket = await CommentBucket.create({
        postId: post._id,
        bucketKey,
        comments: [commentDocument],
        commentCount: 1,
        isClosed: false,
      });
    }

    res.status(201).json({
      bucketId: bucket._id,
      postId: bucket.postId,
      comment: commentDocument,
    });
  } catch (error) {
    next(error);
  }
}

async function getCommentsByPost(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      50,
    );
    const skip = (page - 1) * limit;

    const postId = new mongoose.Types.ObjectId(req.params.postId);

    const pipeline = [
      { $match: { postId } },
      { $unwind: "$comments" },
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: ["$$ROOT", "$comments"],
          },
        },
      },
      {
        $project: {
          comments: 0,
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          total: [{ $count: "value" }],
        },
      },
    ];

    const [result] = await CommentBucket.aggregate(pipeline);
    const total = result.total[0] ? result.total[0].value : 0;

    res.json({
      page,
      limit,
      total,
      items: result.items,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createComment,
  getCommentsByPost,
};
