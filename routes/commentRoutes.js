const express = require("express");

const {
  createComment,
  getCommentsByPost,
} = require("../controllers/commentController");

const router = express.Router();

router.post("/", createComment);
router.get("/:postId", getCommentsByPost);

module.exports = router;
