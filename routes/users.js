const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');

router.use(authMiddleware);

router.get('/me', userController.getCurrentUser);
router.patch('/me', userController.updateCurrentUser);

module.exports = router;
