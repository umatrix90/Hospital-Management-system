const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');

router.get('/stats', billingController.getStats);
router.get('/', billingController.getAll);
router.get('/:id', billingController.getById);
router.post('/', billingController.create);
router.put('/:id', billingController.update);
router.patch('/:id/pay', billingController.markPaid);
router.delete('/:id', billingController.delete);

module.exports = router;

