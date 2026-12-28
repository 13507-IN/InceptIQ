const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { tmpdir } = require('node:os');
const validate = require('../middleware/validateAnalysisRequest');
const { parse, prompt, cleanAdvanced, sharedCopy, research } = require('../services/startupReport');
const { project, scenarios, assumptions } = require('../../client/src/lib/startupFinance');
const { idea, advanced, reply } = require('./startupFixture');
const generate = input => parse(JSON.stringify(reply), input);

test('two fields suffice and optional inputs preserve zeros', () => {
    const req = { body: idea };
    let ok = false;
    validate(req, {}, () => { ok = true; });
    assert.ok(ok);
    assert.deepEqual(req.body.advanced, {});
    assert.deepEqual(cleanAdvanced({ price: '0', customers: 0, buyer: ' ', unknown: 'x' }), { price: 0, customers: 0 });
    assert.throws(() => cleanAdvanced({ expenses: -2 }));
    assert.throws(() => cleanAdvanced({ customers: 2.5 }));
    assert.throws(() => cleanAdvanced({ churn: 101 }));
    assert.deepEqual(cleanAdvanced({ price: '100', searchTopic: 'ignored', users: -1 }, true), { price: 100 });
});

test('minimal reports have transparent assumptions and reweighted scores', () => {
    const result = generate(idea);
    assert.equal(result.confidence, 'Low');
    assert.equal(result.overallScore, 70);
    assert.equal(result.scores['Founder fit'].score, null);
    assert.equal(result.financialModel.origins.price, 'AI estimate');
    assert.equal(result.financialModel.origins.customers, 'Starting assumption');
    assert.equal(result.financialModel.inputs.capital, undefined);
    assert.equal(result.roadmap.length, 3);
    assert.equal(result.roadmap[2].period, 'Days 61–90');
    assert.throws(() => parse('{}', idea));
    assert.throws(() => parse('incomplete', idea));
});

test('financial projections use explicit inputs and handle undefined ratios', () => {
    const result = generate({ ...idea, advanced });
    assert.equal(result.confidence, 'Higher');
    assert.equal(result.financialModel.origins.price, 'Founder');
    const { metrics, years } = project(result.financialModel.inputs);
    assert.equal(years[0].sales, 138000);
    assert.equal(years[0].profit, -14400);
    assert.equal(years[2].customers, 82);
    assert.equal(metrics['Break-even customers'], 26);
    assert.equal(metrics['Monthly net burn'], 6400);
    assert.equal(metrics['Gross margin (%)'], 80);
    assert.equal(metrics['Lifetime profit / acquisition cost'], 24);
    assert.ok(project(advanced, scenarios[0]).years[0].sales < years[0].sales);
    assert.ok(project(advanced, scenarios[2]).years[0].sales > years[0].sales);
    assert.ok(Number.isNaN(project({ ...advanced, price: 0 }).metrics['Break-even customers']));
    assert.ok(Number.isNaN(project({ ...advanced, unitCost: '' }).years[0].profit));
    assert.equal(assumptions({ revenue: 100, customers: 2 }, { price: 500 }).inputs.price, 50);
});

test('private fields stay out of startup prompts and share links', () => {
    const input = { ...idea, advanced };
    const record = { input, analysis: generate(input), rawResponse: 'private', ownerId: 'owner' };
    const shared = sharedCopy(record);
    assert.ok(prompt(input).includes('Pune'));
    assert.ok(!prompt(input).includes('54321'));
    assert.ok(!JSON.stringify(shared).includes('54321'));
    assert.equal(shared.analysis.financialModel, undefined);
    assert.equal(shared.input.advanced, undefined);
    assert.equal(shared.rawResponse, undefined);
    assert.ok(shared.analysis.roadmap);
    assert.ok(record.analysis.financialModel);
});

