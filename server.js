import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import {connectDB} from './config/db.js';
import {errorHandler, notFound} from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import admissionRoutes from './routes/admissionRoutes.js';
import authRoutes from './routes/authRoutes.js';
import courseRoutes from './routes/courseRoutes.js';
import galleryRoutes from './routes/galleryRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import programRoutes from './routes/programRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';

const app = express();
const PORT = Number(process.env.PORT) || 5001;

// Enable CORS for frontend clients
app.use(
  cors({
    origin: '*',
    credentials: true,
  })
);

// Body parser
app.use(express.json({limit: '20mb'}));
app.use(express.urlencoded({extended: true, limit: '20mb'}));

// Connect to MongoDB
connectDB();

// API Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    academy: 'Vision Academy – NEET, JEE & KCET Coaching',
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/programs', programRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/admission', admissionRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/payments', paymentRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Vision Academy Backend] Running on http://0.0.0.0:${PORT}`);
});

export default app;
