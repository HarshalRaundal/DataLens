import dotenv from "dotenv";
import http from 'http';
import app from "./app";
import { connectDatabase, disconnectDatabase } from "./config/db";
//Load environment variables only
dotenv.config();

// 1. Process Event Handlers (Catch synchronous/asynchronous crashes outside Express)
process.on('uncaughtException', (err: Error) => {
    console.error('UNCAUGHT EXCEPTION! Shutting down...', err);
    process.exit(1); // Shutdown immediately to prevent corrupted state;
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/datalens';

let server: http.Server;

const startServer = async () => {
    //connect to DB
    await connectDatabase(MONGO_URI);

    //start server
    server = app.listen(PORT, () => {
        console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
    // Handle Promise Rejections (e.g. unhandled database issues during runtime)
    process.on('unhandledRejection', (reason: any) => {
        console.error('UNHANDLED REJECTION! Shutting down...', reason);
        gracefulShutdown('UNHANDLED_REJECTION');
    })
    // Signal interrupts
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    /**SIGTERM — the standard "please terminate" signal, sent by process managers, Docker (docker stop), 
     * Kubernetes (before killing a pod), PM2, systemd, etc. It's a polite request to shut down. */

    process.on('SIGINT', () => gracefulShutdown('SIGINT')); //sent when you press Ctrl+C in a terminal running the process.

}

// 2. Graceful Shutdown Implementation
const gracefulShutdown = (signal: string) => {
    console.warn(`Received ${signal}. Starting graceful shutdown...`);

    const SHUTDOWN_TIMEOUT_MS = Number(process.env.SHUTDOWN_TIMEOUT_MS) || 10000;
    // Force shutdown if cleanup takes too long (timeout safety)
    const forceExitTimer = setTimeout(() => {
        console.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    // Stop accepting new connections
    server.close(async (err) => {
        clearTimeout(forceExitTimer); // cancel the force-exit timer — cleanup finished in time
        if (err) {
            console.error('Error during HTTP server shutdown:', err);
            process.exit(1);
        }
        console.log('HTTP server closed. No longer accepting requests.');
        // Disconnect DB
        await disconnectDatabase();

        // Additional cleanups (e.g., closing redis/rabbitmq clients) can go here.
        console.log('Graceful shutdown finished. Exiting process.');
        process.exit(0);
    });
};

startServer();