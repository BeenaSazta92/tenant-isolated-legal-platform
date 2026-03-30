import { ConfigService } from '@nestjs/config';

export default () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      `MONGO_URI is not set in environment variables !`,
    );
  }

  return {
    database: {
      uri: mongoUri,
    },
  };
};