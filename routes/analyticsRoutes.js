const express = require("express");

const {
  getUserStats,
  getTopPosts,
  getCommentsPerPost,
} = require("../controllers/analyticsController");

const router = express.Router();

router.get("/user-stats", getUserStats);
router.get("/top-posts", getTopPosts);
router.get("/comments-per-post/:postId?", getCommentsPerPost);

module.exports = router;
