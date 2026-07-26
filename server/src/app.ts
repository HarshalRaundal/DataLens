import express, { Application } from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import cors from 'cors';

const app: Application = express();

//1. Security Middleware
app.use(helmet()); // Sets HTTP response headers to secure the app

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',').filter(Boolean) ?? ['http://localhost:3000'];

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));

// 2. Request parsing & logging
app.use(express.json({ limit: '10mb' })); // Limit body payload size
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
// 3. Health Check endpoint (Vital for container orchestration e.g., Kubernetes, AWS ECS)
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
// 4. API Routes (Placeholder for your routers)
// app.use('/api/v1', apiRouter);
// 5. Global Error Handler Middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
});

export default app;