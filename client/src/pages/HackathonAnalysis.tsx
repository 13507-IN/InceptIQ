import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Rocket, Zap, Users, Clock, Code, Sparkles, ChevronDown, Target, Send } from 'lucide-react';
import { HackathonInput } from '../types';
import { apiService } from '../services/api';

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
    { value: '12', label: '12 Hours' },
    { value: '24', label: '24 Hours' },
    { value: '36', label: '36 Hours' },
    { value: '48', label: '48 Hours' }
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
      // Assuming apiService.post is not directly exposed, but we need to call /api/hackathon/analyze
      // We'll use fetch or axios. Since apiService uses a singleton with axios, let's just use it
      // if we add the method. Or just use fetch to the API_BASE_URL.
      // Wait, apiService might not have this method yet. Let's use any for now or call the api directly.
      // InceptIQ uses an axios instance inside apiService. We'll add the method to apiService.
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

  const selectShellClassName = "group relative rounded-xl border border-gray-700/70 bg-gradient-to-br from-gray-900/95 via-gray-900/85 to-gray-950/95 shadow-[0_10px_30px_rgba(0,0,0,0.24)] transition-all duration-200 hover:border-blue-400/60 focus-within:border-blue-400/70 focus-within:ring-2 focus-within:ring-blue-500/20";
  const selectClassName = "peer w-full appearance-none rounded-xl border-0 bg-transparent py-3.5 pl-11 pr-12 text-sm font-medium [color-scheme:dark] [&>option]:bg-[#0b1220] [&>option]:text-gray-100 focus:outline-none";

  return (
    <motion.div
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Header */}
      <motion.div
        className="text-center mb-12"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="flex items-center justify-center mb-4">
          <div className="p-3 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full relative overflow-hidden group">
            <div className="absolute inset-0 bg-white/20 animate-pulse group-hover:bg-white/30 transition-colors"></div>
            <Rocket className="h-8 w-8 text-white relative z-10" />
            <Sparkles className="h-4 w-4 text-purple-200 absolute top-1 right-1" />
          </div>
        </div>
        <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-300 to-indigo-300 bg-clip-text text-transparent mb-4">
          Hackathon War Room
        </h1>
        <p className="text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">
          Your AI-powered hackathon companion. Get a build plan, demo script, and pitch strategy in seconds.
        </p>
      </motion.div>

      {/* Form */}
      <motion.form
        onSubmit={handleSubmit}
        className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-xl rounded-2xl shadow-2xl p-8 md:p-10 border border-gray-700/50"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {/* Basic Information */}
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 bg-gradient-to-b from-purple-500 to-indigo-400 rounded-full"></div>
            <h2 className="text-2xl font-bold text-white">The Idea</h2>
          </div>

          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <label htmlFor="ideaTitle" className="block text-sm font-medium text-gray-300 mb-2">
                Idea Title <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="ideaTitle"
                name="ideaTitle"
                value={formData.ideaTitle}
                onChange={handleInputChange}
                placeholder="e.g., CodeCompanion AI"
                className={`w-full bg-gray-900/50 border text-white placeholder-gray-600 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 transition-all ${
                  errors.ideaTitle ? 'border-red-500 focus:ring-red-500/20' : 'border-gray-700 focus:border-purple-500 focus:ring-purple-500/20'
                }`}
              />
              {errors.ideaTitle && <p className="text-red-400 text-sm mt-2">{errors.ideaTitle}</p>}
            </motion.div>

            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }}>
              <label htmlFor="ideaDescription" className="block text-sm font-medium text-gray-300 mb-2">
                Idea Description <span className="text-red-400">*</span>
              </label>
              <textarea
                id="ideaDescription"
                name="ideaDescription"
                value={formData.ideaDescription}
                onChange={handleInputChange}
                rows={5}
                placeholder="What are you building? What problem does it solve? Who is it for?"
                className={`w-full bg-gray-900/50 border text-white placeholder-gray-600 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 transition-all resize-none ${
                  errors.ideaDescription ? 'border-red-500 focus:ring-red-500/20' : 'border-gray-700 focus:border-purple-500 focus:ring-purple-500/20'
                }`}
              />
              {errors.ideaDescription && <p className="text-red-400 text-sm mt-2">{errors.ideaDescription}</p>}
            </motion.div>
            
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
              <label htmlFor="targetMarket" className="block text-sm font-medium text-gray-300 mb-2">
                Target Market <span className="text-gray-500 text-xs ml-1">(Optional)</span>
              </label>
              <div className="relative">
                <Target className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  id="targetMarket"
                  name="targetMarket"
                  value={formData.targetMarket}
                  onChange={handleInputChange}
                  placeholder="Who will use this? e.g., College students, small businesses"
                  className="w-full bg-gray-900/50 border border-gray-700 text-white placeholder-gray-600 rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
                />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Hackathon Details */}
        <motion.div className="mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 bg-gradient-to-b from-blue-500 to-cyan-400 rounded-full"></div>
            <h2 className="text-2xl font-bold text-white">Hackathon Details</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <label htmlFor="duration" className="block text-sm font-medium text-gray-300 mb-2">
                Hackathon Duration <span className="text-red-400">*</span>
              </label>
              <div className={selectShellClassName}>
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 group-focus-within:text-purple-400" />
                <select
                  id="duration"
                  name="duration"
                  value={formData.duration}
                  onChange={handleInputChange}
                  className={`${selectClassName} text-white`}
                >
                  {durationOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                  <ChevronDown className="h-4 w-4 text-gray-400 group-focus-within:text-purple-400" />
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
              <label htmlFor="track" className="block text-sm font-medium text-gray-300 mb-2">
                Track / Theme <span className="text-gray-500 text-xs ml-1">(Optional)</span>
              </label>
              <div className={selectShellClassName}>
                <Zap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 group-focus-within:text-purple-400" />
                <select
                  id="track"
                  name="track"
                  value={formData.track}
                  onChange={handleInputChange}
                  className={`${selectClassName} ${formData.track ? 'text-white' : 'text-gray-400'}`}
                >
                  <option value="">Select a track</option>
                  {trackOptions.map(track => (
                    <option key={track} value={track}>{track}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                  <ChevronDown className="h-4 w-4 text-gray-400 group-focus-within:text-purple-400" />
                </div>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
              <label htmlFor="teamSize" className="block text-sm font-medium text-gray-300 mb-2">
                Team Size <span className="text-red-400">*</span>
              </label>
              <div className={selectShellClassName}>
                <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 group-focus-within:text-purple-400" />
                <select
                  id="teamSize"
                  name="teamSize"
                  value={formData.teamSize}
                  onChange={handleInputChange}
                  className={`${selectClassName} text-white`}
                >
                  {[1, 2, 3, 4, 5, 6].map(size => (
                    <option key={size} value={size}>{size} {size === 1 ? 'Person' : 'People'}</option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                  <ChevronDown className="h-4 w-4 text-gray-400 group-focus-within:text-purple-400" />
                </div>
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }}>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Team Skills <span className="text-gray-500 text-xs ml-1">(Select all that apply)</span>
            </label>
            <div className="flex flex-wrap gap-3">
              {skillOptions.map(skill => (
                <button
                  type="button"
                  key={skill}
                  onClick={() => handleSkillToggle(skill)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                    formData.teamSkills.includes(skill)
                      ? 'bg-purple-500/20 border-purple-500 text-purple-200 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                      : 'bg-gray-900/50 border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}
                >
                  <Code className="h-4 w-4" />
                  {skill}
                </button>
              ))}
            </div>
          </motion.div>
        </motion.div>

        {/* Error */}
        {submitError && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
            <p className="text-red-300 text-sm">{submitError}</p>
          </motion.div>
        )}

        {/* Submit */}
        <motion.div className="flex flex-col items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}>
          <motion.button
            type="submit"
            disabled={isSubmitting}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-4 px-8 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-lg shadow-lg hover:shadow-purple-500/25"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                AI is analyzing your hackathon idea...
              </>
            ) : (
              <>
                <Rocket className="h-5 w-5" />
                🚀 Generate War Room
              </>
            )}
          </motion.button>
        </motion.div>
      </motion.form>
    </motion.div>
  );
};

export default HackathonAnalysis;
