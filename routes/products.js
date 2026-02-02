const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const cacheProducts = require("../middleware/cacheProducts");

router.get("/", cacheProducts, productController.getAllProducts);
router.get("/:id", productController.getProductById);

module.exports = router;
