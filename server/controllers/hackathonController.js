const aiService = require('../services/aiService');
const { v4: uuidv4 } = require('uuid');
const { analysisStorage } = require('../utils/storage');
const User = require('../models/user');
const fs = require('fs');
const path = require('path');

const hackathonController = {
    async analyzeHackathonIdea(req, res) {
        try {
            const { ideaTitle, ideaDescription, targetMarket, duration, track, teamSize, teamSkills } = req.body;

            if (!ideaTitle || !ideaDescription || !duration) {
                return res.status(400).json({
                    error: 'Missing required fields',
                    message: 'ideaTitle, ideaDescription, and duration are required'
                });
            }

            const ideaData = { ideaTitle, ideaDescription, targetMarket };
            const hackathonData = { duration, track, teamSize, teamSkills };
            const analysisId = uuidv4();

            console.log(`🔄 Starting hackathon analysis for idea: "${ideaTitle}" (ID: ${analysisId})`);

            const aiResult = await aiService.analyzeHackathonIdea(ideaData, hackathonData);
            
            // Load toolkit — structure is { categories: { 'ai-ml': { label, tools: [...] }, ... }, skillNotes: {...} }
            let matchedTools = [];
            let toolkitSkillNotes = {};
            try {
                const toolkitPath = path.join(__dirname, '../data/hackathon-toolkit.json');
                if (fs.existsSync(toolkitPath)) {
                    const toolkitData = JSON.parse(fs.readFileSync(toolkitPath, 'utf-8'));
                    toolkitSkillNotes = toolkitData.skillNotes || {};
                    const categories = toolkitData.categories || {};

                    if (aiResult.analysis.toolkitNeeds && Array.isArray(aiResult.analysis.toolkitNeeds)) {
                        for (const need of aiResult.analysis.toolkitNeeds) {
                            const cat = categories[need.category];
                            if (cat && cat.tools) {
                                matchedTools.push({
                                    category: need.category,
                                    label: cat.label,
                                    icon: cat.icon,
                                    reason: need.reason,
                                    tools: cat.tools
                                });
                            }
                        }
                    }
                }
            } catch (err) {
                console.warn('Could not load hackathon toolkit:', err.message);
            }

            // Team Notes — use curated skill notes from toolkit database
            const teamNotes = [];
            const skills = Array.isArray(teamSkills) ? teamSkills.map(s => s.toLowerCase()) : [];
            const teamSizeNum = parseInt(teamSize, 10) || 0;

            if (teamSizeNum === 1 && toolkitSkillNotes.solo) {
                teamNotes.push(toolkitSkillNotes.solo);
            }
            if (!skills.includes('design') && !skills.includes('designer') && !skills.includes('ui') && toolkitSkillNotes['no-design']) {
                teamNotes.push(toolkitSkillNotes['no-design']);
            }
            if (!skills.includes('backend') && !skills.includes('full-stack') && !skills.includes('fullstack') && toolkitSkillNotes['no-backend']) {
                teamNotes.push(toolkitSkillNotes['no-backend']);
            }
            if (!skills.includes('frontend') && !skills.includes('full-stack') && !skills.includes('fullstack') && toolkitSkillNotes['no-frontend']) {
                teamNotes.push(toolkitSkillNotes['no-frontend']);
            }
            if (!skills.includes('ml') && !skills.includes('ai') && !skills.includes('ml/ai') && toolkitSkillNotes['no-ml']) {
                teamNotes.push(toolkitSkillNotes['no-ml']);
            }

            const analysisResult = {
                id: analysisId,
                input: { ...ideaData, ...hackathonData },
                analysis: {
                    ...aiResult.analysis,
                    toolkit: matchedTools,
                    teamNotes
                },
                rawResponse: aiResult.rawResponse,
                timestamp: aiResult.timestamp,
                toolkit: matchedTools,
                teamNotes,
                type: 'hackathon',
                createdAt: new Date().toISOString()
            };

            analysisStorage.set(analysisId, analysisResult);

            if (req.user && req.user.id) {
                try {
                    const user = await User.findById(req.user.id);
                    if (user) {
                        const summary = {
                            id: analysisId,
                            input: {
                                ideaTitle,
                                ideaDescription,
                                targetMarket: targetMarket || null,
                            },
                            analysis: analysisResult,
                            type: 'hackathon',
                            createdAt: analysisResult.createdAt
                        };
                        await user.addRequest(summary);
                    }
                } catch (dbErr) {
                    console.warn('Failed to save to user DB:', dbErr.message);
                }
            }

            res.status(200).json({
                success: true,
                analysisId,
                data: {
                    ...aiResult.analysis,
                    toolkit: matchedTools,
                    teamNotes
                },
                timestamp: aiResult.timestamp
            });

        } catch (error) {
            console.error('❌ Hackathon Analysis failed:', error.message);
            res.status(500).json({
                success: false,
                error: 'Analysis failed',
                message: error.message,
                timestamp: new Date().toISOString()
            });
        }
    },

    async analyzeHackathonIdeaStream(req, res) {
        const { ideaTitle, ideaDescription, targetMarket, duration, track, teamSize, teamSkills } = req.body;

        if (!ideaTitle || !ideaDescription || !duration) {
            return res.status(400).json({
                error: 'Missing required fields',
                message: 'ideaTitle, ideaDescription, and duration are required'
            });
        }

        const ideaData = { ideaTitle, ideaDescription, targetMarket };
        const hackathonData = { duration, track, teamSize, teamSkills };
        const analysisId = uuidv4();

        console.log(`🔄 [STREAM] Starting hackathon streaming analysis for: "${ideaTitle}" (${analysisId})`);

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders();

        const send = (event, data) => {
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        };

        send('thinking', { message: 'AI is analyzing your hackathon idea...', analysisId });

        let charCount = 0;

        try {
            const aiResult = await aiService.analyzeHackathonIdeaStream(ideaData, hackathonData, (chunkText) => {
                charCount += chunkText.length;
                send('chunk', { text: chunkText, chars: charCount });
            });

            // Load toolkit — structure is { categories: { 'ai-ml': { label, tools: [...] }, ... }, skillNotes: {...} }
            let matchedTools = [];
            let toolkitSkillNotes = {};
            try {
                const toolkitPath = path.join(__dirname, '../data/hackathon-toolkit.json');
                if (fs.existsSync(toolkitPath)) {
                    const toolkitData = JSON.parse(fs.readFileSync(toolkitPath, 'utf-8'));
                    toolkitSkillNotes = toolkitData.skillNotes || {};
                    const categories = toolkitData.categories || {};

                    if (aiResult.analysis.toolkitNeeds && Array.isArray(aiResult.analysis.toolkitNeeds)) {
                        for (const need of aiResult.analysis.toolkitNeeds) {
                            const cat = categories[need.category];
                            if (cat && cat.tools) {
                                matchedTools.push({
                                    category: need.category,
                                    label: cat.label,
                                    icon: cat.icon,
                                    reason: need.reason,
                                    tools: cat.tools
                                });
                            }
                        }
                    }
                }
            } catch (err) {
                console.warn('Could not load hackathon toolkit:', err.message);
            }

            // Team Notes — use curated skill notes from toolkit database
            const teamNotes = [];
            const skills = Array.isArray(teamSkills) ? teamSkills.map(s => s.toLowerCase()) : [];
            const teamSizeNum = parseInt(teamSize, 10) || 0;

            if (teamSizeNum === 1 && toolkitSkillNotes.solo) {
                teamNotes.push(toolkitSkillNotes.solo);
            }
            if (!skills.includes('design') && !skills.includes('designer') && !skills.includes('ui') && toolkitSkillNotes['no-design']) {
                teamNotes.push(toolkitSkillNotes['no-design']);
            }
            if (!skills.includes('backend') && !skills.includes('full-stack') && !skills.includes('fullstack') && toolkitSkillNotes['no-backend']) {
                teamNotes.push(toolkitSkillNotes['no-backend']);
            }
            if (!skills.includes('frontend') && !skills.includes('full-stack') && !skills.includes('fullstack') && toolkitSkillNotes['no-frontend']) {
                teamNotes.push(toolkitSkillNotes['no-frontend']);
            }
            if (!skills.includes('ml') && !skills.includes('ai') && !skills.includes('ml/ai') && toolkitSkillNotes['no-ml']) {
                teamNotes.push(toolkitSkillNotes['no-ml']);
            }

            const analysisResult = {
                id: analysisId,
                input: { ...ideaData, ...hackathonData },
                analysis: {
                    ...aiResult.analysis,
                    toolkit: matchedTools,
                    teamNotes
                },
                timestamp: aiResult.timestamp,
                toolkit: matchedTools,
                teamNotes,
                type: 'hackathon',
                createdAt: new Date().toISOString()
            };

            analysisStorage.set(analysisId, analysisResult);

            if (req.user && req.user.id) {
                try {
                    const user = await User.findById(req.user.id);
                    if (user) {
                        const summary = {
                            id: analysisId,
                            input: {
                                ideaTitle,
                                ideaDescription,
                                targetMarket: targetMarket || null,
                            },
                            analysis: analysisResult,
                            type: 'hackathon',
                            createdAt: analysisResult.createdAt
                        };
                        await user.addRequest(summary);
                    }
                } catch (dbErr) {
                    console.warn('[STREAM] Failed to save to user DB:', dbErr.message);
                }
            }

            send('done', {
                analysisId,
                data: {
                    ...aiResult.analysis,
                    toolkit: matchedTools,
                    teamNotes
                },
                message: 'Hackathon Analysis complete!'
            });

            console.log(`✅ [STREAM] Hackathon Analysis ${analysisId} complete (${charCount} chars)`);
            res.end();

        } catch (error) {
            console.error('❌ [STREAM] Hackathon Analysis failed:', error.message);
            send('error', { message: error.message || 'Analysis failed. Please try again.' });
            res.end();
        }
    }
};

module.exports = hackathonController;
