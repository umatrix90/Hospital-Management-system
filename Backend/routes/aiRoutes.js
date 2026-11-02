const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');

router.post('/analyze', aiController.analyzeReport);
router.post('/chat', aiController.chat);
router.post('/save', aiController.saveAnalysis);
router.get('/history', aiController.getHistory);

module.exports = router;

