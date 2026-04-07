# 🛒 Entrega Final — Backend E-commerce

**Node.js + Express + MongoDB + Mongoose + Handlebars + Socket.io**

---

## 📋 Consigna cubierta

| Requisito | Estado |
|-----------|--------|
| Persistencia en MongoDB con Mongoose | ✅ |
| Modelo `Product` con `mongoose-paginate-v2` | ✅ |
| Modelo `Cart` con referencia a `Product` (`ObjectId`) | ✅ |
| `GET /api/products` con limit, page, sort, query | ✅ |
| Respuesta con totalPages, prevPage, nextPage, prevLink, nextLink | ✅ |
| Filtro por categoría y disponibilidad | ✅ |
| Ordenamiento ASC/DESC por precio | ✅ |
| `DELETE /api/carts/:cid/products/:pid` | ✅ |
| `PUT /api/carts/:cid` (actualizar array completo) | ✅ |
| `PUT /api/carts/:cid/products/:pid` (solo quantity) | ✅ |
| `DELETE /api/carts/:cid` (vaciar carrito) | ✅ |
| `populate` en `GET /api/carts/:cid` | ✅ |
| Vista `/products` con paginación | ✅ |
| Vista `/products/:pid` con detalle y botón agregar | ✅ |
| Vista `/carts/:cid` con productos del carrito | ✅ |
| Validaciones y manejo de errores | ✅ |

---

## 🚀 Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. Crear archivo .env (copiar desde .env.example)
cp .env.example .env
# Editar .env y completar MONGODB_URI con tu string de conexión de Atlas

# 3. Iniciar el servidor
npm start

# O con auto-reload
npm run dev
```

---

## ⚙️ Configuración de MongoDB Atlas

1. Ir a [https://cloud.mongodb.com](https://cloud.mongodb.com)
2. Crear un cluster gratuito (M0)
3. En **Database Access**: crear usuario con contraseña
4. En **Network Access**: agregar tu IP (o `0.0.0.0/0` para desarrollo)
5. En **Connect → Drivers**: copiar el string de conexión
6. Pegarlo en `.env`:

```
MONGODB_URI=mongodb+srv://usuario:password@cluster0.xxxxx.mongodb.net/ecommerce?retryWrites=true&w=majority
```

---

## 🌐 Vistas disponibles

| URL | Descripción |
|-----|-------------|
| `http://localhost:8080/products` | Catálogo con paginación, filtros y sort |
| `http://localhost:8080/products/:pid` | Detalle de un producto + botón agregar al carrito |
| `http://localhost:8080/carts/:cid` | Vista del carrito con productos completos (populate) |
| `http://localhost:8080/realtimeproducts` | Lista en tiempo real con WebSockets |

---

## 📡 API REST — Referencia completa

### Productos (`/api/products`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/products` | Listar con paginación, filtros y sort |
| GET | `/api/products/:pid` | Obtener producto por ID |
| POST | `/api/products` | Crear producto |
| PUT | `/api/products/:pid` | Actualizar producto |
| DELETE | `/api/products/:pid` | Eliminar producto |

#### Query params del GET /api/products

| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `limit` | number | 10 | Cantidad de productos por página |
| `page` | number | 1 | Número de página |
| `sort` | `asc` / `desc` | — | Ordenar por precio |
| `query` | string | — | Filtro: `category:Electrónica`, `status:true` o texto libre |

**Respuesta:**
```json
{
  "status": "success",
  "payload": [...],
  "totalPages": 5,
  "prevPage": 1,
  "nextPage": 3,
  "page": 2,
  "hasPrevPage": true,
  "hasNextPage": true,
  "prevLink": "/api/products?limit=10&page=1",
  "nextLink": "/api/products?limit=10&page=3"
}
```

**Ejemplos:**
```
GET /api/products?limit=5&page=1&sort=asc&query=category:Electrónica
GET /api/products?query=status:true&sort=desc
GET /api/products?query=Laptop
```

---

### Carritos (`/api/carts`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/carts` | Crear carrito vacío |
| GET | `/api/carts` | Listar todos los carritos |
| GET | `/api/carts/:cid` | Obtener carrito con productos completos (populate) |
| POST | `/api/carts/:cid/products/:pid` | Agregar producto al carrito |
| DELETE | `/api/carts/:cid/products/:pid` | Eliminar un producto del carrito |
| PUT | `/api/carts/:cid` | Reemplazar todos los productos del carrito |
| PUT | `/api/carts/:cid/products/:pid` | Actualizar solo la quantity de un producto |
| DELETE | `/api/carts/:cid` | Vaciar el carrito (eliminar todos los productos) |

#### PUT /api/carts/:cid — Actualizar array completo
```json
{
  "products": [
    { "product": "64abc123...", "quantity": 2 },
    { "product": "64def456...", "quantity": 1 }
  ]
}
```

#### PUT /api/carts/:cid/products/:pid — Solo la cantidad
```json
{ "quantity": 5 }
```

---

## 🗂️ Estructura del proyecto

```
entrega-final/
├── app.js                        ← Servidor principal
├── package.json
├── .env                          ← Variables de entorno (NO subir a Git)
├── .env.example                  ← Plantilla del .env
├── .gitignore
└── src/
    ├── config/
    │   └── db.js                 ← Conexión a MongoDB Atlas
    ├── models/
    │   ├── Product.js            ← Schema + mongoose-paginate-v2
    │   └── Cart.js               ← Schema con ref a Product
    ├── routes/
    │   ├── views.router.js       ← Rutas de vistas
    │   ├── products.router.js    ← API REST productos
    │   └── carts.router.js       ← API REST carritos
    ├── views/
    │   ├── layouts/
    │   │   └── main.handlebars
    │   ├── index.handlebars      ← /products (paginación)
    │   ├── product.handlebars    ← /products/:pid (detalle)
    │   ├── cart.handlebars       ← /carts/:cid
    │   ├── realTimeProducts.handlebars
    │   └── error.handlebars
    └── public/                   ← Archivos estáticos
```

---

## 🧪 Flujo de prueba rápida con Postman

### 1 — Crear algunos productos
```
POST /api/products
{
  "title": "Laptop HP",
  "description": "Laptop 15 pulgadas FHD",
  "code": "LAP001",
  "price": 45000,
  "stock": 7,
  "category": "Electrónica"
}
```

### 2 — Listar con paginación
```
GET /api/products?limit=5&page=1&sort=asc&query=category:Electrónica
```

### 3 — Crear carrito y agregar producto
```
POST /api/carts
POST /api/carts/:cid/products/:pid
```

### 4 — Ver carrito con populate
```
GET /api/carts/:cid
```
→ Devuelve los datos completos de cada producto, no solo el ID.

### 5 — Ver en el navegador
```
http://localhost:8080/products
http://localhost:8080/products/:pid
http://localhost:8080/carts/:cid
```

---

## ⚙️ Dependencias

```json
{
  "express": "^4.18.2",
  "express-handlebars": "^7.1.2",
  "mongoose": "^8.0.0",
  "mongoose-paginate-v2": "^1.7.4",
  "socket.io": "^4.7.4",
  "dotenv": "^16.3.1"
}
```

---

## 👨‍💻 Autor

**Lucas Alvarez**

---

## 📄 Licencia

ISC
