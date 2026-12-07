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

module.exports = {
  getAllSlots,
  getSlotById,
};
