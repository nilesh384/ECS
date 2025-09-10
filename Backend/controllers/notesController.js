const CanvasNote = require('../models/CanvasNote');

exports.listNotes = async (req, res) => {
  try {
    const notes = await CanvasNote.find().sort({ createdAt: -1 }).lean();
    res.json({ notes, message: 'Notes fetched successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
};

exports.getNote = async (req, res) => {
  try {
    const { id } = req.params;
    const note = await CanvasNote.findById(id).lean();
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch note' });
  }
};

// Create a new note with empty strokes; client will update strokes later.
exports.createNote = async (req, res) => {
  try {
    const { title, description } = req.body;
  const note = new CanvasNote({ title: title || '', description: description || '', strokes: [], lastUpdated: Date.now(), size: 0 });
    await note.save();
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create note' });
  }
};

// Update note fields (strokes/title/description/dataUrl)
exports.updateNote = async (req, res) => {
  try {
    // console.log('=== UPDATE NOTE REQUEST ===');
    // console.log('Note ID:', req.params.id);
    // console.log('Request body keys:', Object.keys(req.body));
    
    const { id } = req.params;
    const { strokes, title, description, dataUrl } = req.body;
    
    // Log the received strokes data for debugging
    if (strokes !== undefined) {
      // console.log('Received strokes data:');
      // console.log('- Type:', typeof strokes);
      // console.log('- Is Array:', Array.isArray(strokes));
      // console.log('- Length:', strokes.length);
      if (strokes.length > 0) {
        // console.log('- First stroke sample:', JSON.stringify(strokes[0], null, 2));
      }
    } else {
      // console.log('No strokes data in request');
    }
    
    const update = {};
    if (strokes !== undefined) update.strokes = strokes;
    if (title !== undefined) update.title = title;
    if (description !== undefined) update.description = description;
    if (dataUrl !== undefined) update.dataUrl = dataUrl;

    // compute approximate size and lastUpdated
    const sizeParts = [];
    if (update.strokes !== undefined) {
      try { sizeParts.push(JSON.stringify(update.strokes)); } catch (e) {}
    }
    if (update.dataUrl !== undefined && typeof update.dataUrl === 'string') sizeParts.push(update.dataUrl);
    const approxSize = sizeParts.reduce((acc, s) => acc + Buffer.byteLength(String(s), 'utf8'), 0);
    update.lastUpdated = Date.now();
    update.size = approxSize;

    const note = await CanvasNote.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update note' });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    const { id } = req.params;
    const note = await CanvasNote.findByIdAndDelete(id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete note' });
  }
};
