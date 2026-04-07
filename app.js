import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { engine } from 'express-handlebars';
import { fileURLToPath } from 'url';
import path from 'path';

import connectDB from './src/config/db.js';
import productsRouter from './src/routes/products.router.js';
import cartsRouter from './src/routes/carts.router.js';
import viewsRouter from './src/routes/views.router.js';
import Product from './src/models/Product.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = process.env.PORT || 8080;

// ── Conectar a MongoDB ────────────────────────────────────────────────────────
await connectDB();

// ── Handlebars ────────────────────────────────────────────────────────────────
app.engine('handlebars', engine({
  helpers: {
    eq: (a, b) => a === b,
    gt: (a, b) => a > b,
    multiply: (a, b) => (a * b).toLocaleString('es-AR'),
    json: (val) => JSON.stringify(val)
  }
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'src/views'));

// ── Middlewares ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'src/public')));

// Pasar io a los routers
app.set('io', io);

// ── Rutas ──────────────────────────────────────────────────────────────────────
app.use('/', viewsRouter);
app.use('/api/products', productsRouter);
app.use('/api/carts', cartsRouter);

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use('*', (req, res) => {
  res.status(404).json({ status: 'error', message: 'Ruta no encontrada' });
});

// ── Manejo global de errores ───────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);
  res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
});

// ── Socket.io ─────────────────────────────────────────────────────────────────
io.on('connection', async (socket) => {
  console.log(`🔌 Cliente conectado: ${socket.id}`);

  // Enviar productos actuales al conectarse
  const products = await Product.find().lean();
  socket.emit('updateProducts', products);

  socket.on('createProduct', async (data) => {
    try {
      const newProduct = new Product(data);
      await newProduct.save();
      const all = await Product.find().lean();
      io.emit('updateProducts', all);
    } catch (error) {
      socket.emit('productError', { message: error.message });
    }
  });

  socket.on('deleteProduct', async (id) => {
    try {
      await Product.findByIdAndDelete(id);
      const all = await Product.find().lean();
      io.emit('updateProducts', all);
    } catch (error) {
      socket.emit('productError', { message: error.message });
    }
  });

  socket.on('disconnect', () => {
    console.log(`❌ Cliente desconectado: ${socket.id}`);
  });
});

// ── Manejo de errores no capturados ───────────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('❌ Error no capturado:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('❌ Promesa rechazada:', err.message);
  process.exit(1);
});

// ── Iniciar servidor ───────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════════╗`);
  console.log(`║  🚀 Servidor corriendo en el puerto ${PORT}    ║`);
  console.log(`╚════════════════════════════════════════════╝`);
  console.log(`\n📍 http://localhost:${PORT}`);
  console.log(`\n📦 Vistas:`);
  console.log(`   • Productos:    http://localhost:${PORT}/products`);
  console.log(`   • Tiempo real:  http://localhost:${PORT}/realtimeproducts`);
  console.log(`\n🔌 API:`);
  console.log(`   • Productos:    http://localhost:${PORT}/api/products`);
  console.log(`   • Carritos:     http://localhost:${PORT}/api/carts\n`);
});

export default app;
