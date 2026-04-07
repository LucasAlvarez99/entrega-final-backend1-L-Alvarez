import { Router } from 'express';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';

const router = Router();

// GET / → home: redirige a /products
router.get('/', (req, res) => res.redirect('/products'));

// GET /products — Vista de productos con paginación
router.get('/products', async (req, res) => {
  try {
    const {
      limit = 8,
      page = 1,
      sort,
      query
    } = req.query;

    const filter = {};
    if (query) {
      const [field, value] = query.split(':');
      if (field === 'category') {
        filter.category = { $regex: value, $options: 'i' };
      } else if (field === 'status' || field === 'available') {
        filter.status = value === 'true';
      } else {
        filter.$or = [
          { title: { $regex: query, $options: 'i' } },
          { category: { $regex: query, $options: 'i' } }
        ];
      }
    }

    const sortOption = sort === 'asc' ? { price: 1 } : sort === 'desc' ? { price: -1 } : {};

    const result = await Product.paginate(filter, {
      limit: parseInt(limit),
      page: parseInt(page),
      sort: sortOption,
      lean: true
    });

    const buildLink = (p) => {
      const params = new URLSearchParams({ limit, page: p });
      if (sort) params.set('sort', sort);
      if (query) params.set('query', query);
      return `/products?${params.toString()}`;
    };

    res.render('index', {
      title: 'Productos',
      products: result.docs,
      totalPages: result.totalPages,
      page: result.page,
      hasPrevPage: result.hasPrevPage,
      hasNextPage: result.hasNextPage,
      prevLink: result.hasPrevPage ? buildLink(result.prevPage) : null,
      nextLink: result.hasNextPage ? buildLink(result.nextPage) : null,
      currentSort: sort || '',
      currentQuery: query || ''
    });
  } catch (error) {
    res.status(500).send('Error al cargar productos: ' + error.message);
  }
});

// GET /products/:pid — Vista de un producto individual
router.get('/products/:pid', async (req, res) => {
  try {
    const product = await Product.findById(req.params.pid).lean();
    if (!product) {
      return res.status(404).render('error', { message: 'Producto no encontrado' });
    }
    res.render('product', { title: product.title, product });
  } catch (error) {
    res.status(500).send('Error: ' + error.message);
  }
});

// GET /carts/:cid — Vista del carrito
router.get('/carts/:cid', async (req, res) => {
  try {
    const cart = await Cart.findById(req.params.cid).populate('products.product').lean();
    if (!cart) {
      return res.status(404).render('error', { message: 'Carrito no encontrado' });
    }

    // Calcular total
    const total = cart.products.reduce((sum, item) => {
      return sum + (item.product?.price || 0) * item.quantity;
    }, 0);

    res.render('cart', {
      title: 'Mi Carrito',
      cart,
      total,
      cartId: req.params.cid
    });
  } catch (error) {
    res.status(500).send('Error: ' + error.message);
  }
});

// GET /realtimeproducts
router.get('/realtimeproducts', (req, res) => {
  res.render('realTimeProducts', { title: 'Productos en Tiempo Real' });
});

export default router;
