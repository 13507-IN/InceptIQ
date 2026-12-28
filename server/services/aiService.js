const { research } = require('./startupReport');
const geminiService = require('./geminiService');
const grokService = require('./grokService');

class AIService {
    async _tryGrok(method, ...args) {
        if (grokService.isAvailable() && typeof grokService[method] === 'function') {
            try {
                return await grokService[method](...args);
            } catch (error) {
                console.warn(`Grok ${method} failed, falling back to Gemini:`, error.message);
            }
        } else if (grokService.isAvailable()) {
            console.log(`Grok does not implement ${method}. Using Gemini.`);
        } else {
            console.log('Grok not configured (GROK_API_KEY not set). Using Gemini.');
        }
        return await geminiService[method](...args);
    }

    async analyzeStartupIdea(ideaData) {
        const sources = await research(ideaData.advanced?.searchTopic);
        return this._tryGrok('analyzeStartupIdea', { ...ideaData, sources });
    }

    async analyzeStartupIdeaStream(ideaData, onChunk) {
        const sources = await research(ideaData.advanced?.searchTopic);
        return this._tryGrok('analyzeStartupIdeaStream', { ...ideaData, sources }, onChunk);
    }

    async getQuickInsights(ideaTitle, ideaDescription) {
        return this._tryGrok('getQuickInsights', ideaTitle, ideaDescription);
    }

    async extractFormFieldsFromPdfText(pdfText) {
        return this._tryGrok('extractFormFieldsFromPdfText', pdfText);
    }

    async generateCompetitorReport(competitor, userStartup) {
        return this._tryGrok('generateCompetitorReport', competitor, userStartup);
    }

    async generateIndustryBenchmark(industry, overallScore, ideaTitle) {
        return this._tryGrok('generateIndustryBenchmark', industry, overallScore, ideaTitle);
    }

    async generateVentureFollowUp(ideaData, stage, progressNotes) {
        return this._tryGrok('generateVentureFollowUp', ideaData, stage, progressNotes);
    }

    async analyzeHackathonIdea(ideaData, hackathonData) {
        return this._tryGrok('analyzeHackathonIdea', ideaData, hackathonData);
    }

    async analyzeHackathonIdeaStream(ideaData, hackathonData, onChunk) {
        return this._tryGrok('analyzeHackathonIdeaStream', ideaData, hackathonData, onChunk);
    }
}

module.exports = new AIService();
