const express = require('express');
const {
  getAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
} = require('../controllers/slotController');

const router = express.Router();

// Map slot paths to controller functions
router.get('/', getAllSlots);
router.get('/:id', getSlotById);
router.post('/', createSlot);
router.put('/:id', updateSlot);
router.delete('/:id', deleteSlot);

module.exports = router;
