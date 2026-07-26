import mongoose from "mongoose";

// A helper logger interface is used here. In production, swap console for a library like Winston or Pino.
export const connectDatabase = async (uri: string): Promise<void> => {
    try {
        //Prevent multiple connections
        if (mongoose.connection.readyState >= 1) return;

        mongoose.connection.on('connecting', () => {
            console.log('Connected to MongoDB...');
        });

        mongoose.connection.on('connected', () => {
            console.log('MongoDB connected successfully.');
        });

        mongoose.connection.on('error', (err) => {
            console.error(`MongoDB connection error: ${err.message}`);
        });

        mongoose.connection.on('disconnect', () => {
            console.warn('MongoDB disconnected. Reconnecting...');
        });

        await mongoose.connect(uri, {
            autoIndex: true //Auto-build indexes in dev; disable in large production databases for performance
        });
    } catch (error) {
        console.error('Failed to establish initial MongoDB connection:', error);
        process.exit(1); // Fatal configuration error
    }
}

export const disconnectDatabase = async (): Promise<void> => {
    if (mongoose.connection.readyState === 0) return;
    try {
        await mongoose.disconnect();
        console.log('MongoDB connection closed successfully.');
    } catch (error) {
        console.error('Error closing MongoDB connection:', error);

    }
}