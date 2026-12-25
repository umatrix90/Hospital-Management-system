const express = require('express');
const router = express.Router();
const wardController = require('../controllers/wardController');

router.get('/stats', wardController.getStats);
router.get('/', wardController.getAll);
router.get('/:id', wardController.getById);
router.post('/', wardController.create);
router.put('/:id/details', wardController.updateDetails);
router.put('/:id', wardController.update);
router.post('/:id/admit', wardController.admitPatient);
router.post('/:id/discharge', wardController.dischargePatient);
router.delete('/:id', wardController.delete);

module.exports = router;

