import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { Plans } from '../components/Plans';

const Pricing: React.FC = () => {
  const faqs = [
    {
      question: 'Can I stay on the free plan forever?',
      answer: 'Yes. The Starter plan is free with daily limits. Upgrade only when you need more throughput.'
    },
    {
      question: 'Do you offer refunds?',
      answer: 'If you are unhappy, reach out within 14 days and we will make it right.'
    },
    {
      question: 'Is my data private?',
      answer: 'Your analysis data stays private and is only accessible by you and invited collaborators.'
    }
  ];

  return (
    <div className="site-width py-14 sm:py-20">
      <h1 className="section-title">Plans and pricing</h1>
      <p className="mt-4 mb-10 text-sand-400 text-lg">Start with one free analysis a day. Upgrade for more reports or a shared workspace.</p>
      <Plans />
      <section className="grid md:grid-cols-[2fr_3fr] gap-6 mt-16 lg:mt-24">
        <div>
          <h2 className="text-3xl font-semibold">Pricing questions</h2>
          <Link className="inline-block mt-4 text-sage-300 hover:underline" to="/support">Contact support</Link>
        </div>
        <div className="divide-y divide-white/10">
          {faqs.map(faq => (
            <details key={faq.question} className="group">
              <summary className="cursor-pointer list-none flex gap-4 justify-between py-5 text-lg font-medium hover:text-sage-300">
                {faq.question}<ChevronDown className="shrink-0 group-open:rotate-180 transition-transform" />
              </summary>
              <p className="pb-6 leading-relaxed text-sand-400">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Pricing;
