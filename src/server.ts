import app from './app';
import { connectDB } from './config/db';
import { ENV } from './config/env';
import { validateEmailConfig } from './config/email';

const startServer = async () => {
  try {
    // Validate email configuration (throws in production if incomplete)
    validateEmailConfig();

    // Connect to database
    await connectDB();

    // Start Express Server
    app.listen(ENV.PORT, () => {
      console.log(`🚀 Server running in ${ENV.NODE_ENV} mode on port ${ENV.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
