const mongoose = require("mongoose");

const Post = require("../models/Post");
const User = require("../models/User");

async function createPost(req, res, next) {
  try {
    const user = await User.findById(req.body.userId).lean();

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const post = await Post.create({
      userId: user._id,
      userName: user.name,
      content: req.body.content,
      type: req.body.type || "text",
      media: req.body.media || {},
      tags: req.body.tags || [],
      metadata: req.body.metadata || {},
      likeCount: req.body.likeCount || 0,
    });

    await User.updateOne({ _id: user._id }, { $inc: { postCount: 1 } });

    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
}

async function getPostsByUser(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit || "10", 10), 1),
      50,
    );
    const skip = (page - 1) * limit;
    const projection =
      req.query.fields ||
      "userName content type likeCount tags createdAt version";

    const userObjectId = new mongoose.Types.ObjectId(req.params.userId);

    const [items, total] = await Promise.all([
      Post.find({ userId: userObjectId })
        .select(projection.split(",").join(" "))
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments({ userId: userObjectId }),
    ]);

    res.json({
      page,
      limit,
      total,
      items,
    });
  } catch (error) {
    next(error);
  }
}

async function updatePost(req, res, next) {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    post.versionHistory.push({
      version: post.version,
      content: post.content,
      editedAt: new Date(),
      editedBy: {
        userId: post.userId,
        userName: post.userName,
      },
    });
    post.version += 1;
    post.content = req.body.content || post.content;
    post.type = req.body.type || post.type;
    post.media = req.body.media || post.media;
    post.tags = req.body.tags || post.tags;
    post.metadata = req.body.metadata || post.metadata;

    await post.save();

    res.json(post);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPost,
  getPostsByUser,
  updatePost,
};
