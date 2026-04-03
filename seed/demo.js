require("dotenv").config();

const app = require("../app");
const { connectDatabase, disconnectDatabase } = require("../config/db");
const { seedDatabase } = require("./seed");

const PORT = process.env.PORT || 3000;

async function startDemo() {
  await connectDatabase();
  await seedDatabase();

  const server = app.listen(PORT, () => {
    console.log(`Demo server listening on port ${PORT}`);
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

startDemo().catch(async (error) => {
  console.error(error);
  await disconnectDatabase();
  process.exit(1);
});
