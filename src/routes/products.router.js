import { Router } from 'express';
import Product from '../models/Product.js';

const router = Router();

// GET /api/products?limit=10&page=1&sort=asc|desc&query=categoria:Electrónica|available:true
router.get('/', async (req, res) => {
  try {
    const {
      limit = 10,
      page = 1,
      sort,
      query
    } = req.query;

    // ── Filtro ──────────────────────────────────────────────────────────────
    const filter = {};
    if (query) {
      // Soporta "category:Electrónica" o "status:true" o "available:true"
      const [field, value] = query.split(':');
      if (field === 'category') {
        filter.category = { $regex: value, $options: 'i' };
      } else if (field === 'status' || field === 'available') {
        filter.status = value === 'true';
      } else {
        // Búsqueda general por título o categoría
        filter.$or = [
          { title: { $regex: query, $options: 'i' } },
          { category: { $regex: query, $options: 'i' } }
        ];
      }
    }

    // ── Ordenamiento ─────────────────────────────────────────────────────────
    const sortOption = sort === 'asc' ? { price: 1 } : sort === 'desc' ? { price: -1 } : {};

    // ── Paginación con mongoose-paginate-v2 ───────────────────────────────────
    const options = {
      limit: parseInt(limit),
      page: parseInt(page),
      sort: sortOption,
      lean: true
    };

    const result = await Product.paginate(filter, options);

    // ── Construir prevLink / nextLink ─────────────────────────────────────────
    const buildLink = (p) => {
      const params = new URLSearchParams({ limit, page: p });
      if (sort) params.set('sort', sort);
      if (query) params.set('query', query);
      return `/api/products?${params.toString()}`;
    };

    res.status(200).json({
      status: 'success',
      payload: result.docs,
      totalPages: result.totalPages,
      prevPage: result.prevPage,
      nextPage: result.nextPage,
      page: result.page,
      hasPrevPage: result.hasPrevPage,
      hasNextPage: result.hasNextPage,
      prevLink: result.hasPrevPage ? buildLink(result.prevPage) : null,
      nextLink: result.hasNextPage ? buildLink(result.nextPage) : null
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// GET /api/products/:pid
router.get('/:pid', async (req, res) => {
  try {
    const product = await Product.findById(req.params.pid).lean();
    if (!product) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
    }
    res.status(200).json({ status: 'success', payload: product });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// POST /api/products
router.post('/', async (req, res) => {
  try {
    const data = req.body;
    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ status: 'error', message: 'Debe enviar los datos del producto' });
    }

    const newProduct = new Product(data);
    await newProduct.save();

    // Emitir por socket.io si está disponible
    const io = req.app.get('io');
    if (io) {
      const products = await Product.find().lean();
      io.emit('updateProducts', products);
    }

    res.status(201).json({ status: 'success', message: 'Producto creado', payload: newProduct });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ status: 'error', message: 'El código del producto ya existe' });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ status: 'error', message: messages.join(', ') });
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// PUT /api/products/:pid
router.put('/:pid', async (req, res) => {
  try {
    const updates = req.body;
    if (!updates || Object.keys(updates).length === 0) {
      return res.status(400).json({ status: 'error', message: 'Debe enviar al menos un campo para actualizar' });
    }
    delete updates._id; // Nunca actualizar el ID

    const updated = await Product.findByIdAndUpdate(
      req.params.pid,
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
    }
    res.status(200).json({ status: 'success', message: 'Producto actualizado', payload: updated });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ status: 'error', message: messages.join(', ') });
    }
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// DELETE /api/products/:pid
router.delete('/:pid', async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.pid);
    if (!deleted) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
    }

    const io = req.app.get('io');
    if (io) {
      const products = await Product.find().lean();
      io.emit('updateProducts', products);
    }

    res.status(200).json({ status: 'success', message: 'Producto eliminado', payload: deleted });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

export default router;
