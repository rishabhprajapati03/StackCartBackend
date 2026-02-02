const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const reviewController = require('../controllers/reviewController');

router.get(
  '/products/:productId/reviews',
  reviewController.getProductReviews
);
router.get(
  '/products/:productId/reviews/me',
  authMiddleware,
  reviewController.getUserReviewForProduct
);
router.post(
  '/products/:productId/reviews',
  authMiddleware,
  reviewController.createReview
);
router.patch(
  '/reviews/:reviewId',
  authMiddleware,
  reviewController.updateReview
);
router.delete(
  '/reviews/:reviewId',
  authMiddleware,
  reviewController.deleteReview
);

module.exports = router;
