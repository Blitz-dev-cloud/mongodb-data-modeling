require("dotenv").config();

const app = require("./app");
const { connectDatabase, disconnectDatabase } = require("./config/db");

const PORT = process.env.PORT || 3000;

async function start() {
  await connectDatabase();
  const server = app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
