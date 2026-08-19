const express = require('express');
const { body } = require('express-validator');
const Event = require('../models/Event');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// GET /api/events (Public - List with Pagination)
router.get('/', async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const events = await Event.find()
      .populate('organizer', 'name email')
      .skip(skip)
      .limit(limit)
      .sort({ date: 1 });

    const total = await Event.countDocuments();

    res.json({ page, limit, totalPages: Math.ceil(total / limit), total, events });
  } catch (err) {
    next(err);
  }
});

// GET /api/events/:id
router.get('/:id', async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate('organizer', 'name email');
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  } catch (err) {
    next(err);
  }
});

// POST /api/events (Organizer or Admin)
router.post(
  '/',
  protect,
  authorize('organizer', 'admin'),
  [
    body('title', 'Title is required').notEmpty(),
    body('description', 'Description is required').notEmpty(),
    body('date', 'Valid date required').isISO8601(),
    body('location', 'Location required').notEmpty(),
    body('capacity', 'Capacity must be at least 1').isInt({ min: 1 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const event = await Event.create({ ...req.body, organizer: req.user._id });
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/events/:id
router.delete('/:id', protect, authorize('organizer', 'admin'), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    if (event.organizer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this event' });
    }

    await event.deleteOne();
    res.json({ message: 'Event removed' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;