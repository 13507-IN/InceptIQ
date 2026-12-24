import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import Brand from './Brand';

const Footer = () => {
  const { user } = useContext(AuthContext);
  const { pathname } = useLocation();
  const investor = user?.role === 'investor' || pathname === '/investor' || pathname.startsWith('/investor/');
  const sections = investor ? [
    { title: 'Investors', links: [['/investor', 'Overview'], ['/investor/projects', 'Projects']] }
  ] : [
    { title: 'Founders', links: [['/analysis', 'New analysis'], ['/community', 'Community'], ['/investor-directory', 'Investor directory'], ['/pricing', 'Pricing']] },
    { title: 'Resources', links: [['/documentation', 'Documentation'], ['/faq', 'FAQ'], ['/support', 'Support'], ['/investor', 'For investors']] }
  ];
  return (
    <footer className="bg-[#080f23] text-sand-400 text-sm">
      <div className="site-width py-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[2fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <div className="text-sand-100"><Brand to={investor ? '/investor' : '/'} /></div>
            <p className="mt-3 mb-5 max-w-xs leading-relaxed">{investor ? 'Explore startups and connect with their founders.' : 'Test your startup idea, understand the risks and plan your first week.'}</p>
            <a className="text-sage-300 hover:underline" href="mailto:support@inceptiq.com">support@inceptiq.com</a>
          </div>
          {sections.map(section => (
            <div key={section.title}>
              <h3 className="text-base text-sand-100 mb-2 font-medium">{section.title}</h3>
              {section.links.map(([href, label]) => <Link key={href} to={href} className="block w-fit py-2 hover:text-sage-300">{label}</Link>)}
            </div>
          ))}
        </div>
        <div className="mt-9 flex flex-wrap justify-between gap-5">
          <span>© {new Date().getFullYear()} InceptIQ</span>
          <div className="flex flex-wrap gap-5">
            <Link to="/privacy" className="hover:text-sand-100">Privacy</Link>
            <Link to="/terms" className="hover:text-sand-100">Terms</Link>
            <Link to="/cookies" className="hover:text-sand-100">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;


