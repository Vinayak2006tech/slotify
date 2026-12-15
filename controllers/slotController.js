const mongoose = require('mongoose');
const Slot = require('../models/Slot');

/**
 * Validates that a date string matches YYYY-MM-DD and is a real calendar date.
 */
function isValidDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates that a time string matches 24-hour HH:MM format (00:00 to 23:59).
 */
function isValidTime(timeStr) {
  return typeof timeStr === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
}

/**
 * Validates slot fields for create (all required) or update (partial allowed).
 * Returns an error message string if invalid, or null if valid.
 */
function validateSlotInput(body, { requireAll = true } = {}) {
  const { date, time, duration, isBooked } = body || {};

  if (requireAll && (!date || !time || duration === undefined || duration === null)) {
    return 'Missing required fields: date, time, and duration are required.';
  }

  if (date !== undefined && !isValidDate(date)) {
    return 'Invalid date. Expected a valid calendar date in YYYY-MM-DD format.';
  }

  if (time !== undefined && !isValidTime(time)) {
    return 'Invalid time. Expected 24-hour HH:MM format (e.g. 09:30 or 14:00).';
  }

  if (duration !== undefined) {
    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration < 1) {
      return 'Invalid duration. Duration must be a number of at least 1 minute.';
    }
  }

  if (isBooked !== undefined && typeof isBooked !== 'boolean') {
    return 'Invalid isBooked value. Expected a boolean.';
  }

  return null;
}

/**
 * GET /slots
 * Return all slots from MongoDB, sorted by date and time ascending.
 */
async function getAllSlots(req, res, next) {
  try {
    const slots = await Slot.find().sort({ date: 1, time: 1 });
    return res.status(200).json(slots);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /slots/:id
 * Return a single slot by its MongoDB ObjectId.
 */
async function getSlotById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid slot ID format' });
    }

    const slot = await Slot.findById(id);
    if (!slot) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    return res.status(200).json(slot);
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /slots
 * Validate request body and create a new slot in MongoDB.
 */
async function createSlot(req, res, next) {
  try {
    const validationError = validateSlotInput(req.body, { requireAll: true });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const { date, time, duration, isBooked } = req.body;

    // Prevent duplicate slots on the same date and time
    const existing = await Slot.findOne({ date, time });
    if (existing) {
      return res.status(400).json({
        message: `A slot already exists for ${date} at ${time}.`,
      });
    }

    const slot = await Slot.create({
      date,
      time,
      duration,
      isBooked: typeof isBooked === 'boolean' ? isBooked : false,
      createdBy: req.user ? req.user._id : undefined,
    });

    return res.status(201).json(slot);
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /slots/:id
 * Update an existing slot by its MongoDB ObjectId.
 */
async function updateSlot(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid slot ID format' });
    }

    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: 'Request body cannot be empty' });
    }

    const validationError = validateSlotInput(req.body, { requireAll: false });
    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const existing = await Slot.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    const updates = {};
    if (req.body.date !== undefined) updates.date = req.body.date;
    if (req.body.time !== undefined) updates.time = req.body.time;
    if (req.body.duration !== undefined) updates.duration = req.body.duration;
    if (req.body.isBooked !== undefined) updates.isBooked = req.body.isBooked;

    const targetDate = updates.date ?? existing.date;
    const targetTime = updates.time ?? existing.time;

    // Ensure updated date/time does not collide with another slot
    if (updates.date !== undefined || updates.time !== undefined) {
      const duplicate = await Slot.findOne({
        date: targetDate,
        time: targetTime,
        _id: { $ne: id },
      });
      if (duplicate) {
        return res.status(400).json({
          message: `A slot already exists for ${targetDate} at ${targetTime}.`,
        });
      }
    }

    const updatedSlot = await Slot.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json(updatedSlot);
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /slots/:id
 * Delete a slot by its MongoDB ObjectId.
 */
async function deleteSlot(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid slot ID format' });
    }

    const deletedSlot = await Slot.findByIdAndDelete(id);
    if (!deletedSlot) {
      return res.status(404).json({ message: 'Slot not found' });
    }

    return res.status(200).json({
      message: 'Slot deleted successfully',
      slot: deletedSlot,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot,
};
