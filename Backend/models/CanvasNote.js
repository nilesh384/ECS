const mongoose = require('mongoose');

const CanvasNoteSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  // strokes stored as JSON (array of stroke objects)
  strokes: { type: Array, default: [] },
  // legacy raster/svg data URL (optional)
  dataUrl: { type: String },
  createdAt: { type: Date, default: Date.now },
  // lastUpdated is set on create/update
  lastUpdated: { type: Date, default: Date.now },
  // approximate payload size in bytes (strokes/dataUrl)
  size: { type: Number, default: 0 },
});

module.exports = mongoose.model('CanvasNote', CanvasNoteSchema, 'canvas');
