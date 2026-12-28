import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, ExternalLink, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { apiService } from "../services/api";
import StartupReport from "../components/StartupReport";
import LoadingSpinner from "../components/LoadingSpinner";

const SharedResults: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [analysisInput, setAnalysisInput] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  useEffect(() => {
    if (token) fetchSharedData(token);
  }, [token]);

  const fetchSharedData = async (shareToken: string) => {
    try {
      setLoading(true);
      const response = await apiService.getSharedAnalysis(shareToken);
      const full = response?.data ?? response ?? null;
      const resolved = full?.analysis ?? full ?? null;

      if (!resolved) {
        setError("Analysis data not found.");
        return;
      }

      setAnalysisData(resolved);
      setAnalysisInput(response?.input || full?.input || null);
      setExpiresAt(response?.expiresAt || null);
    } catch (err: any) {
      setError(err.message || "Unable to load shared analysis.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading shared analysis..." />;

  if (error || !analysisData)
    return (
      <div className="flex flex-col justify-center items-center h-screen px-4">
        <div className="bg-gray-800/60 border border-gray-700 rounded-2xl p-8 max-w-md w-full text-center">
          <AlertCircle className="w-14 h-14 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-100 mb-2">Link Unavailable</h2>
          <p className="text-gray-400 mb-6">{error || "This shared analysis could not be loaded."}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-emerald-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-emerald-700 transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            Go to InceptIQ
          </Link>
        </div>
      </div>
    );

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <motion.div
      className="max-w-6xl mx-auto px-6 py-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Shared Banner */}
      <motion.div
        variants={itemVariants}
        className="mb-6 bg-gradient-to-r from-blue-900/30 to-emerald-900/30 border border-blue-500/20 rounded-xl p-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <ExternalLink className="h-5 w-5 text-blue-300" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-blue-200">Shared Analysis Report</h3>
              <p className="text-xs text-gray-400">
                This analysis was shared via InceptIQ.
                {expiresAt && (
                  <span className="inline-flex items-center gap-1 ml-2">
                    <Clock className="h-3 w-3" />
                    Expires {new Date(expiresAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </span>
                )}
              </p>
            </div>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-semibold bg-gradient-to-r from-blue-600 to-emerald-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-emerald-700 transition-all"
          >
            Sign up for free
            <ArrowLeft className="h-3 w-3 rotate-180" />
          </Link>
        </div>
      </motion.div>

      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-8"
      >
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
            {analysisInput?.ideaTitle || 'Startup Analysis Results'}
          </h1>
          {analysisInput?.ideaDescription && (
            <p className="text-gray-400 mt-2 text-sm max-w-2xl line-clamp-3">
              {analysisInput.ideaDescription}
            </p>
          )}
        </div>
      </motion.div>

      <StartupReport key={token} report={analysisData} shared />

      {/* CTA Footer */}
      <motion.div
        variants={itemVariants}
        className="mt-10 text-center bg-gradient-to-r from-blue-900/20 to-emerald-900/20 border border-blue-500/20 rounded-xl p-8"
      >
        <h3 className="text-xl font-semibold text-white mb-2">Want to analyze your own startup idea?</h3>
        <p className="text-gray-400 mb-4 text-sm">
          Sign up for free and get AI-powered analysis, PDF reports, pitch decks, and more.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-emerald-600 text-white px-8 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-emerald-700 transition-all"
        >
          Get Started Free
          <ArrowLeft className="h-4 w-4 rotate-180" />
        </Link>
      </motion.div>
    </motion.div>
  );
};

export default SharedResults;
