const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const notesRouter = require('./routes/notes');

const app = express();
const PORT = process.env.PORT || 4000;

// Enable permissive CORS for all origins and common methods/headers
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Ensure preflight requests are handled
app.options('*', cors());
app.use(express.json({ limit: '20mb' }));

app.use('/api/notes', notesRouter);

app.get('/', (req, res) => res.json({ status: 'ok' }));

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/';
mongoose.connect(`${MONGO_URL}diginote`, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('Mongo connection error', err);
    process.exit(1);
  });
