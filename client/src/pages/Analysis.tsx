import StartupDetails from '../components/StartupDetails';
import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  FileUp,
  CheckCircle,
  ChevronDown,
  Briefcase,
  Building2,
  Wallet,
  Clock3
} from 'lucide-react';
import { motion } from 'framer-motion';
import * as pdfjsLib from 'pdfjs-dist';
import { StartupIdea, FormErrors } from '../types';
import { apiService } from '../services/api';

// Configure pdf.js worker and fonts
pdfjsLib.GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL || ''}/pdf.worker.min.mjs`;

// For better PDF text extraction, try to set standard font data URL
// This helps pdf.js locate font data when the public URL has standard_fonts
try {
  const publicUrl = process.env.PUBLIC_URL || '';
  if (publicUrl) {
    (pdfjsLib.GlobalWorkerOptions as any).standardFontDataUrl = `${publicUrl}/standard_fonts/`;
  }
} catch (e) {
  // Fallback: continue without explicit font data URL
  // pdf.js will attempt to use default paths
}

const Analysis: React.FC = () => {
  const navigate = useNavigate();
  const formSectionRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState<StartupIdea>({
    ideaTitle: '',
    ideaDescription: '',
    targetMarket: '',
    businessModel: '',
    industry: '',
    budget: '',
    timeline: '',
    logoUrl: '',
    coverImageUrl: ''
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  const [pdfFileName, setPdfFileName] = useState<string>('');
  const [pdfProcessedCount, setPdfProcessedCount] = useState(0);
  const [logoUploading, setLogoUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const businessModelLabels: Record<string, string> = {
    subscription: 'Subscription/SaaS',
    marketplace: 'Marketplace',
    ecommerce: 'E-commerce',
    freemium: 'Freemium',
    advertising: 'Advertising',
    transaction: 'Transaction-based',
    licensing: 'Licensing',
    other: 'Other'
  };
  const industryLabels: Record<string, string> = {
    technology: 'Technology',
    healthcare: 'Healthcare',
    finance: 'Finance',
    education: 'Education',
    retail: 'Retail',
    manufacturing: 'Manufacturing',
    services: 'Services',
    entertainment: 'Entertainment',
    other: 'Other'
  };
  const [searchEnabled, setSearchEnabled] = useState(false);
  const checkedSearch = useRef(false);
  const advanced = formData.advanced || {};
  const currency = advanced.currency || 'INR';
  const advancedCount = Object.values(advanced).filter(v => v !== '').length +
    [formData.targetMarket, formData.businessModel, formData.industry, formData.budget, formData.timeline].filter(Boolean).length;
  const budgetLabels: Record<string, string> = {
    'under-10k': `Under ${currency} 10,000`,
    '10k-50k': `${currency} 10,000 - ${currency} 50,000`,
    '50k-100k': `${currency} 50,000 - ${currency} 100,000`,
    '100k-500k': `${currency} 100,000 - ${currency} 500,000`,
    '500k-1m': `${currency} 500,000 - ${currency} 1,000,000`,
    'over-1m': `Over ${currency} 1,000,000`
  };
  const timelineLabels: Record<string, string> = {
    '3-months': 'Within 3 months',
    '6-months': '3-6 months',
    '1-year': '6-12 months',
    'over-1-year': 'Over 1 year'
  };
  const getLabel = (value: string | undefined, map: Record<string, string>) => {
    if (!value) return 'Not set';
    return map[value] || value;
  };
  const requiredFields = [
    { key: 'ideaTitle', label: 'Idea title', value: formData.ideaTitle.trim(), minLength: 3 },
    { key: 'ideaDescription', label: 'Description', value: formData.ideaDescription.trim(), minLength: 10 }
  ];
  const completedRequired = requiredFields.filter((field) => field.value.length >= field.minLength).length;
  const completionPct = Math.round((completedRequired / requiredFields.length) * 100);
  const trimmedDescription = formData.ideaDescription.trim();
  const descriptionPreview = trimmedDescription
    ? `${trimmedDescription.slice(0, 160)}${trimmedDescription.length > 160 ? '...' : ''}`
    : 'Not set';
  const summaryRows = [
    { label: 'Idea title', value: formData.ideaTitle.trim() || 'Not set' },
    { label: 'Idea description', value: descriptionPreview },
    { label: 'Target market', value: formData.targetMarket?.trim() || 'Not set' },
    { label: 'Business model', value: getLabel(formData.businessModel, businessModelLabels) },
    { label: 'Industry', value: getLabel(formData.industry, industryLabels) },
    { label: 'Budget range', value: getLabel(formData.budget, budgetLabels) },
    { label: 'Timeline', value: getLabel(formData.timeline, timelineLabels) },
    {
      label: 'Brand assets',
      value: formData.logoUrl || formData.coverImageUrl ? 'Uploaded' : 'Not added'
    }
  ].filter(row => row.value !== 'Not set' && row.value !== 'Not added');
  const selectShellClassName =
    'group relative rounded-xl border border-gray-700 bg-gray-900/50 hover:border-blue-400/60 focus-within:border-blue-400';
  const selectClassName =
    'analysis-select peer w-full appearance-none rounded-xl border-0 bg-transparent py-3.5 pl-11 pr-12 text-sm font-medium [color-scheme:dark] [&>option]:bg-[#0b1220] [&>option]:text-gray-100 [&>option]:py-2 [&>option:checked]:bg-blue-600 [&>option:checked]:text-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60';
  const getSelectTextClassName = (value?: string) => (value ? 'text-gray-100' : 'text-gray-400');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.ideaTitle.trim()) {
      newErrors.ideaTitle = 'Idea title is required';
    } else if (formData.ideaTitle.trim().length < 3) {
      newErrors.ideaTitle = 'Title must be at least 3 characters long';
    }
    if (!formData.ideaDescription.trim()) {
      newErrors.ideaDescription = 'Idea description is required';
    } else if (formData.ideaDescription.trim().length < 10) {
      newErrors.ideaDescription = 'Description must be at least 10 characters long';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const extractTextFromPdf = async (file: File) => {
    try {
      setIsProcessingPdf(true);
      const arrayBuffer = await file.arrayBuffer();
      
      // Configure document options - use lenient settings for text extraction
      // The key is to disable strict font validation which requires external font data
      const docOptions: any = { 
        data: arrayBuffer,
        disableAutoFetch: true,  // Don't auto-fetch missing resources
        rangeChunkSize: 65536,
      };

      // Try with full options first
      let pdf: any;
      try {
        docOptions.standardFontDataUrl = `${process.env.PUBLIC_URL || ''}/standard_fonts/`;
        pdf = await pdfjsLib.getDocument(docOptions).promise;
      } catch (docError: any) {
        // If strict mode fails, retry with minimal options
        const minimalOptions: any = { data: arrayBuffer };
        console.warn('⚠️ Retrying PDF parsing with minimal settings...');
        pdf = await pdfjsLib.getDocument(minimalOptions).promise;
      }

      let fullText = '';

      for (let i = 1; i <= pdf.numPages; i++) {
        try {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => (item.str ? item.str : ''))
            .join(' ');
          fullText += pageText + ' ';
        } catch (pageError) {
          console.warn(`⚠️ Failed to extract text from page ${i}, continuing...`);
          continue;
        }
      }

      if (!fullText.trim()) {
        throw new Error('No text could be extracted from the PDF. Please make sure the PDF contains selectable text (not scanned images).');
      }

      console.log(`✅ Extracted ${fullText.length} characters from PDF`);
      const result = await apiService.extractFormFieldsFromPdf(fullText);

      if (result.success && result.data) {
        const updates: Partial<StartupIdea> = {};
        let fieldCount = 0;

        Object.keys(result.data).forEach((key: string) => {
          if (key === 'advanced' && result.data.advanced) {
            const imported = Object.entries(result.data.advanced).map(([k, v]) => [k, String(v)]);
            updates.advanced = { ...Object.fromEntries(imported), ...advanced };
            fieldCount += imported.length;
          } else if (['ideaTitle','ideaDescription','targetMarket','businessModel','industry','budget','timeline'].includes(key)
            && typeof result.data[key] === 'string' && result.data[key].trim()) {
            updates[key as keyof StartupIdea] = result.data[key];
            fieldCount++;
          }
        });

        setFormData(prev => ({ ...prev, ...updates }));
        setPdfFileName(file.name);
        setPdfProcessedCount(fieldCount);
        setSubmitError(null);

        setTimeout(() => {
          formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 300);
      } else {
        throw new Error(result.message || 'Failed to extract form fields');
      }
    } catch (error) {
      console.error('PDF extraction failed:', error);
      setSubmitError(`Failed to extract fields: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessingPdf(false);
    }
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setSubmitError('Please upload a valid PDF file.');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setSubmitError('PDF file must be smaller than 10MB.');
        return;
      }
      extractTextFromPdf(file);
    }
  };

  const validateImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      return 'Please upload a valid image file.';
    }
    if (file.size > 5 * 1024 * 1024) {
      return 'Image must be smaller than 5MB.';
    }
    return null;
  };

  const handleImageUpload = async (type: 'logo' | 'cover', file: File) => {
    const errorMessage = validateImageFile(file);
    if (errorMessage) {
      type === 'logo' ? setLogoError(errorMessage) : setCoverError(errorMessage);
      return;
    }

    if (type === 'logo') {
      setLogoUploading(true);
      setLogoError(null);
    } else {
      setCoverUploading(true);
      setCoverError(null);
    }

    try {
      const result = await apiService.uploadAnalysisImages(
        type === 'logo' ? { logo: file } : { cover: file }
      );

      if (type === 'logo') {
        setFormData(prev => ({ ...prev, logoUrl: result.logoUrl || '' }));
      } else {
        setFormData(prev => ({ ...prev, coverImageUrl: result.coverImageUrl || '' }));
      }
    } catch (error: any) {
      const message = error.message || 'Failed to upload image.';
      type === 'logo' ? setLogoError(message) : setCoverError(message);
    } finally {
      type === 'logo' ? setLogoUploading(false) : setCoverUploading(false);
    }
  };

  const handleImageRemove = (type: 'logo' | 'cover') => {
    if (type === 'logo') {
      setFormData(prev => ({ ...prev, logoUrl: '' }));
      setLogoError(null);
    } else {
      setFormData(prev => ({ ...prev, coverImageUrl: '' }));
      setCoverError(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    if (isProcessingPdf || logoUploading || coverUploading) {
      setSubmitError('Please wait for image uploads to finish.');
      return;
    }

    // Navigate to the SSE streaming page — it opens the connection and
    // shows live progress, then auto-redirects to /results/:id when done.
    navigate('/analysis/stream', { state: { ideaData: formData } });
  };

  return (
    <div className="site-width py-5 sm:py-8">
      <h1 className="workspace-title">New analysis</h1>
      <p className="text-gray-300 mt-2 mb-5">Start with a title and description. Everything else is optional.</p>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="min-w-0">
          <form onSubmit={handleSubmit} className="workspace-panel">
            <label className="flex items-center gap-4 mb-5 p-3 bg-blue-900/20 rounded-xl border border-dashed border-blue-400/60 hover:border-blue-300 focus-within:ring-2 cursor-pointer">
              <FileUp className="text-blue-300 shrink-0" size={22} />
              <span className="min-w-0 text-sm text-gray-300">
                <span className="block text-base text-blue-200 font-medium truncate mb-1">
                  {isProcessingPdf ? 'Processing PDF…' : pdfFileName || 'Import a PDF'}
                </span>
                Use a pitch deck to fill the form.
              </span>
              <input type="file" className="sr-only" accept=".pdf" onChange={handlePdfUpload} disabled={isProcessingPdf} />
            </label>

            {/* Success Message */}
            {pdfProcessedCount > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 p-4 bg-green-900/30 border border-green-500/50 rounded-lg flex items-center gap-3"
              >
                <CheckCircle className="h-5 w-5 text-green-400 flex-shrink-0" />
                <p className="text-green-300 text-sm font-medium">
                  Successfully extracted <strong>{pdfProcessedCount}</strong> field{pdfProcessedCount !== 1 ? 's' : ''} from your PDF. Review any imported advanced details before submitting.
                </p>
              </motion.div>
            )}

            {/* Your idea */}
            <div className="mb-5 scroll-mt-24" ref={formSectionRef}>
              <div className="space-y-4">
                {/* Title */}
                <div>
                  <label htmlFor="ideaTitle" className="block text-sm font-medium text-gray-300 mb-2">
                    Idea title <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    id="ideaTitle"
                    name="ideaTitle"
                    value={formData.ideaTitle}
                    onChange={handleInputChange}
                    placeholder="e.g. Bike repair bookings"
                    maxLength={200}
                    className={`w-full bg-gray-900/50 border text-white placeholder-gray-400 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 transition-all ${errors.ideaTitle ? 'border-red-500 focus:ring-red-500/20' : 'border-gray-700 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                  />
                  {errors.ideaTitle && <p className="text-red-400 text-sm mt-2">{errors.ideaTitle}</p>}
                  <p className="text-gray-400 text-sm mt-2">{formData.ideaTitle.length}/200 characters</p>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="ideaDescription" className="block text-sm font-medium text-gray-300 mb-2">
                    Description <span className="text-red-400">*</span>
                  </label>
                  <textarea
                    id="ideaDescription"
                    name="ideaDescription"
                    value={formData.ideaDescription}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder="Who has the problem, and how will you solve it?"
                    maxLength={5000}
                    className={`w-full bg-gray-900/50 border text-white placeholder-gray-400 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 transition-all resize-none ${errors.ideaDescription ? 'border-red-500 focus:ring-red-500/20' : 'border-gray-700 focus:border-blue-500 focus:ring-blue-500/20'
                      }`}
                  />
                  {errors.ideaDescription && <p className="text-red-400 text-sm mt-2">{errors.ideaDescription}</p>}
                  <p className="text-gray-400 text-sm mt-2">{formData.ideaDescription.length}/5000 characters</p>
                </div>
              </div>
            </div>

            <details className="mb-5 border-y border-gray-700" onToggle={event => {
              if (event.currentTarget.open && !checkedSearch.current) {
                checkedSearch.current = true;
                apiService.getResearchAvailability().then(setSearchEnabled).catch(() => setSearchEnabled(false));
              }
            }}>
              <summary className="cursor-pointer py-4 text-base font-medium text-white">
                Advanced startup details <span className="text-sm text-gray-400">(optional{advancedCount ? ', ' + advancedCount + ' filled' : ''})</span>
              </summary>
              <p className="mb-5 text-sm text-gray-300">Fill in only what you know. Closing this section keeps your answers for the report.</p>
            {/* Market and planning */}
            <motion.div className="mb-10">
              <div className="flex items-center gap-2 mb-6">
                <h2 className="text-xl font-medium text-white">Market and planning</h2>
              </div>
              <p className="text-gray-400 mb-6">Your launch budget uses the currency selected under Pricing and costs.</p>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="targetMarket" className="block text-sm font-medium text-gray-300 mb-2">Target Market</label>
                  <input type="text" id="targetMarket" name="targetMarket" value={formData.targetMarket} onChange={handleInputChange} placeholder="e.g., Health-conscious millennials" className="w-full bg-gray-900/50 border border-gray-700 text-white placeholder-gray-400 rounded-lg py-3 px-4 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all" />
                </div>

                <div>
                  <label htmlFor="businessModel" className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-300">Business Model</span>
                    <span className="sr-only">Optional</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors duration-200 group-hover:text-blue-300 group-focus-within:text-blue-300" />
                    <select id="businessModel" name="businessModel" value={formData.businessModel} onChange={handleInputChange} className={`${selectClassName} ${getSelectTextClassName(formData.businessModel)}`}>
                      <option value="">Select a business model</option>
                      <option value="subscription">Subscription/SaaS</option>
                      <option value="marketplace">Marketplace</option>
                      <option value="ecommerce">E-commerce</option>
                      <option value="freemium">Freemium</option>
                      <option value="advertising">Advertising</option>
                      <option value="transaction">Transaction-based</option>
                      <option value="licensing">Licensing</option>
                      <option value="other">Other</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <ChevronDown className="h-4 w-4 text-gray-400 transition-all duration-200 group-hover:text-gray-200 group-focus-within:text-blue-300 group-focus-within:-rotate-180" />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="industry" className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-300">Industry</span>
                    <span className="sr-only">Optional</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors duration-200 group-hover:text-blue-300 group-focus-within:text-blue-300" />
                    <select id="industry" name="industry" value={formData.industry} onChange={handleInputChange} className={`${selectClassName} ${getSelectTextClassName(formData.industry)}`}>
                      <option value="">Select an industry</option>
                      <option value="technology">Technology</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="finance">Finance</option>
                      <option value="education">Education</option>
                      <option value="retail">Retail</option>
                      <option value="manufacturing">Manufacturing</option>
                      <option value="services">Services</option>
                      <option value="entertainment">Entertainment</option>
                      <option value="other">Other</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <ChevronDown className="h-4 w-4 text-gray-400 transition-all duration-200 group-hover:text-gray-200 group-focus-within:text-blue-300 group-focus-within:-rotate-180" />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="budget" className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-300">Initial Budget Range</span>
                    <span className="sr-only">Optional</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Wallet className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors duration-200 group-hover:text-blue-300 group-focus-within:text-blue-300" />
                    <select id="budget" name="budget" value={formData.budget} onChange={handleInputChange} className={`${selectClassName} ${getSelectTextClassName(formData.budget)}`}>
                      <option value="">Select budget range</option>
                      {Object.entries(budgetLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <ChevronDown className="h-4 w-4 text-gray-400 transition-all duration-200 group-hover:text-gray-200 group-focus-within:text-blue-300 group-focus-within:-rotate-180" />
                    </div>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="timeline" className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-300">Expected Timeline to Market</span>
                    <span className="sr-only">Optional</span>
                  </label>
                  <div className={selectShellClassName}>
                    <Clock3 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 transition-colors duration-200 group-hover:text-blue-300 group-focus-within:text-blue-300" />
                    <select id="timeline" name="timeline" value={formData.timeline} onChange={handleInputChange} className={`${selectClassName} ${getSelectTextClassName(formData.timeline)}`}>
                      <option value="">Select timeline</option>
                      <option value="3-months">Within 3 months</option>
                      <option value="6-months">3-6 months</option>
                      <option value="1-year">6-12 months</option>
                      <option value="over-1-year">Over 1 year</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                      <ChevronDown className="h-4 w-4 text-gray-400 transition-all duration-200 group-hover:text-gray-200 group-focus-within:text-blue-300 group-focus-within:-rotate-180" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            <StartupDetails values={advanced} searchEnabled={searchEnabled} onChange={(key, value) =>
              setFormData(prev => ({ ...prev, advanced: { ...prev.advanced, [key]: value } }))} />
            <details className="group mb-5 border-t border-gray-700 pt-4">
              <summary className="flex items-center justify-between gap-3 list-none cursor-pointer text-white hover:text-blue-200">
                <h2 className="text-xl font-medium">Logo and cover image <span className="text-sm text-gray-400">(optional)</span></h2>
                <ChevronDown size={18} className="group-open:rotate-180" />
              </summary>
              <p className="my-4 text-sm text-gray-300">Uploaded images appear in the pitch deck and PDF.</p>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-4 bg-gray-900/50 border border-gray-700 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-200">Logo</div>
                      <div className="text-xs text-gray-400">Square or horizontal PNG/JPG</div>
                    </div>
                    {formData.logoUrl && (
                      <button
                        type="button"
                        onClick={() => handleImageRemove('logo')}
                        className="text-xs text-red-300 hover:text-red-200"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {formData.logoUrl ? (
                    <div className="flex items-center gap-4">
                      <img
                        src={formData.logoUrl}
                        alt="Logo preview"
                        className="h-16 w-16 rounded-lg object-cover border border-gray-700"
                      />
                      <div className="text-xs text-gray-400">Logo uploaded</div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer focus-within:ring-2 bg-gray-950/40 hover:border-blue-400/70 transition-all">
                      <span className="text-xs text-gray-300">
                        {logoUploading ? 'Uploading...' : 'Click to upload logo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload('logo', file);
                        }}
                        disabled={logoUploading}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {logoError && <p className="text-xs text-red-300 mt-2">{logoError}</p>}
                </div>

                <div className="p-4 bg-gray-900/50 border border-gray-700 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-200">Cover Image</div>
                      <div className="text-xs text-gray-400">Wide hero image for slides</div>
                    </div>
                    {formData.coverImageUrl && (
                      <button
                        type="button"
                        onClick={() => handleImageRemove('cover')}
                        className="text-xs text-red-300 hover:text-red-200"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {formData.coverImageUrl ? (
                    <div className="flex items-center gap-4">
                      <img
                        src={formData.coverImageUrl}
                        alt="Cover preview"
                        className="h-16 w-28 rounded-lg object-cover border border-gray-700"
                      />
                      <div className="text-xs text-gray-400">Cover uploaded</div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-gray-600 rounded-xl cursor-pointer focus-within:ring-2 bg-gray-950/40 hover:border-blue-400/70 transition-all">
                      <span className="text-xs text-gray-300">
                        {coverUploading ? 'Uploading...' : 'Click to upload cover image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload('cover', file);
                        }}
                        disabled={coverUploading}
                        className="sr-only"
                      />
                    </label>
                  )}
                  {coverError && <p className="text-xs text-red-300 mt-2">{coverError}</p>}
                </div>
              </div>
            </details>

            </details>

            {/* Error */}
            {submitError && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
                <p className="text-red-300 text-sm">{submitError}</p>
              </motion.div>
            )}

            {/* Submit */}
            <motion.div className="flex flex-col items-center">
              <motion.button
                type="submit"
                disabled={isProcessingPdf || logoUploading || coverUploading}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-7 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Send className="h-5 w-5" />
                Start analysis
              </motion.button>
              <p className="text-gray-400 text-sm mt-4 text-center max-w-md">
                Get a demand assessment, financial scenarios and a 90-day plan.
              </p>
            </motion.div>
          </form>
        </div>

        <aside className="space-y-5 min-w-0">
          <div className="workspace-panel">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-medium text-gray-200">Readiness</h3>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full border whitespace-nowrap ${completionPct === 100
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-blue-500/10 text-blue-200 border-blue-500/30'
                  }`}
              >
                {completionPct}% complete
              </span>
            </div>
            <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-400"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <div className="mt-3 text-xs text-gray-400">
              {completedRequired} of {requiredFields.length} required fields ready
            </div>
            <div className="mt-4 space-y-2">
              {requiredFields.map((field) => {
                const complete = field.value.length >= field.minLength;
                return (
                  <div key={field.key} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-gray-300">
                      {complete ? (
                        <CheckCircle className="h-4 w-4 text-emerald-300" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-gray-600" />
                      )}
                      <span>{field.label}</span>
                    </div>
                    <span className={`text-xs ${complete ? 'text-emerald-300' : 'text-gray-400'}`}>
                      {complete ? 'Ready' : 'Required'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {summaryRows.length > 0 && <div className="workspace-panel">
            <h3 className="text-base font-medium text-gray-200">Your answers</h3>
            <div className="mt-3 space-y-3 text-sm">
              {summaryRows.map((row) => (
                <div key={row.label}>
                  <div className="text-xs text-gray-400">{row.label}</div>
                  <div className="text-gray-200 break-words">{row.value}</div>
                </div>
              ))}
            </div>
          </div>}

          <div className="workspace-panel">
            <h3 className="text-base font-medium text-gray-200">Tips for stronger results</h3>
            <ul className="mt-3 space-y-3 text-sm text-gray-300">
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-300 mt-0.5 shrink-0" />
                <span>Explain the customer pain and why now is the right time.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-300 mt-0.5 shrink-0" />
                <span>Be specific about your first target market and go-to-market path.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-300 mt-0.5 shrink-0" />
                <span>A budget and timeline help tailor your 90-day plan.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Analysis;

