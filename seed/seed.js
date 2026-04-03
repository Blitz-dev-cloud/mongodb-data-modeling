require("dotenv").config();

const { connectDatabase, disconnectDatabase } = require("../config/db");
const User = require("../models/User");
const Post = require("../models/Post");
const CommentBucket = require("../models/CommentBucket");
const CommentOutlier = require("../models/CommentOutlier");

async function clearCollections() {
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    CommentBucket.deleteMany({}),
    CommentOutlier.deleteMany({}),
  ]);
}

function explainSummary(explainResult) {
  const winningPlan =
    explainResult?.queryPlanner?.winningPlan ||
    explainResult?.winningPlan ||
    {};
  const executionStats = explainResult?.executionStats || {};
  return {
    stage:
      winningPlan.stage ||
      winningPlan.inputStage?.stage ||
      winningPlan.queryPlan?.stage ||
      "unknown",
    totalDocsExamined: executionStats.totalDocsExamined,
    totalKeysExamined: executionStats.totalKeysExamined,
    nReturned: executionStats.nReturned,
  };
}

async function runExplainDemo(userId) {
  const buildQuery = () =>
    Post.find({ userId })
      .select("userName content type likeCount createdAt")
      .sort({ createdAt: -1 })
      .limit(5);

  console.log("Query before index optimization");
  const before = await buildQuery().explain("executionStats");
  console.log(JSON.stringify(explainSummary(before), null, 2));

  await Promise.all([
    User.syncIndexes(),
    Post.syncIndexes(),
    CommentBucket.syncIndexes(),
    CommentOutlier.syncIndexes(),
  ]);

  console.log("Applying Index for Optimization");
  const after = await buildQuery().explain("executionStats");
  console.log(JSON.stringify(explainSummary(after), null, 2));
}

async function seedDatabase() {
  await clearCollections();

  console.log("Demonstrating Relational to Document Model");
  console.log("Demonstrating Extended Reference Pattern");
  console.log("Avoiding Unbounded Array Anti-pattern");

  const users = await User.insertMany([
    { name: "Ava", metadata: { role: "creator", region: "NA" } },
    { name: "Noah", metadata: { role: "writer", region: "EU" } },
    { name: "Mia", metadata: { role: "photographer", region: "APAC" } },
    { name: "Liam", metadata: { role: "video", region: "NA" } },
    { name: "Zoe", metadata: { role: "analyst", region: "LATAM" } },
  ]);

  const posts = await Post.insertMany([
    {
      userId: users[0]._id,
      userName: users[0].name,
      content:
        "Building a document model around access patterns keeps reads fast.",
      type: "text",
      tags: ["mongodb", "modeling"],
      metadata: { audience: "devs", format: "thread" },
      likeCount: 18,
    },
    {
      userId: users[1]._id,
      userName: users[1].name,
      content: "Embedding metadata for the hot path avoids extra lookups.",
      type: "image",
      media: {
        url: "https://cdn.example.com/post-2.jpg",
        mimeType: "image/jpeg",
        size: 842112,
      },
      tags: ["extended-reference", "images"],
      metadata: { audience: "architects", format: "card" },
      likeCount: 42,
    },
    {
      userId: users[2]._id,
      userName: users[2].name,
      content:
        "Video posts keep the base document small and the media payload separate.",
      type: "video",
      media: {
        url: "https://cdn.example.com/post-3.mp4",
        mimeType: "video/mp4",
        size: 5822112,
      },
      tags: ["video", "outlier"],
      metadata: { audience: "product", format: "clip" },
      likeCount: 64,
    },
    {
      userId: users[3]._id,
      userName: users[3].name,
      content: "Versioning preserves prior post edits for audit and rollback.",
      type: "text",
      tags: ["versioning"],
      metadata: { audience: "ops", format: "note" },
      likeCount: 25,
    },
    {
      userId: users[4]._id,
      userName: users[4].name,
      content: "Computed counters keep top lists cheap to read.",
      type: "text",
      tags: ["computed", "analytics"],
      metadata: { audience: "analytics", format: "summary" },
      likeCount: 54,
    },
  ]);

  await Promise.all([
    CommentBucket.create({
      postId: posts[0]._id,
      bucketKey: new Date().toISOString().slice(0, 13),
      comments: [
        {
          userId: users[1]._id,
          userName: users[1].name,
          content:
            "This is the exact tradeoff I look for in document modeling.",
          excerpt:
            "This is the exact tradeoff I look for in document modeling.",
          createdAt: new Date(),
        },
        {
          userId: users[2]._id,
          userName: users[2].name,
          content:
            "The query shape should drive the schema, not the other way around.",
          excerpt:
            "The query shape should drive the schema, not the other way around.",
          createdAt: new Date(),
        },
      ],
      commentCount: 2,
    }),
    CommentBucket.create({
      postId: posts[1]._id,
      bucketKey: new Date().toISOString().slice(0, 13),
      comments: [
        {
          userId: users[0]._id,
          userName: users[0].name,
          content:
            "Keeping user_name with the post is a practical extended reference.",
          excerpt:
            "Keeping user_name with the post is a practical extended reference.",
          createdAt: new Date(),
        },
      ],
      commentCount: 1,
    }),
    CommentBucket.create({
      postId: posts[2]._id,
      bucketKey: new Date().toISOString().slice(0, 13),
      comments: [
        {
          userId: users[3]._id,
          userName: users[3].name,
          content:
            "Nice split between the post record and the large media payload.",
          excerpt:
            "Nice split between the post record and the large media payload.",
          createdAt: new Date(),
        },
        {
          userId: users[4]._id,
          userName: users[4].name,
          content: "Bucket pattern keeps the hot set bounded and predictable.",
          excerpt: "Bucket pattern keeps the hot set bounded and predictable.",
          createdAt: new Date(),
        },
      ],
      commentCount: 2,
    }),
  ]);

  await CommentOutlier.create({
    postId: posts[2]._id,
    userId: users[1]._id,
    content:
      "This comment is intentionally very long so the demo can show the outlier pattern. ".repeat(
        30,
      ),
  });

  await User.updateOne({ _id: users[0]._id }, { $set: { postCount: 1 } });
  await User.updateOne({ _id: users[1]._id }, { $set: { postCount: 1 } });
  await User.updateOne({ _id: users[2]._id }, { $set: { postCount: 1 } });
  await User.updateOne({ _id: users[3]._id }, { $set: { postCount: 1 } });
  await User.updateOne({ _id: users[4]._id }, { $set: { postCount: 1 } });

  await runExplainDemo(users[0]._id);

  return {
    users,
    posts,
  };
}

if (require.main === module) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(async () => {
      console.log("Seed complete");
      await disconnectDatabase();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error(error);
      await disconnectDatabase();
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
};
