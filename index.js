const express = require("express");
const cors = require("cors");
const pool = require("./db");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors()); // Permite peticiones desde tu frontend (Vite)
app.use(express.json()); // Permite recibir JSON en el body

// --- RUTAS DE CATEGORÍAS ---

// GET: Obtener todas las categorías
app.get("/api/categories", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM categories");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// --- RUTAS DE PRODUCTOS (CRUD) ---

// 1. LEER TODOS (GET)
app.get("/api/products", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM products");
    // Importante: MySQL devuelve sizes y colors como objetos JSON, no hace falta parsearlos manualmente si usas mysql2 moderno,
    // pero si te llegan como strings, usa JSON.parse().
    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. LEER UNO POR ID (GET)
app.get("/api/products/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM products WHERE id = ?", [
      req.params.id,
    ]);
    if (rows.length === 0)
      return res.status(404).json({ message: "Producto no encontrado" });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. CREAR PRODUCTO (POST)
app.post("/api/products", async (req, res) => {
  // Extraemos los datos del body
  const {
    name,
    price,
    originalPrice,
    image,
    category,
    description,
    sizes,
    colors,
  } = req.body;

  try {
    const [result] = await pool.query(
      `INSERT INTO products (name, price, originalPrice, image, category_slug, description, sizes, colors) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        price,
        originalPrice || null,
        image,
        category, // Esperamos el slug (ej: 'dresses')
        description,
        JSON.stringify(sizes), // Convertimos array JS a JSON string para MySQL
        JSON.stringify(colors),
      ]
    );
    res.status(201).json({ id: result.insertId, ...req.body });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. ACTUALIZAR PRODUCTO (PUT)
app.put("/api/products/:id", async (req, res) => {
  const { id } = req.params;
  const {
    name,
    price,
    originalPrice,
    image,
    category,
    description,
    inStock,
    sizes,
    colors,
  } = req.body;

  try {
    const [result] = await pool.query(
      `UPDATE products SET 
                name = ?, price = ?, originalPrice = ?, image = ?, category_slug = ?, 
                description = ?, inStock = ?, sizes = ?, colors = ?
             WHERE id = ?`,
      [
        name,
        price,
        originalPrice || null,
        image,
        category,
        description,
        inStock,
        JSON.stringify(sizes),
        JSON.stringify(colors),
        id,
      ]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Producto no encontrado" });
    res.json({ message: "Producto actualizado correctamente" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 5. ELIMINAR PRODUCTO (DELETE)
app.delete("/api/products/:id", async (req, res) => {
  try {
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [
      req.params.id,
    ]);

    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Producto no encontrado" });
    res.json({ message: "Producto eliminado" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
