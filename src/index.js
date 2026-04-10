import mongoose from 'mongoose';
import { config } from './config/index.js';
import app from './app.js';

const start = async () => {
  try {
    await mongoose.connect(config.mongo.uri);
    console.log('[db] Conectado a MongoDB Atlas');

    app.listen(config.port, () => {
      console.log(`[server] Escuchando en http://localhost:${config.port}`);
      console.log(`[docs]   Swagger UI en http://localhost:${config.port}/api-docs`);
    });
  } catch (err) {
    console.error('[server] Error al iniciar:', err.message);
    process.exit(1);
  }
};

start();
