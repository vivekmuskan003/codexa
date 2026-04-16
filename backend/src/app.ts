import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import { generalRateLimit } from './middleware/rateLimit.middleware';
import { errorMiddleware } from './middleware/error.middleware';
import routes from './routes/index';
import { logger } from './utils/logger';

const app = express();

// Security headers
app.use(helmet());

// CORS — allow localhost + configured APP_URL
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed =
        origin === (process.env.APP_URL || 'http://localhost:3000') ||
        origin === 'http://localhost:3000' ||
        origin === 'http://localhost:4000';
      callback(null, allowed);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-token'],
  })
);

// Body parsing (webhook route needs raw body — handled in billing routes)
app.use((req, res, next) => {
  if (req.originalUrl === '/api/billing/webhook/stripe') {
    next();
  } else {
    express.json({ limit: '2mb' })(req, res, next);
  }
});
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// Security middleware
app.use(mongoSanitize());
app.use(hpp());

// General rate limit
app.use(generalRateLimit);

// Trust proxy (for Railway/Vercel)
app.set('trust proxy', 1);

// Routes
app.use('/api', routes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'not_found', message: `Route ${req.method} ${req.path} not found` });
});

// Error handler
app.use(errorMiddleware);

logger.info('Express app configured');

export default app;
