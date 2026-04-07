import { Router } from 'express';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const router = Router();

// ── Helper: obtener carrito con populate ───────────────────────────────────────
const getCartPopulated = (cid) =>
  Cart.findById(cid).populate('products.product');

// POST /api/carts — Crear carrito vacío
router.post('/', async (req, res) => {
  try {
    const newCart = await Cart.create({ products: [] });
    res.status(201).json({ status: 'success', message: 'Carrito creado', payload: newCart });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// GET /api/carts — Listar todos los carritos
router.get('/', async (req, res) => {
  try {
    const carts = await Cart.find().populate('products.product');
    res.status(200).json({ status: 'success', payload: carts });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// GET /api/carts/:cid — Obtener un carrito con productos completos (populate)
router.get('/:cid', async (req, res) => {
  try {
    const cart = await getCartPopulated(req.params.cid);
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }
    res.status(200).json({ status: 'success', payload: cart });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// POST /api/carts/:cid/products/:pid — Agregar producto al carrito
router.post('/:cid/products/:pid', async (req, res) => {
  try {
    const { cid, pid } = req.params;

    // Verificar que el producto existe
    const product = await Product.findById(pid);
    if (!product) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
    }

    const cart = await Cart.findById(cid);
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }

    const existingIndex = cart.products.findIndex(p => p.product.toString() === pid);
    if (existingIndex !== -1) {
      cart.products[existingIndex].quantity += 1;
    } else {
      cart.products.push({ product: pid, quantity: 1 });
    }

    await cart.save();
    const populated = await getCartPopulated(cid);
    res.status(200).json({ status: 'success', message: 'Producto agregado al carrito', payload: populated });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// DELETE /api/carts/:cid/products/:pid — Eliminar un producto del carrito
router.delete('/:cid/products/:pid', async (req, res) => {
  try {
    const { cid, pid } = req.params;

    const cart = await Cart.findById(cid);
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }

    const productIndex = cart.products.findIndex(p => p.product.toString() === pid);
    if (productIndex === -1) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado en el carrito' });
    }

    cart.products.splice(productIndex, 1);
    await cart.save();

    const populated = await getCartPopulated(cid);
    res.status(200).json({ status: 'success', message: 'Producto eliminado del carrito', payload: populated });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// PUT /api/carts/:cid — Actualizar TODOS los productos del carrito con un array
router.put('/:cid', async (req, res) => {
  try {
    const { products } = req.body;

    if (!Array.isArray(products)) {
      return res.status(400).json({
        status: 'error',
        message: 'Debe enviar un array de productos en el body: [{ product: id, quantity: n }]'
      });
    }

    // Validar que todos los IDs de producto existan
    for (const item of products) {
      if (!item.product || !item.quantity || item.quantity < 1) {
        return res.status(400).json({
          status: 'error',
          message: 'Cada producto debe tener { product: id, quantity: número > 0 }'
        });
      }
      const exists = await Product.findById(item.product);
      if (!exists) {
        return res.status(404).json({
          status: 'error',
          message: `Producto con ID ${item.product} no encontrado`
        });
      }
    }

    const cart = await Cart.findByIdAndUpdate(
      req.params.cid,
      { products },
      { new: true, runValidators: true }
    );
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }

    const populated = await getCartPopulated(req.params.cid);
    res.status(200).json({ status: 'success', message: 'Carrito actualizado', payload: populated });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// PUT /api/carts/:cid/products/:pid — Actualizar SÓLO la cantidad de un producto
router.put('/:cid/products/:pid', async (req, res) => {
  try {
    const { cid, pid } = req.params;
    const { quantity } = req.body;

    if (quantity === undefined || isNaN(quantity) || parseInt(quantity) < 1) {
      return res.status(400).json({
        status: 'error',
        message: 'Debe enviar una cantidad válida (número entero mayor a 0)'
      });
    }

    const cart = await Cart.findById(cid);
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }

    const productIndex = cart.products.findIndex(p => p.product.toString() === pid);
    if (productIndex === -1) {
      return res.status(404).json({ status: 'error', message: 'Producto no encontrado en el carrito' });
    }

    cart.products[productIndex].quantity = parseInt(quantity);
    await cart.save();

    const populated = await getCartPopulated(cid);
    res.status(200).json({ status: 'success', message: 'Cantidad actualizada', payload: populated });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

// DELETE /api/carts/:cid — Vaciar todos los productos del carrito
router.delete('/:cid', async (req, res) => {
  try {
    const cart = await Cart.findById(req.params.cid);
    if (!cart) {
      return res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
    }

    cart.products = [];
    await cart.save();

    res.status(200).json({ status: 'success', message: 'Carrito vaciado', payload: cart });
  } catch (error) {
    const code = error.name === 'CastError' ? 400 : 500;
    res.status(code).json({ status: 'error', message: error.message });
  }
});

export default router;
