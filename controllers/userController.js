const User = require("../models/User");

async function createUser(req, res, next) {
  try {
    const user = await User.create({
      name: req.body.name,
      metadata: req.body.metadata || {},
    });

    res.status(201).json({
      id: user._id,
      name: user.name,
      postCount: user.postCount,
      metadata: user.metadata,
    });
  } catch (error) {
    next(error);
  }
}

async function getUserById(req, res, next) {
  try {
    const fields = (req.query.fields || "name,postCount,metadata")
      .split(",")
      .join(" ");
    const user = await User.findById(req.params.id).select(fields).lean();

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createUser,
  getUserById,
};
