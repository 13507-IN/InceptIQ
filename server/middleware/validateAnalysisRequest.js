const { cleanAdvanced } = require('../services/startupReport');
const validateAnalysisRequest = (req, res, next) => {
    const data = req.body || {};
    const ideaTitle = typeof data.ideaTitle === 'string' ? data.ideaTitle.trim() : '';
    const ideaDescription = typeof data.ideaDescription === 'string' ? data.ideaDescription.trim() : '';

    // Check required fields
    if (!ideaTitle || !ideaDescription) {
        return res.status(400).json({
            error: 'Missing required fields',
            message: 'Both ideaTitle and ideaDescription are required',
            requiredFields: ['ideaTitle', 'ideaDescription'],
            optionalFields: ['targetMarket', 'businessModel', 'industry', 'budget', 'timeline', 'advanced']
        });
    }

    // Validate field lengths
    if (ideaTitle.length < 3 || ideaTitle.length > 200) {
        return res.status(400).json({
            error: 'Invalid ideaTitle',
            message: 'Title must be between 3 and 200 characters'
        });
    }

    if (ideaDescription.length < 10 || ideaDescription.length > 5000) {
        return res.status(400).json({
            error: 'Invalid ideaDescription',
            message: 'Description must be between 10 and 5000 characters'
        });
    }

    const cleaned = { ideaTitle, ideaDescription };
    for (const key of ['targetMarket','businessModel','industry','budget','timeline','logoUrl','coverImageUrl']) {
        if (data[key] != null && (typeof data[key] !== 'string' || data[key].length > 2048)) {
            return res.status(400).json({ error: 'Invalid field', message: 'Please check ' + key });
        }
        cleaned[key] = data[key]?.trim() || '';
    }
    try {
        cleaned.advanced = cleanAdvanced(data.advanced);
    } catch (error) {
        return res.status(400).json({ error: 'Invalid advanced details', message: error.message });
    }
    req.body = cleaned;
    next();
};

module.exports = validateAnalysisRequest;
