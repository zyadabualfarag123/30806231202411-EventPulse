const express = require('express');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { protect } = require('../middleware/auth');

const router = express.Router();

// POST /api/registrations/:eventId (Register for an event)
router.post('/:eventId', protect, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });

    const activeRegistrations = await Registration.countDocuments({ event: event._id });
    if (activeRegistrations >= event.capacity) {
      return res.status(400).json({ message: 'Event capacity reached' });
    }

    const existingReg = await Registration.findOne({ user: req.user._id, event: event._id });
    if (existingReg) {
      return res.status(400).json({ message: 'User already registered for this event' });
    }

    const registration = await Registration.create({
      user: req.user._id,
      event: event._id,
    });

    res.status(201).json(registration);
  } catch (err) {
    next(err);
  }
});

// GET /api/registrations/my-events (Get user's registered events)
router.get('/my-events', protect, async (req, res, next) => {
  try {
    const registrations = await Registration.find({ user: req.user._id }).populate('event');
    res.json(registrations);
  } catch (err) {
    next(err);
  }
});

module.exports = router;