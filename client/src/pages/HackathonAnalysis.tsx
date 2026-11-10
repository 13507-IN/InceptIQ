import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Rocket, Zap, Users, Clock, Code, Sparkles, ChevronDown, Target, Lightbulb, CheckCircle2 } from 'lucide-react';
import { HackathonInput } from '../types';
import { apiService } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';

const HackathonAnalysis: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<HackathonInput>({
    ideaTitle: '',
    ideaDescription: '',
    targetMarket: '',
    duration: '24',
    track: '',
    teamSize: 1,
    teamSkills: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const durationOptions = [
    { value: '12', label: '12 Hours (Sprint)' },
    { value: '24', label: '24 Hours (Standard)' },
    { value: '36', label: '36 Hours (Weekend)' },
    { value: '48', label: '48 Hours (Major)' }
  ];

  const trackOptions = [
    'AI/ML', 'Web3/Blockchain', 'Social Good', 'FinTech', 
    'Healthcare', 'Education', 'Sustainability', 'Open/General', 'Other'
  ];

  const skillOptions = [
    'Frontend', 'Backend', 'Full-Stack', 'Design/UI', 'ML/AI', 'Mobile'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'teamSize' ? parseInt(value, 10) : value }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSkillToggle = (skill: string) => {
    setFormData(prev => {
      const skills = prev.teamSkills.includes(skill)
        ? prev.teamSkills.filter(s => s !== skill)
        : [...prev.teamSkills, skill];
      return { ...prev, teamSkills: skills };
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.ideaTitle.trim() || formData.ideaTitle.length < 3) {
      newErrors.ideaTitle = 'Title must be at least 3 characters long';
    }
    if (!formData.ideaDescription.trim() || formData.ideaDescription.length < 10) {
      newErrors.ideaDescription = 'Description must be at least 10 characters long';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await apiService.analyzeHackathonIdea(formData);
      
      if (response && response.analysisId) {
        navigate(`/hackathon/warroom/${response.analysisId}`, {
          state: {
            analysisData: response.data || response,
            inputData: formData
          }
        });
      } else {
        throw new Error('No analysis ID returned');
      }
    } catch (error: any) {
      console.error('Submission failed:', error);
      setSubmitError(error.message || 'Failed to analyze hackathon idea. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectShellClassName = "group relative rounded-xl border border-white/10 bg-[#091024]/80 shadow-inner transition-all duration-200 hover:border-sage-400/50 focus-within:border-sage-400/60 focus-within:ring-2 focus-within:ring-sage-400/20";
  const selectClassName = "peer w-full appearance-none rounded-xl border-0 bg-transparent py-3 pl-11 pr-12 text-sm font-medium [color-scheme:dark] [&>option]:bg-[#0b1220] [&>option]:text-sand-100 focus:outline-none";

  // Calculate readiness score
  const readiness = Math.min(100,
    (formData.ideaTitle.length >= 3 ? 30 : 0) +
    (formData.ideaDescription.length >= 20 ? 40 : (formData.ideaDescription.length >= 10 ? 20 : 0)) +
    (formData.teamSkills.length > 0 ? 15 : 0) +
    (formData.track ? 15 : 0)
  );

  return (
    <div className="min-h-screen bg-[#070b14] text-sand-100 py-12 px-4 sm:px-6 lg:px-8 selection:bg-sage-500/30">
      <div className="w-full max-w-4xl mx-auto">
        {/* Header Hero */}
        <motion.div
          className="text-center mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Badge variant="amber" className="gap-2 px-3.5 py-1.5 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>Hackathon Mission Control</span>
          </Badge>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-4">
            Hackathon{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-sand-200 to-sage-400">
              War Room
            </span>
          </h1>
          <p className="text-base sm:text-lg text-sand-400 max-w-2xl mx-auto leading-relaxed">
            Your battle-tested hackathon copilot. Get a scope-cutter, golden demo flow, curated toolkits, and word-for-word pitch script in 15 seconds.
          </p>

          {/* Readiness gauge */}
          <div className="max-w-xs mx-auto mt-6 bg-[#0a122a] border border-white/10 rounded-full p-1.5 flex items-center gap-3 shadow-inner">
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden ml-2">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-sage-400 transition-all duration-500 rounded-full"
                style={{ width: `${readiness}%` }}
              />
            </div>
            <span className="text-xs font-mono font-bold text-sand-300 pr-3 whitespace-nowrap">
              {readiness}% Ready
            </span>
          </div>
        </motion.div>

        {/* Form Container Card */}
        <Card variant="elevated" className="border-white/15 shadow-2xl p-6 sm:p-10">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Section 1: The Idea */}
            <div>
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-white/10">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">The Project Idea</h2>
                  <p className="text-xs text-sand-400">What are you and your team aiming to build?</p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label htmlFor="ideaTitle" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    Project Title <span className="text-rose-400">*</span>
                  </label>
                  <Input
                    id="ideaTitle"
                    name="ideaTitle"
                    value={formData.ideaTitle}
                    onChange={handleInputChange}
                    placeholder="e.g., CampusFoodMate, CodeCompanion AI"
                    icon={<Rocket className="h-4 w-4" />}
                    className={errors.ideaTitle ? 'border-rose-500 focus:border-rose-500' : ''}
                  />
                  {errors.ideaTitle && (
                    <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                      <span>•</span> {errors.ideaTitle}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="ideaDescription" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    What does it do? <span className="text-rose-400">*</span>
                  </label>
                  <Textarea
                    id="ideaDescription"
                    name="ideaDescription"
                    value={formData.ideaDescription}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder="What problem are you solving? What is the core workflow? Who will use it during the demo?"
                    className={errors.ideaDescription ? 'border-rose-500 focus:border-rose-500' : ''}
                  />
                  {errors.ideaDescription && (
                    <p className="text-rose-400 text-xs mt-1.5 flex items-center gap-1">
                      <span>•</span> {errors.ideaDescription}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="targetMarket" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    Target Users / Audience <span className="text-sand-400 text-[11px] font-normal lowercase">(optional)</span>
                  </label>
                  <Input
                    id="targetMarket"
                    name="targetMarket"
                    value={formData.targetMarket}
                    onChange={handleInputChange}
                    placeholder="e.g., College students in hostel, remote dev teams, small merchants"
                    icon={<Target className="h-4 w-4" />}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Hackathon Parameters */}
            <div>
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-white/10">
                <div className="w-8 h-8 rounded-lg bg-sage-500/15 border border-sage-500/30 flex items-center justify-center text-sage-300">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">Hackathon Context</h2>
                  <p className="text-xs text-sand-400">Helps calibrate the scoping advice to your exact timeline & team.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                <div>
                  <label htmlFor="duration" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    Duration <span className="text-rose-400">*</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-400" />
                    <select
                      id="duration"
                      name="duration"
                      value={formData.duration}
                      onChange={handleInputChange}
                      className={selectClassName}
                    >
                      {durationOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-sand-400">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="track" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    Track / Theme <span className="text-sand-400 text-[11px] font-normal lowercase">(optional)</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Zap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-400" />
                    <select
                      id="track"
                      name="track"
                      value={formData.track}
                      onChange={handleInputChange}
                      className={`${selectClassName} ${formData.track ? 'text-sand-100' : 'text-sand-400'}`}
                    >
                      <option value="">Select track...</option>
                      {trackOptions.map(track => (
                        <option key={track} value={track}>{track}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-sand-400">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="teamSize" className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-2">
                    Team Size <span className="text-rose-400">*</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Users className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-sand-400" />
                    <select
                      id="teamSize"
                      name="teamSize"
                      value={formData.teamSize}
                      onChange={handleInputChange}
                      className={selectClassName}
                    >
                      {[1, 2, 3, 4, 5, 6].map(size => (
                        <option key={size} value={size}>
                          {size} {size === 1 ? 'Person (Solo Hacker)' : 'Members'}
                        </option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-sand-400">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Team Skills Badges */}
              <div>
                <label className="block text-xs font-semibold text-sand-200 uppercase tracking-wider mb-3">
                  Team Strengths <span className="text-sand-400 text-[11px] font-normal lowercase">(select all that apply)</span>
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {skillOptions.map(skill => {
                    const isSelected = formData.teamSkills.includes(skill);
                    return (
                      <button
                        type="button"
                        key={skill}
                        onClick={() => handleSkillToggle(skill)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-sage-500/20 border-sage-400 text-sage-200 shadow-md shadow-sage-500/10'
                            : 'bg-[#091024]/70 border-white/10 text-sand-400 hover:text-sand-200 hover:border-white/20'
                        }`}
                      >
                        <Code className={`h-3.5 w-3.5 ${isSelected ? 'text-sage-300' : 'text-sand-400'}`} />
                        <span>{skill}</span>
                        {isSelected && <CheckCircle2 className="h-3 w-3 text-sage-300" />}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-sand-400 mt-2">
                  Missing skills trigger tailored tool recommendations (e.g. no designer → instant UI components).
                </p>
              </div>
            </div>

            {/* Error Message */}
            {submitError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {submitError}
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="glow"
                size="lg"
                disabled={isSubmitting}
                className="w-full text-base font-bold py-4 rounded-2xl"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full border-2 border-ink-900 border-t-transparent animate-spin" />
                    <span>Analyzing idea & building war room...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Rocket className="w-5 h-5" />
                    <span>Launch War Room</span>
                  </div>
                )}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default HackathonAnalysis;
