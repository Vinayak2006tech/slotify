const express = require('express');
const {
  getAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
} = require('../controllers/slotController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Public read routes
router.get('/', getAllSlots);
router.get('/:id', getSlotById);

// Protected write routes
router.post('/', protect, createSlot);
router.put('/:id', protect, updateSlot);
router.delete('/:id', protect, deleteSlot);

module.exports = router;
