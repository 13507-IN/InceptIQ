const express = require('express');
const router = express.Router();
const hackathonController = require('../controllers/hackathonController');
const requireAuth = require('../middleware/requireAuth');

// POST /api/hackathon/analyze - Analyze hackathon idea (standard)
router.post('/analyze', requireAuth, hackathonController.analyzeHackathonIdea);

// POST /api/hackathon/stream - Analyze hackathon idea (SSE streaming)
router.post('/stream', requireAuth, hackathonController.analyzeHackathonIdeaStream);

module.exports = router;
