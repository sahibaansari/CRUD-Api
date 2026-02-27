const express = require("express");
const router = express.Router();
const pool = require("../db");

// ➕ Add Product
router.post("/", async (req, res) => {
  try {
    const { name, description, price, features } = req.body;

    const newProduct = await pool.query(
      "INSERT INTO products (name, description, price) VALUES ($1, $2, $3) RETURNING *",
      [name, description, price],
    );

    const productId = newProduct.rows[0].id;

    if (features && features.length > 0) {
      for (let feature of features) {
        await pool.query(
          "INSERT INTO product_features (product_id, feature) VALUES ($1, $2)",
          [productId, feature],
        );
      }
    }

    res.json({
      message: "Product created successfully",
      product: newProduct.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// 📄 Get All Products (with features)
router.get("/", async (req, res) => {
  try {
    const products = await pool.query(`
      SELECT p.*, 
             COALESCE(json_agg(f.feature) FILTER (WHERE f.id IS NOT NULL), '[]') AS features
      FROM products p
      LEFT JOIN product_features f ON p.id = f.product_id
      GROUP BY p.id
      ORDER BY p.id DESC
    `);

    res.json(products.rows);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ❌ Delete Product
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query("DELETE FROM products WHERE id = $1", [id]);

    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ➕ Add Feature to Product
router.post("/:id/features", async (req, res) => {
  try {
    const { id } = req.params;
    const { feature } = req.body;

    await pool.query(
      "INSERT INTO product_features (product_id, feature) VALUES ($1, $2)",
      [id, feature],
    );

    res.json({ message: "Feature added successfully" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// ❌ Remove Feature
router.delete("/features/:featureId", async (req, res) => {
  try {
    const { featureId } = req.params;

    await pool.query("DELETE FROM product_features WHERE id = $1", [featureId]);

    res.json({ message: "Feature deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
