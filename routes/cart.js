const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const cartController = require("../controllers/cartController");

router.use(authMiddleware);

router.get("/", cartController.getCart);
router.post("/items", cartController.addItem);

// ✅ size included
router.patch("/items/:productId/:size", cartController.updateItem);
router.delete("/items/:productId/:size", cartController.removeItem);

router.delete("/", cartController.clearCart);

module.exports = router;
