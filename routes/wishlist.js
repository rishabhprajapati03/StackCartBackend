const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const wishlistController = require('../controllers/wishlistController');

router.use(authMiddleware);

router.get('/', wishlistController.getWishlist);
router.post('/items', wishlistController.addProduct);
router.delete('/items/:productId', wishlistController.removeProduct);

module.exports = router;
