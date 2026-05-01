/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Camera, 
  Sparkles, 
  ChevronRight, 
  Settings, 
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Brain,
  History,
  Target,
  Search,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeQuestions, AnalysisResult, AnalyzedQuestion, generateAnswer, updateApiKey } from './services/GeminiService';
import { cn } from './lib/utils';
import Markdown from 'react-markdown';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { X } from 'lucide-react';

export default function App() {
  const [inputText, setInputText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'input' | 'results'>('input');
  const [selectedQuestion, setSelectedQuestion] = useState<AnalyzedQuestion | null>(null);
  const [isGeneratingAnswer, setIsGeneratingAnswer] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(() => {
    return localStorage.getItem('predictx_theme') || 'classic';
  });
  const [userApiKey, setUserApiKey] = useState(() => {
    return localStorage.getItem('predictx_api_key') || '';
  });
  const [history, setHistory] = useState<{ id: string; date: string; result: AnalysisResult; title: string }[]>(() => {
    const saved = localStorage.getItem('predictx_history');
    return saved ? JSON.parse(saved) : [];
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync history to local storage
  React.useEffect(() => {
    localStorage.setItem('predictx_history', JSON.stringify(history));
  }, [history]);

  // Apply theme
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('predictx_theme', currentTheme);
  }, [currentTheme]);

  const themes = [
    { id: 'classic', name: 'Classic', bg: '#E4E3E0', fg: '#141414' },
    { id: 'midnight', name: 'Midnight', bg: '#09090b', fg: '#fafafa' },
    { id: 'blueprint', name: 'Blueprint', bg: '#f8fafc', fg: '#2563eb' },
    { id: 'sepia', name: 'Sepia', bg: '#faf7f2', fg: '#433422' },
    { id: 'obsidian', name: 'Obsidian', bg: '#020617', fg: '#38bdf8' },
  ];

  const addToHistory = (analysis: AnalysisResult) => {
    const title = analysis.questions[0]?.originalText.slice(0, 30) + '...';
    const newSession = {
      id: `session-${Date.now()}`,
      date: new Date().toLocaleString(),
      result: analysis,
      title: title || 'Unnamed Analysis'
    };
    setHistory(prev => [newSession, ...prev].slice(0, 10)); // Keep last 10
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError("Please upload an image file.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const base64 = await convertToBase64(file);
      const data = await analyzeQuestions({ imageBase64: base64, mimeType: file.type });
      setResult(data);
      addToHistory(data);
      if (window.innerWidth < 1024) setActiveTab('results');
    } catch (err) {
      console.error(err);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleTextAnalysis = async () => {
    if (!inputText.trim()) return;

    setIsAnalyzing(true);
    setResult(null); // Clear previous results
    setError(null);

    try {
      const data = await analyzeQuestions({ text: inputText });
      setResult(data);
      addToHistory(data);
      if (window.innerWidth < 1024) setActiveTab('results');
    } catch (err) {
      console.error(err);
      setError("Failed to analyze text. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleQuestionClick = async (question: AnalyzedQuestion) => {
    if (question.answer) {
      setSelectedQuestion(question);
      return;
    }

    setIsGeneratingAnswer(true);
    setSelectedQuestion(question);
    
    try {
      const answer = await generateAnswer(question.originalText);
      
      // Update result with the generated answer
      if (result) {
        const updatedQuestions = result.questions.map(q => 
          q.id === question.id ? { ...q, answer } : q
        );
        setResult({ ...result, questions: updatedQuestions });
        setSelectedQuestion({ ...question, answer });
      }
    } catch (err) {
      console.error(err);
      setError("Failed to generate answer. Please try again.");
    } finally {
      setIsGeneratingAnswer(false);
    }
  };

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleApiKeyChange = (key: string) => {
    setUserApiKey(key);
    updateApiKey(key || "AIzaSyDT038NtjcKKYsiJDbiGT0CJVBpgYFR4zc");
  };

  const getBTCode = (level: string) => {
    const mapping: Record<string, string> = {
      'Remember': 'BT-1',
      'Understand': 'BT-2',
      'Apply': 'BT-3',
      'Analyze': 'BT-4',
      'Evaluate': 'BT-5',
      'Create': 'BT-6'
    };
    return mapping[level] || level;
  };

  const getBTColor = (level: string) => {
    const colors: Record<string, string> = {
      'Remember': '#94a3b8',
      'Understand': '#60a5fa',
      'Apply': '#4ade80',
      'Analyze': '#facc15',
      'Evaluate': '#fb923c',
      'Create': '#f87171'
    };
    return colors[level] || '#cbd5e1';
  };

  const chartData = result ? Object.entries(result.summary.coDistribution || {}).map(([name, value]) => ({ name, value })) : [];
  const btData = result ? Object.entries(result.summary.btDistribution || {}).map(([name, value]) => ({ name, value })) : [];

  return (
    <div className="min-h-screen bg-theme-bg text-theme-fg font-sans selection:bg-theme-fg selection:text-theme-bg transition-colors duration-300">
      {/* Navbar */}
      <nav className="border-b border-theme-border px-4 md:px-6 py-4 flex justify-between items-center sticky top-0 bg-theme-bg/80 backdrop-blur-sm z-50 transition-colors">
        <div className="flex items-center gap-2">
          <Brain className="w-6 h-6 md:w-8 md:h-8" />
          <span className="text-lg md:text-xl font-bold tracking-tighter uppercase">PredictX</span>
        </div>
        <div className="hidden md:flex gap-8 text-[11px] font-medium uppercase tracking-widest opacity-60">
          <a href="#" className="hover:opacity-100 transition-opacity">Methodology</a>
          <button 
            onClick={() => setShowHistory(true)}
            className="hover:opacity-100 transition-opacity uppercase tracking-widest"
          >
            History
          </button>
          <a href="#" className="underline underline-offset-4 decoration-2 text-theme-fg">Exam Oracle</a>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={() => setShowHistory(true)}
            className="p-2 border border-theme-border rounded-full hover:bg-theme-fg hover:text-theme-bg transition-colors md:hidden"
          >
            <History className="w-3 h-3" />
          </button>
          {result && (
             <button 
              onClick={() => setResult(null)} 
              className="text-[10px] font-bold uppercase tracking-widest opacity-60 hover:opacity-100 lg:hidden"
            >
              Reset
            </button>
          )}
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2 border border-theme-border rounded-full hover:bg-theme-fg hover:text-theme-bg transition-colors"
          >
            <Settings className="w-3 h-3 md:w-4 md:h-4" />
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
        {/* Mobile Tab Switcher */}
        {result && (
          <div className="flex lg:hidden mb-8 border border-theme-border p-1 bg-theme-surface/50">
            <button 
              onClick={() => setActiveTab('input')}
              className={cn(
                "flex-1 py-3 text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all",
                activeTab === 'input' ? "bg-theme-fg text-theme-bg" : "opacity-50"
              )}
            >
              <FileText className="w-3 h-3" />
              Input
            </button>
            <button 
              onClick={() => setActiveTab('results')}
              className={cn(
                "flex-1 py-3 text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all relative overflow-hidden",
                activeTab === 'results' ? "bg-theme-fg text-theme-bg" : "opacity-50"
              )}
            >
              <Target className="w-3 h-3" />
              Results
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          
          {/* Left Column: Input */}
          <div className={cn(
            "lg:col-span-5 space-y-8",
            result && activeTab !== 'input' && "hidden lg:block"
          )}>
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[0.9]">
                PREDICT BEFORE <br className="hidden md:block" />
                <span className="md:italic text-theme-fg md:text-transparent md:border-b-4 border-theme-border md:pb-2" style={{ WebkitTextStroke: '1px var(--theme-fg)' }}>THE SYSTEM</span>
              </h1>
              <p className="text-sm md:text-lg opacity-80 max-w-md">
                Autonomous systems follow patterns. Predict 100% probable questions through CO-PO rotation mapping.
              </p>
            </div>

            <div className="border border-theme-border p-4 md:p-6 space-y-4 md:space-y-6 bg-theme-surface/50">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold opacity-50">Question Bank Input</label>
                <textarea 
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Paste your question bank here..."
                  className="w-full h-32 md:h-48 bg-transparent border border-theme-border/20 p-4 focus:border-theme-border outline-none transition-colors resize-none font-mono text-xs md:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 border border-theme-border py-3 hover:bg-theme-fg hover:text-theme-bg transition-all group"
                >
                  <Camera className="w-4 h-4" />
                  <span className="text-[10px] uppercase font-bold tracking-widest">Upload Image</span>
                </button>
                <input 
                  type="file" 
                  hidden 
                  ref={fileInputRef} 
                  accept="image/*" 
                  onChange={handleFileUpload} 
                />
                
                <button 
                  onClick={handleTextAnalysis}
                  disabled={isAnalyzing || !inputText.trim()}
                  className={cn(
                    "flex items-center justify-center gap-2 border border-theme-border py-3 transition-all",
                    !inputText.trim() ? "opacity-30 cursor-not-allowed" : "bg-theme-fg text-theme-bg md:bg-transparent md:text-theme-fg md:hover:bg-theme-fg md:hover:text-theme-bg"
                  )}
                >
                  {isAnalyzing ? (
                    <Sparkles className="w-4 h-4 animate-spin" />
                  ) : (
                    <Target className="w-4 h-4" />
                  )}
                  <span className="text-[10px] uppercase font-bold tracking-widest">
                    {isAnalyzing ? "Processing..." : "Run Analysis"}
                  </span>
                </button>
              </div>

              {error && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 border border-red-200">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-xs font-medium">{error}</span>
                </div>
              )}
            </div>

            <div className="space-y-4 opacity-50 hidden md:block">
              <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest font-bold">
                <div className="w-12 h-[1px] bg-theme-border"></div>
                <span>How it works</span>
              </div>
              <div className="grid grid-cols-2 gap-6 text-[11px]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold">
                    <History className="w-3 h-3" />
                    <span>Pattern Recognition</span>
                  </div>
                  <p>Analyzes unit rotation in autonomous software sets.</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>CO-PO Auditor</span>
                  </div>
                  <p>Calculates saturation points for question selection.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className={cn(
            "lg:col-span-7",
            result && activeTab !== 'results' && "hidden lg:block"
          )}>
            <AnimatePresence mode="wait">
              {!result && !isAnalyzing ? (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="h-full min-h-[500px] border border-theme-border/10 flex flex-col items-center justify-center text-center p-12 space-y-4 rounded-3xl bg-theme-surface/20"
                >
                  <div className="p-8 rounded-full border border-dashed border-theme-border/20">
                    <FileText className="w-12 h-12 opacity-20" />
                  </div>
                  <div className="max-w-xs space-y-2">
                    <h3 className="text-xl font-bold uppercase tracking-tight">Awaiting Input</h3>
                    <p className="text-sm opacity-60">
                      Upload your question bank or paste text to see CO-PO mappings and exam predictions.
                    </p>
                  </div>
                </motion.div>
              ) : isAnalyzing ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[500px] flex flex-col items-center justify-center relative overflow-hidden"
                >
                  <div className="grid grid-cols-8 gap-1 opacity-10 absolute inset-0">
                    {Array.from({ length: 64 }).map((_, i) => (
                      <div key={i} className="aspect-square border border-theme-border/20"></div>
                    ))}
                  </div>
                  <div className="relative text-center space-y-6">
                    <div className="w-32 h-1 bg-theme-fg/10 rounded-full overflow-hidden mx-auto">
                      <motion.div 
                        className="h-full bg-theme-fg"
                        animate={{ x: [-128, 128] }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                      />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold uppercase tracking-[0.2em] animate-pulse">Analyzing CO-PO Clusters</h3>
                      <p className="text-[10px] font-mono opacity-40">CALCULATING BLOOM'S TAXONOMY WEIGHTAGE...</p>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="results"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-8 pb-12"
                >
                  {/* Summary Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                    <div className="border border-theme-border p-3 md:p-4 bg-theme-surface">
                      <p className="text-[9px] md:text-[10px] uppercase font-bold opacity-50 mb-1">Total</p>
                      <p className="text-2xl md:text-4xl font-bold">{result.summary.totalQuestions}</p>
                      <p className="text-[8px] md:text-[9px] font-mono mt-2 opacity-30">ANALYZED</p>
                    </div>
                    <div className="border border-theme-border p-3 md:p-4 bg-theme-fg text-theme-bg">
                      <p className="text-[9px] md:text-[10px] uppercase font-bold opacity-50 mb-1">Predicted</p>
                      <div className="flex items-center justify-between">
                        <p className="text-2xl md:text-4xl font-bold text-orange-400">{result.summary.predictedCount}</p>
                        <Sparkles className="w-4 h-4 md:w-6 md:h-6 text-orange-400" />
                      </div>
                      <p className="text-[8px] md:text-[9px] font-mono mt-2 opacity-40">100% CONFIDENCE</p>
                    </div>
                    <div className="border border-theme-border p-3 md:p-4 bg-theme-surface col-span-2 md:col-span-1">
                      <p className="text-[9px] md:text-[10px] uppercase font-bold opacity-50 mb-1">Bank Coverage</p>
                      <p className="text-2xl md:text-4xl font-bold">{(result.summary.predictedCount / result.summary.totalQuestions * 100).toFixed(0)}%</p>
                      <p className="text-[8px] md:text-[9px] font-mono mt-2 opacity-30">PROBABILITY DENSITY</p>
                    </div>
                  </div>

                  {/* Charts */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border border-theme-border p-4 md:p-6 bg-theme-surface space-y-4 transition-colors">
                      <div className="flex items-center justify-between">
                        <h4 className="text-[10px] md:text-[11px] font-bold uppercase tracking-widest text-theme-fg">CO Mapping</h4>
                        <BarChart3 className="w-4 h-4 opacity-30" />
                      </div>
                      <div className="h-[150px] md:h-[180px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--theme-border)" strokeOpacity={0.1} />
                            <XAxis 
                              dataKey="name" 
                              fontSize={9} 
                              tickLine={false} 
                              axisLine={false} 
                              tick={{ fill: 'var(--theme-fg)', fontWeight: 'bold' }}
                            />
                            <YAxis hide />
                            <Tooltip 
                              cursor={{ fill: 'var(--theme-fg)', fillOpacity: 0.05 }}
                              contentStyle={{ borderRadius: 0, border: '1px solid var(--theme-border)', backgroundColor: 'var(--theme-surface)', color: 'var(--theme-fg)', fontSize: '9px' }}
                            />
                            <Bar dataKey="value" fill="var(--theme-fg)" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="border border-theme-border p-4 md:p-6 bg-theme-surface space-y-4 transition-colors">
                       <div className="flex items-center justify-between">
                        <h4 className="text-[10px] md:text-[11px] font-bold uppercase tracking-widest text-theme-fg">Taxonomy Weights</h4>
                        <Target className="w-4 h-4 opacity-30" />
                      </div>
                      <div className="h-[150px] md:h-[180px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={btData}
                              cx="50%"
                              cy="50%"
                              innerRadius={40}
                              outerRadius={60}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {btData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={getBTColor(entry.name)} />
                              ))}
                            </Pie>
                            <Tooltip 
                               contentStyle={{ borderRadius: 0, border: '1px solid var(--theme-border)', backgroundColor: 'var(--theme-surface)', color: 'var(--theme-fg)', fontSize: '9px' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-2">
                          {btData.map((entry) => (
                            <div key={entry.name} className="flex items-center gap-1">
                              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: getBTColor(entry.name) }}></div>
                              <span className="text-[8px] font-bold uppercase tracking-tighter">{entry.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Predicted Questions Section */}
                  <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-4">
                      <h2 className="text-xl md:text-2xl font-bold uppercase tracking-tight">Predicted Questions</h2>
                      <div className="flex-1 h-[1px] bg-theme-border/10"></div>
                    </div>
                    
                    <div className="space-y-3">
                      {result.questions
                        .filter(q => q.isPredicted)
                        .map((q, idx) => (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          key={q.id} 
                          onClick={() => handleQuestionClick(q)}
                          className="group border border-theme-border bg-theme-surface hover:bg-theme-fg hover:text-theme-bg transition-all p-4 md:p-5 cursor-pointer"
                        >
                          <div className="flex flex-col md:flex-row gap-3 md:gap-4">
                            <div className="md:w-32 shrink-0 flex md:flex-col justify-between items-start gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono opacity-40">#{idx + 1}</span>
                                  <span className="text-[9px] font-bold bg-theme-bg group-hover:bg-theme-bg/10 text-theme-fg group-hover:text-theme-bg px-2 py-0.5 uppercase tracking-tighter transition-colors">
                                    {getBTCode(q.btLevel)}
                                  </span>
                                </div>
                                <div className="text-[10px] md:text-[11px] font-bold uppercase opacity-60">
                                  {q.coMapping} <span>&bull;</span> {q.poMapping.slice(0, 1).join(', ')}
                                </div>
                            </div>
                            <div className="flex-1 space-y-3">
                              <p className="text-sm md:text-base font-medium leading-snug">{q.originalText}</p>
                            </div>
                            <div className="shrink-0 flex md:flex-col justify-between md:justify-start items-center md:items-end gap-2 pt-2 md:pt-0 border-t md:border-0 border-theme-border/5">
                              <div className="text-[10px] font-bold uppercase tracking-widest text-orange-500">
                                {q.probability}% Confidence
                              </div>
                              <div className="w-8 h-8 border border-theme-border group-hover:border-theme-bg flex items-center justify-center rounded-full transition-colors hidden md:flex">
                                <ArrowRight className="w-3 h-3" />
                              </div>
                              <div className="md:hidden">
                                 <AlertCircle className="w-4 h-4 text-orange-500" />
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Full Analysis Table */}
                   <div className="space-y-4">
                     <div className="flex items-center gap-4">
                      <h2 className="text-lg md:text-2xl font-bold uppercase tracking-tight opacity-30">Mapping Grid</h2>
                      <div className="flex-1 h-[1px] bg-theme-border/10"></div>
                    </div>
                    <div className="border border-theme-border bg-theme-surface overflow-hidden">
                      <div className="grid grid-cols-12 gap-2 md:gap-4 p-3 border-b border-theme-border bg-theme-fg/5 text-[9px] font-bold uppercase tracking-widest opacity-60">
                        <div className="col-span-1">#</div>
                        <div className="col-span-7 md:col-span-6">Question</div>
                        <div className="hidden md:block col-span-2">Taxonomy</div>
                        <div className="col-span-2 md:col-span-1">CO</div>
                        <div className="col-span-2 md:col-span-1 text-right">PRB</div>
                      </div>
                      <div className="max-h-[300px] overflow-y-auto font-sans">
                        {result.questions.map((q, idx) => (
                          <div key={q.id} className="grid grid-cols-12 gap-2 md:gap-4 p-3 md:p-4 border-b border-theme-border/5 hover:bg-theme-fg/5 transition-colors items-center text-[10px] md:text-[11px]">
                            <div className="col-span-1 font-mono opacity-30">{idx + 1}</div>
                            <div className="col-span-7 md:col-span-6 font-medium line-clamp-1">{q.originalText}</div>
                            <div className="hidden md:block col-span-2 italic opacity-60">{getBTCode(q.btLevel)} ({q.btLevel})</div>
                            <div className="col-span-2 md:col-span-1 font-bold">{q.coMapping}</div>
                            <div className="col-span-2 md:col-span-1 text-right font-bold">{q.probability}%</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Answer Modal */}
      <AnimatePresence>
        {selectedQuestion && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12 overflow-hidden">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedQuestion(null)}
              className="absolute inset-0 bg-theme-bg/90 backdrop-blur-md"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              className="relative w-full max-w-4xl bg-theme-surface border-2 border-theme-border shadow-[12px_12px_0px_0px_rgba(20,20,20,1)] flex flex-col h-full max-h-[90vh] transition-colors"
              style={{ shadowColor: 'var(--theme-border)' }}
            >
              {/* Modal Header */}
              <div className="p-6 border-b-2 border-theme-border flex justify-between items-start gap-8 bg-theme-fg text-theme-bg transition-colors">
                <div className="space-y-2">
                   <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold bg-theme-bg text-theme-fg px-2 py-0.5 uppercase tracking-tighter">
                      {getBTCode(selectedQuestion.btLevel)}
                    </span>
                    <span className="text-[10px] uppercase tracking-widest font-bold opacity-60">
                      {selectedQuestion.coMapping} mapping
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold leading-tight">{selectedQuestion.originalText}</h3>
                </div>
                <button 
                  onClick={() => setSelectedQuestion(null)}
                  className="p-2 border border-theme-bg rounded-full hover:bg-theme-bg hover:text-theme-fg transition-colors shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6 md:p-10">
                {isGeneratingAnswer ? (
                   <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
                    <div className="w-12 h-12 border-4 border-theme-fg/10 border-t-theme-fg rounded-full animate-spin"></div>
                    <div className="text-center">
                      <p className="text-xs font-bold uppercase tracking-widest animate-pulse">Consulting Engineering Oracle</p>
                      <p className="text-[10px] font-mono opacity-40">DRAFTING 6-MARK RESPONSE...</p>
                    </div>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none text-theme-fg">
                    <div className="mb-8 flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest opacity-40">
                      <div className="flex-1 h-[1px] bg-theme-border/10"></div>
                      <span>Model Answer (5-6 Marks)</span>
                      <div className="flex-1 h-[1px] bg-theme-border/10"></div>
                    </div>
                    
                    <div className="markdown-body font-sans text-sm md:text-base leading-relaxed space-y-4">
                      <Markdown>{selectedQuestion.answer}</Markdown>
                    </div>

                    <div className="mt-12 p-6 bg-theme-fg/5 border-l-4 border-theme-border space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest">Professor's Tip</p>
                      <p className="text-xs italic opacity-70">
                        For 6 marks, ensure you draw relevant diagrams if applicable and highlight keywords in each point to capture the moderator's attention instantly.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-theme-border/10 flex justify-between items-center bg-theme-bg/5 transition-colors">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  <span className="text-[9px] font-bold uppercase tracking-widest opacity-60">Verified Response</span>
                </div>
                <button 
                  onClick={() => window.print()}
                  className="text-[9px] font-bold uppercase tracking-widest hover:underline"
                >
                  Export to PDF
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* History Modal */}
      <AnimatePresence>
        {showHistory && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12 overflow-hidden">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="absolute inset-0 bg-theme-bg/90 backdrop-blur-md"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-2xl bg-theme-surface border-2 border-theme-border shadow-[12px_12px_0px_0px_rgba(20,20,20,1)] flex flex-col max-h-[80vh] transition-colors"
               style={{ shadowColor: 'var(--theme-border)' }}
            >
              <div className="p-6 border-b-2 border-theme-border flex justify-between items-center bg-theme-fg text-theme-bg transition-colors">
                <h3 className="text-xl font-bold uppercase tracking-tighter">Analysis History</h3>
                <button onClick={() => setShowHistory(false)} className="p-1 hover:bg-theme-bg/10 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {history.length === 0 ? (
                  <div className="py-20 text-center opacity-40">
                    <History className="w-12 h-12 mx-auto mb-4" />
                    <p className="text-sm font-bold uppercase tracking-widest">No sessions found</p>
                  </div>
                ) : (
                  history.map((session) => (
                    <button 
                      key={session.id}
                      onClick={() => {
                        setResult(session.result);
                        setShowHistory(false);
                        setActiveTab('results');
                      }}
                      className="w-full text-left p-4 border border-theme-border/10 hover:border-theme-border hover:bg-theme-fg/5 transition-all group"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-mono opacity-50">{session.date}</span>
                        <div className="flex gap-2">
                          <span className="text-[9px] font-bold bg-theme-bg text-theme-fg px-1 transition-colors">{session.result.summary.totalQuestions} Questions</span>
                          <span className="text-[9px] font-bold bg-orange-100 text-orange-600 px-1">{session.result.summary.predictedCount} Predicted</span>
                        </div>
                      </div>
                      <h4 className="text-sm font-bold truncate pr-8">{session.title}</h4>
                      <div className="mt-2 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[9px] font-bold uppercase tracking-widest">Load Session</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="p-4 border-t border-theme-border/10 text-center bg-theme-bg/5">
                <button 
                  onClick={() => { setHistory([]); localStorage.removeItem('predictx_history'); }}
                  className="text-[9px] font-bold uppercase tracking-widest text-red-500 hover:underline"
                >
                  Clear All History
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-12 overflow-hidden">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="absolute inset-0 bg-theme-bg/90 backdrop-blur-md"
            ></motion.div>
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-theme-surface border-2 border-theme-border shadow-[12px_12px_0px_0px_rgba(20,20,20,1)] flex flex-col transition-colors"
              style={{ shadowColor: 'var(--theme-border)' }}
            >
              <div className="p-6 border-b-2 border-theme-border flex justify-between items-center bg-theme-fg text-theme-bg transition-colors">
                <h3 className="text-xl font-bold uppercase tracking-tighter">Settings</h3>
                <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-theme-bg/10 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-60">Visual Theme</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {themes.map((theme) => (
                      <button
                        key={theme.id}
                        onClick={() => setCurrentTheme(theme.id)}
                        className={cn(
                          "flex items-center gap-3 p-3 border-2 transition-all text-left",
                          currentTheme === theme.id 
                            ? "border-theme-fg bg-theme-fg text-theme-bg" 
                            : "border-theme-border hover:border-theme-fg"
                        )}
                      >
                        <div 
                          className="w-4 h-4 rounded-full border border-current shrink-0" 
                          style={{ backgroundColor: theme.bg }}
                        ></div>
                        <span className="text-[11px] font-bold uppercase tracking-tighter">{theme.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-theme-border/10">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-60">Gemini Oracle API Key</h4>
                  <div className="space-y-2">
                    <input 
                      type="password"
                      value={userApiKey}
                      onChange={(e) => handleApiKeyChange(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full bg-theme-bg/10 border border-theme-border/20 p-3 outline-none focus:border-theme-fg transition-colors text-xs font-mono"
                    />
                    <p className="text-[9px] opacity-40 leading-relaxed uppercase">
                      Required for answer generation. If empty, the system uses a shared public key (may hit usage limits).
                    </p>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-theme-border/10">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest opacity-60">System Info</h4>
                  <div className="flex justify-between items-center text-[10px] font-mono opacity-50 uppercase">
                    <span>Engine Version</span>
                    <span>v2.4.0-Stable</span>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-theme-border/10 text-center bg-theme-bg/5">
                <p className="text-[9px] font-mono opacity-30 uppercase">Preferences are saved to local storage.</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="border-t border-theme-border px-4 md:px-6 py-8 md:py-12 bg-theme-fg/5 text-theme-fg transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:grid md:grid-cols-4 gap-8 md:gap-12 text-center md:text-left">
          <div className="md:col-span-2 space-y-4 flex flex-col items-center md:items-start">
            <div className="flex items-center gap-2">
              <Brain className="w-6 h-6" />
              <span className="text-sm font-bold tracking-tighter uppercase">PredictX</span>
            </div>
            <p className="max-w-sm text-[10px] md:text-xs opacity-60 leading-relaxed">
              Decodes algorithmic bias in autonomous exam software used across Maharashtra. Optimized for NBA Accreditation standards.
            </p>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-theme-fg">System</h4>
            <ul className="text-[10px] space-y-2 opacity-50">
              <li><a href="#" className="hover:underline">BT standards</a></li>
              <li><a href="#" className="hover:underline">Pattern Logic</a></li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-theme-fg">Connect</h4>
            <ul className="text-[10px] space-y-2 opacity-50">
              <li><a href="#" className="hover:underline">phatangareatharva@gmail.com</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 md:mt-12 pt-6 border-t border-theme-border/10 text-center">
            <p className="text-[9px] font-mono opacity-30 uppercase tracking-[0.2em]">&copy; 2026 PREDICTX ENGINE.</p>
        </div>
      </footer>
    </div>
  );
}
