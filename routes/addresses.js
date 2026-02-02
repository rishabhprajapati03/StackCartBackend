const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const addressController = require('../controllers/addressController');

router.use(authMiddleware);

router.get('/', addressController.getAddresses);
router.get('/:id', addressController.getAddressById);
router.post('/', addressController.createAddress);
router.patch('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
