const idea = {
    ideaTitle: 'Repair slot booking',
    ideaDescription: 'Help independent bike shops confirm bookings and check parts before a visit.'
};
const advanced = {
    currency: 'INR', region: 'Pune', stage: 'MVP', customers: 10, users: 25, price: 500,
    revenue: 5000, unitCost: 100, capital: 54321, expenses: 10000, newCustomers: 2, churn: 0,
    cac: 200, lifetime: 12, feedback: 'Three shops asked to run a paid pilot.'
};
const reply = {
    verdict: { decision: 'Validate first', reason: 'Test whether independent shops will pay for fewer missed appointments.',
        advantage: 'Booking and parts checks in one workflow', threat: 'Free messaging tools', next: 'Book interviews with ten local mechanics.' },
    scores: { 'Market demand': { score: 80, reason: 'Check repeat booking volume.' },
        Innovation: { score: 50, reason: 'Demonstrate the parts check.' },
        'Founder fit': { score: 95, reason: 'Requires evidence.' } },
    analysis: {
        uniqueness: { summary: 'Link repairs to parts availability.', strengths: ['Timely reminders'], concerns: ['Staff adoption'] },
        marketViability: { summary: 'Test demand with local workshops.', targetAudience: 'Shop owners', trends: ['Mobile bookings'] },
        competition: { summary: 'Messaging apps dominate.', directCompetitors: ['Scheduling apps'], indirectCompetitors: ['Paper'], competitiveAdvantage: 'Parts alerts' }
    },
    validation: { hypothesis: 'Busy bike shops lose bookings when parts are missing.', gaps: ['Willingness to pay'],
        experiments: [{ test: 'Offer a paid pilot to ten shops', threshold: 'Three paid trials', response: 'Interview declining owners' }] },
    estimates: { price: 400, unitCost: 110, expenses: 8000, newCustomers: 2, churn: 4, cac: 500, lifetime: 12 },
    marketSizing: { tam: { value: 'Unknown', description: 'Count shops before sizing the market.' } },
    roadmap: ['Interview owners', 'Run pilots', 'Review renewals'].map(goal => ({
        goal, actions: ['Visit five independent workshops', 'Log outcomes'], milestone: 'Three commitments', decision: 'Review objections'
    })),
    goToMarket: { first10: 'Meet mechanics at their workshops.' },
    recommendations: [{ category: 'Sales', action: 'Pilot a deposit', priority: 'High', timeline: 'One month' }],
    risks: [{ category: 'Adoption', description: 'Staff resistance', likelihood: 'High', severity: 'Medium', mitigation: 'Train staff' }],
    opportunities: [{ category: 'Product', description: 'Offer parts reservations', impact: 'High' }]
};
module.exports = { idea, advanced, reply };
