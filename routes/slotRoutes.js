const express = require('express');
const { getAllSlots, getSlotById } = require('../controllers/slotController');

const router = express.Router();

// Map slot paths to controller functions
router.get('/', getAllSlots);
router.get('/:id', getSlotById);

module.exports = router;
