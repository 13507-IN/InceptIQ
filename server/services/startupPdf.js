const { modelFields, scenarios, project, display } = require('../../client/src/lib/startupFinance');

function startupPdf(doc, report, service) {
    const heading = title => service.addSectionHeader(doc, title);
    const write = (text, link) => {
        if (!text) return;
        const line = String(text).replace(/₹/g, 'INR ').replace(/[–—·•]/g, '-');
        doc.fontSize(10);
        service.ensureSpace(doc, Math.min(300, doc.heightOfString(line, { width: 490 }) + 6));
        doc.fillColor(link ? '#0369a1' : '#374151').text(line, 50, doc.y, { width: 490, link });
        doc.moveDown(0.5);
    };
    const section = (title, entries) => {
        if (!entries || !Object.keys(entries).length) return;
        heading(title);
        for (const [label, value] of Object.entries(entries)) {
            if (value !== '' && value != null) write(label.replace(/([a-z])([A-Z0-9])/g, '$1 $2') + ' — ' + value);
        }
    };

    section('AI assessment', report.verdict);
    if (report.confidence) write('Confidence in demand based on feedback and traction — ' + report.confidence);
    section('Founder-provided evidence', report.evidence);
    if (report.validation) {
        heading('Market validation');
        write(report.validation.hypothesis);
        for (const gap of report.validation.gaps) write('Unproven — ' + gap);
        for (const experiment of report.validation.experiments) {
            write([experiment.test, 'Success threshold — ' + experiment.threshold, 'If missed — ' + experiment.response].join('\n'));
        }
        service.ensureSpace(doc, 170);
        heading('Estimated annual market');
        for (const tier of ['tam', 'sam', 'som']) {
            const item = report.marketSizing[tier];
            write(tier.toUpperCase() + ' — ' + item.value + ' · ' + item.description);
        }
        write(report.marketSizing.methodology);
        if (!report.sources?.length) write('No live sources retrieved. Validate market estimates independently.');
        for (const source of report.sources || []) {
            write('[' + source.id + '] ' + source.title + ' ' + (source.date || ''), source.url);
        }
    }

    if (report.financialModel) {
        service.ensureSpace(doc, 320);
        heading('Financial projections · ' + report.currency);
        write('Private model. All amounts use the selected currency. Dashes indicate missing inputs or undefined ratios.');
        const { inputs, origins } = report.financialModel;
        for (const field of modelFields) {
            write(field.label + ' — ' + display(inputs[field.key]) + ' (' + (origins[field.key] || 'Unknown') + ')');
        }
        heading('Three-year scenarios');
        write('Each month, retained customers plus new customers pay the monthly price. Operating result deducts direct, fixed and acquisition costs. Excludes taxes, financing and one-time costs.');
        for (const scenario of scenarios) {
            const { years } = project(inputs, scenario);
            write(scenario.name + ' · ' + Math.round(scenario.adoption * 100) + '% of base acquisition volume, ' +
                Math.round(scenario.cost * 100) + '% of base costs\n' +
                years.map(y => 'Year ' + y.year + '     Revenue ' + display(y.sales) + '     Operating result ' + display(y.profit)).join('\n'));
        }
        const { metrics } = project(inputs);
        section('Calculated base case', Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, display(v)])));
        write('Runway assumes current burn continues. Break-even includes acquisition spend.');
        write(report.rationale);
    } else {
        section('Financial estimates', report.financials);
    }
    if (report.roadmap?.length) {
        service.ensureSpace(doc, 260);
        heading('90-day execution plan');
        for (const phase of report.roadmap) {
            heading(phase.period + ' · ' + phase.goal);
            phase.actions.forEach(action => write('• ' + action));
            write('Milestone — ' + phase.milestone);
            write('If missed — ' + phase.decision);
        }
    }
    section('Go-to-market strategy', report.goToMarket);
    if (report.scores) {
        heading('AI score breakdown');
        write('The weighted average excludes missing factors and rescales the remaining weights.');
        for (const [key, item] of Object.entries(report.scores)) {
            write(key + ' (' + item.weight + '%) — ' + (item.score ?? 'Unscored') + ' · ' + item.reason);
        }
    }
    for (const item of report.competitors || []) section('Competitor comparison', item);
    section('Business Model Canvas', report.canvas);
    section('SWOT analysis', report.swot);
    section('Minimum viable product', report.mvp);
    section('Investor readiness', report.investor);
}

module.exports = startupPdf;
