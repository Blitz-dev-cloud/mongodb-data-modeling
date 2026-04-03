const express = require("express");

const {
  createPost,
  getPostsByUser,
  updatePost,
} = require("../controllers/postController");

const router = express.Router();

router.post("/", createPost);
router.get("/:userId", getPostsByUser);
router.put("/:id", updatePost);

module.exports = router;
