const CanvasNote = require('../models/CanvasNote');

// Save pen data to MongoDB
exports.savePenData = async (req, res) => {
  try {
    const { userId, title, strokes, metadata, canvas, type } = req.body;

    const canvasNote = new CanvasNote({
      title: title || `Pen Note ${new Date().toLocaleString()}`,
      content: '', // Optional text content
      penData: {
        strokes: strokes || [],
        metadata: metadata || {},
        canvas: canvas || {
          width: 800,
          height: 600,
          backgroundColor: '#ffffff'
        }
      },
      type: type || 'drawing',
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const savedNote = await canvasNote.save();

    res.status(201).json({
      success: true,
      message: 'Pen data saved successfully',
      noteId: savedNote._id,
      note: savedNote
    });
  } catch (error) {
    console.error('Error saving pen data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save pen data',
      details: error.message
    });
  }
};

// Get all pen notes for a user
exports.getUserPenNotes = async (req, res) => {
  try {
    const { userId } = req.params;

    const notes = await CanvasNote.find({ 
      userId: userId,
      type: { $in: ['drawing', 'handwriting'] }
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      notes: notes,
      count: notes.length
    });
  } catch (error) {
    console.error('Error fetching pen notes:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pen notes',
      details: error.message
    });
  }
};

// Get specific pen note by ID
exports.getPenNoteById = async (req, res) => {
  try {
    const { noteId } = req.params;

    const note = await CanvasNote.findById(noteId);

    if (!note) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      });
    }

    res.json({
      success: true,
      note: note
    });
  } catch (error) {
    console.error('Error fetching note:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch note',
      details: error.message
    });
  }
};

// Update existing pen note with new strokes
exports.updatePenNote = async (req, res) => {
  try {
    const { noteId } = req.params;
    const { strokes, title } = req.body;

    const updateData = {
      updatedAt: new Date()
    };

    if (strokes) {
      updateData.$push = { 'penData.strokes': { $each: strokes } };
    }

    if (title) {
      updateData.title = title;
    }

    const updatedNote = await CanvasNote.findByIdAndUpdate(
      noteId,
      updateData,
      { new: true }
    );

    if (!updatedNote) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      });
    }

    res.json({
      success: true,
      message: 'Note updated successfully',
      note: updatedNote
    });
  } catch (error) {
    console.error('Error updating note:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update note',
      details: error.message
    });
  }
};

// Delete pen note
exports.deletePenNote = async (req, res) => {
  try {
    const { noteId } = req.params;

    const deletedNote = await CanvasNote.findByIdAndDelete(noteId);

    if (!deletedNote) {
      return res.status(404).json({
        success: false,
        error: 'Note not found'
      });
    }

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting note:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete note',
      details: error.message
    });
  }
};