const app = require('./app');
const { getEnv } = require('./config/env');
const prisma = require('./config/db');

async function bootstrap() {
  // Verify DB connection before accepting traffic
  await prisma.$connect();
  console.log('✅ Database connected');

  const { PORT } = getEnv();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 ParkFlow API running on port ${PORT} [${process.env.NODE_ENV}]`);
  });

  // ─── Graceful Shutdown ──────────────────────────────────────────────────────
  async function shutdown(signal) {
    console.log(`\n${signal} received — shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log('Database disconnected. Server closed.');
      process.exit(0);
    });
    // Force exit after 10s if graceful shutdown hangs
    setTimeout(() => process.exit(1), 10_000);
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Unhandled rejections — log and exit (let process supervisor restart)
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection:', reason);
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