test('both providers use the same contract for standard and streaming requests', async () => {
    process.env.GEMINI_API_KEY = 'test-only';
    process.env.GROK_API_KEY = 'test-only';
    const gemini = require('../services/geminiService');
    const grok = require('../services/grokService');
    const text = () => JSON.stringify(reply);
    gemini.model = {
        generateContent: async () => ({ response: { text } }),
        generateContentStream: async () => ({ stream: [{ text }] })
    };
    grok.client = { chat: { completions: { create: async ({ stream }) => stream ?
        [{ choices: [{ delta: { content: text() } }] }] : { choices: [{ message: { content: text() } }] } } } };
    for (const service of [gemini, grok]) {
        for (const input of [idea, { ...idea, advanced }]) {
            const response = await service.analyzeStartupIdea(input);
            const streamed = await service.analyzeStartupIdeaStream(input);
            assert.deepEqual(response.analysis, generate(input));
            assert.deepEqual(streamed.analysis, response.analysis);
        }
    }
});

test('PDF generation works for legacy and upgraded records', async t => {
    const pdf = require('../services/pdfService');
    const previous = pdf.reportsDir;
    const dir = mkdtempSync(path.join(tmpdir(), 'inceptiq-test-'));
    pdf.reportsDir = dir;
    t.after(() => { pdf.reportsDir = previous; rmSync(dir, { recursive: true, force: true }); });
    const input = { ...idea, advanced };
    const report = generate(input);
    const legacy = { overallScore: 72, analysis: { ...report.analysis, risks: reply.risks } };
    assert.equal(pdf.normalizeAnalysisData({ analysis: legacy }).risks.length, 1);
    for (const [id, analysis] of Object.entries({ legacy, report })) {
        const output = await pdf.generateAnalysisReport({ input, analysis }, id);
        const content = readFileSync(output.filePath, 'latin1');
        assert.ok(content.startsWith('%PDF-') && content.includes('%%EOF'));
    }
});

test('research only sends an explicit topic and uses retrieved links', async t => {
    const previous = process.env.TAVILY_API_KEY;
    t.after(() => {
        if (previous == null) delete process.env.TAVILY_API_KEY;
        else process.env.TAVILY_API_KEY = previous;
    });
    process.env.TAVILY_API_KEY = 'test';
    let calls = 0;
    const fakeSearch = async (_url, { body }) => {
        calls++;
        assert.equal(JSON.parse(body).query, 'local repair');
        return { ok: true, json: async () => ({ results: [
            { title: 'Survey', content: 'Sample excerpt', url: 'https://example.org/study' },
            { title: 'No link', content: 'Invalid' }
        ] }) };
    };
    assert.deepEqual(await research('', fakeSearch), []);
    const sources = await research('local repair', fakeSearch);
    assert.equal(calls, 1);
    assert.equal(sources.length, 1);
    assert.ok(prompt({ ...idea, sources }).includes('Sample excerpt'));
    const result = generate({ ...idea, sources });
    assert.equal(result.sources[0].url, 'https://example.org/study');
    assert.equal(result.sources[0].excerpt, undefined);
    assert.deepEqual(await research('local repair', async () => { throw Error('offline'); }), []);
});

test('only the owner can read a cached startup model or download its PDF', async t => {
    process.env.GEMINI_API_KEY = 'test-only';
    // Avoid starting the hourly storage timer in a short-lived test process.
    const timer = t.mock.method(global, 'setInterval', () => ({}));
    const { analysisStorage } = require('../utils/storage');
    timer.mock.restore();
    const controller = require('../controllers/analysisController');
    const reports = require('../controllers/reportsController');
    const User = require('../models/user');
    t.mock.method(User, 'findById', () => ({ lean: async () => ({ requests: [] }) }));
    const input = { ...idea, advanced };
    const id = 'private-record';
    analysisStorage.set(id, { ownerId: 'owner', id, input, analysis: generate(input) });
    t.after(() => analysisStorage.delete(id));
    const response = {
        setHeader() {},
        status(code) { this.code = code; return this; },
        json(payload) { this.payload = payload; }
    };
    for (const user of [null, { id: 'another-founder' }]) {
        const req = { params: { id }, user };
        await controller.getAnalysis(req, response);
        assert.equal(response.code, 404);
        assert.equal(response.payload.data, undefined);
        await reports.downloadReport(req, response);
        assert.equal(response.code, 404);
        assert.equal(response.payload.data, undefined);
    }
    await controller.getAnalysis({ params: { id }, user: { id: 'owner' } }, response);
    assert.equal(response.code, 200);
    assert.equal(response.payload.data.analysis.financialModel.inputs.capital, advanced.capital);
});
