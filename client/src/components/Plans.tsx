import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { AuthContext } from '../contexts/AuthContext';

const tiers = [
  {
    name: 'Starter',
    price: 'Free',
    description: 'Validate early ideas and share with the community.',
    cta: 'Start free',
    ctaLink: '/analysis',
    highlight: false,
    features: ['1 analysis per day', 'Community publishing', 'PDF export']
  },
  {
    name: 'Growth',
    price: '$29/mo',
    description: 'For founders running multiple validations each week.',
    cta: 'Contact us',
    ctaLink: '/support',
    highlight: true,
    features: ['Unlimited analyses', 'Team collaboration', 'Priority AI queue']
  },
  {
    name: 'Scale',
    price: 'Custom',
    description: 'For accelerators and startup studios.',
    cta: 'Talk to sales',
    ctaLink: '/support',
    highlight: false,
    features: ['Multi-team workspaces', 'Advanced exports', 'Dedicated support']
  }
];

export const Plans = ({ preview = false }: { preview?: boolean }) => {
  const { token } = useContext(AuthContext);
  return (
    <div className={`grid gap-4 ${preview ? 'sm:grid-cols-2' : 'md:grid-cols-3'}`}>
      {tiers.slice(0, preview ? 2 : tiers.length).map(tier => (
        <article key={tier.name} className={`flex flex-col p-6 lg:p-8 rounded-2xl ${tier.highlight ? 'bg-sage-500/20' : 'bg-[#111b36]'}`}>
          <h3 className="text-xl text-sand-100 font-medium">{tier.name}</h3>
          <p className="mt-3 font-display text-4xl font-semibold text-sand-50">{tier.price.split('/')[0]}
            {tier.price.includes('/') && <span className="text-base text-sand-300 font-normal"> / month</span>}
          </p>
          <p className="mt-4 text-sand-400 max-w-sm md:min-h-[4.5rem] lg:min-h-[3rem]">{tier.description}</p>
          <ul className="my-7 space-y-3 flex-1">
            {tier.features.map(feature => <li key={feature} className="flex gap-3 items-center text-sm"><Check size={17} className="text-sage-300 shrink-0" />{feature}</li>)}
          </ul>
          <Link className={`inline-flex justify-center items-center gap-2 rounded-full text-sm font-semibold px-4 py-3 transition-colors ${tier.highlight ? 'bg-sage-400 hover:bg-sage-300 text-ink-900' : 'bg-white/10 hover:bg-white/15 text-sand-100'}`}
            to={preview && tier.highlight ? '/pricing' : tier.ctaLink === '/analysis' && !token ? '/login?signup' : tier.ctaLink}>
            {preview && tier.highlight ? 'Compare all plans' : tier.cta} <ArrowRight size={16} />
          </Link>
        </article>
      ))}
    </div>
  );
};
