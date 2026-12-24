import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import axios from 'axios';

interface SpotlightPost {
  id: string;
  idea: {
    ideaTitle: string;
    ideaDescription: string;
    industry?: string;
    ideaType?: string;
  };
  author?: {
    id?: string;
    name?: string;
    email?: string;
  };
  upvotes: number;
  downvotes: number;
  likes: number;
  createdAt: string;
}

const WeeklySpotlight: React.FC = () => {
  const [spotlight, setSpotlight] = useState<SpotlightPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSpotlight = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/community/weekly-spotlight`
        );
        if (response.data.success && response.data.data) {
          setSpotlight(response.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch weekly spotlight:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSpotlight();
  }, []);

  // Don't render if loading or no spotlight available
  if (loading || !spotlight) return null;

  return (
    <section className="bg-[#0f1a33]">
      <div className="site-width py-12 grid lg:grid-cols-[2fr_3fr] gap-6 lg:gap-16">
        <h2 className="text-3xl font-semibold">Weekly spotlight</h2>
        <Link to="/community" className="group min-w-0">
          <h3 className="text-2xl font-semibold text-sand-100 group-hover:text-sage-300 break-words">{spotlight.idea.ideaTitle}</h3>
          <p className="mt-2 text-sm text-sand-400">{[spotlight.author?.name || 'Anonymous founder', spotlight.idea.industry, new Date(spotlight.createdAt).toLocaleDateString()].filter(Boolean).join(' · ')}</p>
          <p className="mt-4 line-clamp-3 break-words">{spotlight.idea.ideaDescription}</p>
          <div className="flex flex-wrap gap-5 mt-5 text-sm">
            <span>{spotlight.upvotes || 0} upvotes</span>
            <span>{spotlight.likes || 0} likes</span>
            <span className="flex gap-2 text-sage-300">View community <ArrowRight size={16} /></span>
          </div>
        </Link>
      </div>
    </section>
  );
};

export default WeeklySpotlight;
