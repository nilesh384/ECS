# Diginote Backend

Setup

1. cd Backend
2. npm install
3. npm run start

Environment variables

- MONGO_URL (defaults to mongodb://localhost:27017/)

API

- GET /api/notes - list notes
- GET /api/notes/:id - get single note
- POST /api/notes - create note { title?, description? } (creates note with empty strokes)
- PUT /api/notes/:id - update note { strokes?, title?, description?, dataUrl? }
- DELETE /api/notes/:id - delete note
