const mongoose = require("mongoose");

const CommentBucket = require("../models/CommentBucket");
const Post = require("../models/Post");
const User = require("../models/User");

async function getUserStats(req, res, next) {
  try {
    const pipeline = [
      {
        $lookup: {
          from: "posts",
          localField: "_id",
          foreignField: "userId",
          as: "posts",
        },
      },
      {
        $addFields: {
          totalLikes: { $sum: "$posts.likeCount" },
          totalPosts: { $size: "$posts" },
        },
      },
      {
        $project: {
          name: 1,
          postCount: 1,
          totalPosts: 1,
          totalLikes: 1,
        },
      },
      { $sort: { totalLikes: -1, totalPosts: -1 } },
    ];

    const items = await User.aggregate(pipeline);
    res.json({ items });
  } catch (error) {
    next(error);
  }
}

async function getTopPosts(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      50,
    );
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      Post.find()
        .select("userName content type likeCount tags createdAt")
        .sort({ likeCount: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(),
    ]);

    res.json({ page, limit, total, items });
  } catch (error) {
    next(error);
  }
}

async function getCommentsPerPost(req, res, next) {
  try {
    const postId = req.params.postId
      ? new mongoose.Types.ObjectId(req.params.postId)
      : null;

    const pipeline = [
      { $unwind: "$comments" },
      {
        $group: {
          _id: "$postId",
          commentCount: { $sum: 1 },
        },
      },
      {
        $sort: { commentCount: -1 },
      },
    ];

    if (postId) {
      pipeline.unshift({ $match: { postId } });
    }

    const items = await CommentBucket.aggregate(pipeline);
    res.json({ items });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUserStats,
  getTopPosts,
  getCommentsPerPost,
};
