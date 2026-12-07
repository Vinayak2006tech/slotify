const slots = require('../data/slots');

/**
 * Parses and validates a route :id parameter as a positive integer.
 * Returns null if the value is not a valid positive integer string.
 */
function parseSlotId(rawId) {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return id > 0 ? id : null;
}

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
 * GET /slots
 * Return all available and booked slots.
 */
function getAllSlots(req, res) {
  res.status(200).json(slots);
}

/**
 * GET /slots/:id
 * Return a single slot by its numeric ID.
 */
function getSlotById(req, res) {
  const id = parseSlotId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid slot ID. ID must be a positive number.' });
  }

  const slot = slots.find((item) => item.id === id);
  if (!slot) {
    return res.status(404).json({ error: 'Slot not found' });
  }

  return res.status(200).json(slot);
}

/**
 * POST /slots
 * Create a new booking slot after validating input and checking for duplicates.
 */
function createSlot(req, res) {
  const { date, time, duration } = req.body || {};

  if (!date || !time || duration === undefined || duration === null) {
    return res.status(400).json({
      error: 'Missing required fields: date, time, and duration are all required.',
    });
  }

  if (!isValidDate(date)) {
    return res.status(400).json({
      error: 'Invalid date. Expected a valid calendar date in YYYY-MM-DD format.',
    });
  }

  if (!isValidTime(time)) {
    return res.status(400).json({
      error: 'Invalid time. Expected 24-hour HH:MM format (e.g. 09:30 or 14:00).',
    });
  }

  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
    return res.status(400).json({
      error: 'Invalid duration. Duration must be a positive number (in minutes).',
    });
  }

  // Prevent duplicate slots on the exact same date and time
  const duplicate = slots.find((item) => item.date === date && item.time === time);
  if (duplicate) {
    return res.status(400).json({
      error: `A slot already exists for ${date} at ${time}.`,
    });
  }

  // Auto-generate ID as max existing ID + 1
  const maxId = slots.reduce((max, item) => (item.id > max ? item.id : max), 0);
  const newSlot = {
    id: maxId + 1,
    date,
    time,
    duration,
    isBooked: false,
  };

  slots.push(newSlot);
  return res.status(201).json(newSlot);
}

/**
 * DELETE /slots/:id
 * Remove a slot by its numeric ID.
 */
function deleteSlot(req, res) {
  const id = parseSlotId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: 'Invalid slot ID. ID must be a positive number.' });
  }

  const index = slots.findIndex((item) => item.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Slot not found' });
  }

  const [deletedSlot] = slots.splice(index, 1);
  return res.status(200).json({
    message: 'Slot deleted successfully',
    slot: deletedSlot,
  });
}

module.exports = {
  getAllSlots,
  getSlotById,
  createSlot,
  deleteSlot,
};
