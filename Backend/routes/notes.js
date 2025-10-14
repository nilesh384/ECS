const express = require('express');
const router = express.Router();
const notesController = require('../controllers/notesController');

// Pen data routes
router.post('/pen/save', notesController.savePenData);
router.get('/pen/user/:userId', notesController.getUserPenNotes);
router.get('/pen/:noteId', notesController.getPenNoteById);
router.put('/pen/:noteId', notesController.updatePenNote);
router.delete('/pen/:noteId', notesController.deletePenNote);

module.exports = router;