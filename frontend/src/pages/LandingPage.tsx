import React, { useState, useEffect, useRef } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  ShieldCheck,
  Users,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Lock,
  Zap,
  BarChart3,
  Search,
  FileSpreadsheet,
  Layers,
  ChevronRight,
  Shield,
  HelpCircle,
  FileCheck2,
  Calculator,
  Briefcase,
  ChevronDown,
  Flame,
  Check,
  CheckCircle,
  TrendingUp,
  Sliders,
  Award,
  Globe2,
  BookOpen,
} from 'lucide-react';
import { UserManualModal } from '../components/modals/UserManualModal';

interface Props {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

const SECTIONS = [
  'hero',
  'services',
  'how-we-help',
  'calculator',
  'how-it-works',
  'matrix',
  'security',
  'faq',
];

export const LandingPage: React.FC<Props> = ({ onOpenLogin, onOpenRegister }) => {
  const [heroTab, setHeroTab] = useState<'pipeline' | 'matrix' | 'clients'>('pipeline');
  const [activeService, setActiveService] = useState<'GST' | 'ITR' | 'TDS' | 'ROC' | 'BOOKKEEPING' | 'AUDIT'>('GST');
  const [clientCount, setClientCount] = useState<number>(50);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [isManualOpen, setIsManualOpen] = useState(false);

  const toggleFaq = (idx: number) => {
    setActiveFaq(activeFaq === idx ? null : idx);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSlideDownNext = () => {
    const scrollPos = window.scrollY + 120;
    for (let i = 0; i < SECTIONS.length; i++) {
      const el = document.getElementById(SECTIONS[i]);
      if (el && el.offsetTop > scrollPos) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    const cta = document.getElementById('cta-banner');
    if (cta) cta.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const serviceData = {
    GST: {
      name: 'GST Compliance Suite',
      cycle: 'Monthly & Quarterly',
      desc: 'Complete end-to-end management for GSTR-1, GSTR-3B, GSTR-9 annual returns, and GSTR-2B purchase input tax credit matching.',
      forms: ['GSTR-1 Monthly / IFF', 'GSTR-3B Summary Return', 'GSTR-9 Annual Return', 'GSTR-2B ITC Matching'],
      color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
    },
    ITR: {
      name: 'Income Tax & ITR Filing',
      cycle: 'AY 2026-27 Compliant',
      desc: 'Track individual, partnership firm, and corporate tax computations, advance tax installments, and ITR preparation milestones.',
      forms: ['ITR-1 / 4 (Presumptive)', 'ITR-2 / 3 (Business & Capital Gains)', 'ITR-5 (Partnership/LLP)', 'ITR-6 (Corporate Direct Tax)'],
      color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
    },
    TDS: {
      name: 'TDS & TCS Withholding Hub',
      cycle: 'Quarterly & Monthly Cycles',
      desc: 'Manage quarterly Form 24Q, 26Q, 27Q returns, challan payments (ITNS 281), and track Form 16 / 16A generation.',
      forms: ['Form 26Q (Vendor TDS)', 'Form 24Q (Salary TDS)', 'Form 27Q (Non-Resident)', 'ITNS 281 Tax Challans'],
      color: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
    },
    ROC: {
      name: 'ROC & MCA Company Filings',
      cycle: 'Annual & Event-Based',
      desc: 'Track MCA statutory filings including AOC-4 financial statements, MGT-7 annual returns, DIR-3 KYC, and corporate resolutions.',
      forms: ['AOC-4 Financial Statements', 'MGT-7 Annual Returns', 'DIR-3 KYC Renewals', 'MSME-1 Half-Yearly'],
      color: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
    },
    BOOKKEEPING: {
      name: 'Monthly Bookkeeping & BRS',
      cycle: 'Continuous Accounting',
      desc: 'Monitor client bank statement reconciliations, tally ledger updates, purchase-sales matching, and monthly profit & loss reports.',
      forms: ['Bank Reconciliation (BRS)', 'Purchase-Sales Matching', 'Monthly Trial Balance', 'Client MIS Reports'],
      color: 'text-purple-400 border-purple-500/30 bg-purple-500/10',
    },
    AUDIT: {
      name: 'Tax & Statutory Audit Management',
      cycle: 'Audit Season Ready',
      desc: 'Manage Tax Audit Form 3CA/3CD checklists, audit observations, review notes, and lead accountant sign-offs.',
      forms: ['Form 3CA / 3CB Audit Reports', 'Form 3CD Statement of Part.', 'Statutory Audit Sampling', 'Lead Partner Review'],
      color: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
    },
  };

  return (
    <div className="w-full min-h-screen bg-[#07090E] text-slate-100 font-sans selection:bg-brand-500 selection:text-white scroll-smooth relative">
      {/* Subtle Background Radial Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:32px_32px] opacity-25 pointer-events-none" />

      {/* 1. Sleek Floating Header with Navigation Links */}
      <div className="sticky top-4 z-50 px-4 sm:px-6 max-w-7xl mx-auto">
        <header className="bg-slate-900/90 backdrop-blur-2xl border border-slate-800/90 rounded-3xl px-6 py-3.5 shadow-2xl flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-500 to-indigo-600 flex items-center justify-center text-white font-black text-lg tracking-wider shadow-lg shadow-brand-500/25 shrink-0">
              MIS
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white block leading-tight">
                TAX & AUDIT MIS
              </span>
              <span className="text-[11px] font-bold text-slate-400 block">
                Practice Operating System
              </span>
            </div>
          </div>

          {/* Navigation Anchor Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-950/80 px-3 py-1.5 rounded-2xl border border-slate-800 text-xs font-bold text-slate-300 font-mono">
            <button
              onClick={() => scrollToSection('services')}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Services
            </button>
            <button
              onClick={() => scrollToSection('calculator')}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Calculator
            </button>
            <button
              onClick={() => scrollToSection('how-it-works')}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Workflow
            </button>
            <button
              onClick={() => scrollToSection('security')}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Security
            </button>
            <button
              onClick={() => scrollToSection('faq')}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              FAQ
            </button>
            <button
              onClick={() => setIsManualOpen(true)}
              className="px-3 py-1.5 rounded-xl hover:text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1.5 text-brand-400 font-bold"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>User Manual</span>
            </button>
          </nav>

          {/* Right Action CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsManualOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 transition-colors cursor-pointer border border-slate-700/80"
            >
              <BookOpen className="w-3.5 h-3.5 text-brand-400" />
              <span>Manual PDF</span>
            </button>
            <button
              onClick={onOpenLogin}
              className="px-4 py-2 rounded-2xl text-sm font-black text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={onOpenRegister}
              className="px-5 py-2 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-sm font-black shadow-lg shadow-brand-600/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              Create Free Practice
            </button>
          </div>
        </header>
      </div>

      {/* 2. Hero Section */}
      <section id="hero" className="relative pt-16 pb-20 px-4 sm:px-6">
        {/* Glow ambient light cones */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[450px] bg-brand-600/15 blur-[160px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[600px] h-[350px] bg-indigo-600/12 blur-[140px] rounded-full pointer-events-none" />

        <div className="max-w-5xl mx-auto text-center space-y-8 relative z-10">
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-slate-900/90 border border-slate-800 text-brand-300 text-sm font-extrabold shadow-md">
            <Sparkles className="w-4 h-4 text-brand-400" />
            <span>Built Specifically for Indian Accounting & Tax Advisory Firms</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-[1.12]">
            The Modern Operating System for <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-300 to-teal-300">Accounting & Tax Practices</span>
          </h1>

          <p className="text-lg sm:text-2xl text-slate-300 max-w-3xl mx-auto leading-relaxed font-medium">
            Manage GST, Income Tax, TDS, ROC, and Bookkeeping in one organized workspace. Eliminate missed deadlines with automatic urgency countdowns and 100% private practice data.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={onOpenRegister}
              className="w-full sm:w-auto px-9 py-4 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-black text-base shadow-xl shadow-brand-600/35 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span>Create Free Practice Account</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsManualOpen(true)}
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-brand-300 font-extrabold text-base border border-brand-500/30 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2.5 cursor-pointer shadow-md"
            >
              <BookOpen className="w-5 h-5 text-brand-400" />
              <span>User Manual (PDF)</span>
            </button>
            <button
              onClick={onOpenLogin}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900/60 hover:bg-slate-800 text-slate-300 font-extrabold text-base border border-slate-800 transition-colors shadow-md cursor-pointer"
            >
              Sign In
            </button>
          </div>

          {/* Slide Down Exploration Prompt */}
          <div className="pt-4 flex justify-center">
            <button
              onClick={handleSlideDownNext}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-xs font-mono font-bold text-slate-400 hover:text-brand-300 transition-all cursor-pointer group"
            >
              <span>Explore Features & Compliance Tools</span>
              <ChevronDown className="w-4 h-4 text-brand-400 group-hover:translate-y-0.5 transition-transform" />
            </button>
          </div>

          {/* Interactive Hero Visual Showcase */}
          <div className="pt-10 max-w-5xl mx-auto">
            <div className="bg-slate-900/90 border border-slate-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80 space-y-6 text-left relative overflow-hidden">
              {/* Mockup Header Tabs */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setHeroTab('pipeline')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
                      heroTab === 'pipeline'
                        ? 'bg-brand-600 text-white shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    Compliance Pipeline
                  </button>
                  <button
                    onClick={() => setHeroTab('matrix')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
                      heroTab === 'matrix'
                        ? 'bg-brand-600 text-white shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    2D Compliance Matrix
                  </button>
                  <button
                    onClick={() => setHeroTab('clients')}
                    className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
                      heroTab === 'clients'
                        ? 'bg-brand-600 text-white shadow-md'
                        : 'bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    Client Directory
                  </button>
                </div>

                <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live Practice Monitor Active
                </span>
              </div>

              {/* Tab 1: Pipeline View */}
              {heroTab === 'pipeline' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-slate-400">
                        <span>PENDING DOCS (3)</span>
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">GST</span>
                          <span className="text-[10px] font-bold text-amber-400">Due in 5 days</span>
                        </div>
                        <p className="text-xs font-black text-white">GSTR-3B Monthly Return</p>
                        <p className="text-[11px] text-slate-400">Mahalaxmi FMCG Traders</p>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-slate-400">
                        <span>IN PROGRESS (7)</span>
                        <span className="w-2 h-2 rounded-full bg-blue-400" />
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">TDS</span>
                          <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1">
                            <Flame className="w-3 h-3 text-rose-500" /> Due in 2 days (Urgent)
                          </span>
                        </div>
                        <p className="text-xs font-black text-white">Form 26Q Vendor TDS Return</p>
                        <p className="text-[11px] text-slate-400">Apex Infotech Solutions Pvt Ltd</p>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between text-xs font-black text-slate-400">
                        <span>FILED & DONE (52)</span>
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      </div>
                      <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">ITR</span>
                          <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Filed & Signed Off
                          </span>
                        </div>
                        <p className="text-xs font-black text-white">ITR-6 Corporate Income Tax</p>
                        <p className="text-[11px] text-slate-400">Surya Solar Tech Industries</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Matrix View */}
              {heroTab === 'matrix' && (
                <div className="space-y-3 animate-in fade-in duration-200 text-xs font-mono">
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white block">Apex Infotech Solutions Pvt Ltd</span>
                      <span className="text-[11px] text-slate-400">27AABCA1234F1Z5</span>
                    </div>
                    <div className="flex gap-2 text-xs font-bold">
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">GST: FILED</span>
                      <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">TDS: IN PROGRESS</span>
                      <span className="px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">ITR: FILED</span>
                    </div>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white block">Mahalaxmi FMCG Distributors</span>
                      <span className="text-[11px] text-slate-400">27AABCM7788L1Z6</span>
                    </div>
                    <div className="flex gap-2 text-xs font-bold">
                      <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">GST: PENDING DOCS</span>
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">TDS: FILED</span>
                      <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400">ROC: N/A</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Clients View */}
              {heroTab === 'clients' && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black text-white block">Apex Infotech Solutions Pvt Ltd</span>
                      <span className="text-xs text-slate-400">Trade Name: Apex Cloud • Contact: Vikram Malhotra (Director)</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-brand-300 bg-brand-500/20 px-3 py-1 rounded-full border border-brand-500/30">
                      27AABCA1234F1Z5
                    </span>
                  </div>
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-black text-white block">Dr. Ananya Roy Clinic & Research</span>
                      <span className="text-xs text-slate-400">Trade: Skin & Care Clinic • Contact: Dr. Ananya Roy</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-500/20 px-3 py-1 rounded-full border border-indigo-500/30">
                      AACPA9988N
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Scroll Down Indicator */}
          <div className="pt-4 flex justify-center">
            <button
              onClick={() => scrollToSection('services')}
              className="inline-flex flex-col items-center gap-2 text-slate-400 hover:text-white transition-colors cursor-pointer group"
            >
              <span className="text-xs font-extrabold uppercase tracking-widest text-slate-500 group-hover:text-brand-400 transition-colors">
                Explore Features & Services ↓
              </span>
              <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center group-hover:border-brand-500 group-hover:scale-110 transition-all animate-bounce">
                <ChevronDown className="w-5 h-5 text-brand-400" />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 3. What We Provide as a Service */}
      <section id="services" className="py-24 bg-slate-900/60 border-t border-slate-800/80 relative">
        <div className="max-w-7xl mx-auto px-6 space-y-14">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-sm font-black uppercase tracking-widest text-brand-400">
              What We Provide as a Service
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Complete Filing & Statutory Workflow Coverage
            </h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              Click each practice category below to preview how our platform automates and tracks your client compliance.
            </p>
          </div>

          {/* Service Selector Tabs */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
            {(['GST', 'ITR', 'TDS', 'ROC', 'BOOKKEEPING', 'AUDIT'] as const).map((key) => (
              <button
                key={key}
                onClick={() => setActiveService(key)}
                className={`px-6 py-3 rounded-2xl text-sm font-black transition-all ${
                  activeService === key
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30 scale-105'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700'
                }`}
              >
                {key === 'BOOKKEEPING' ? 'Bookkeeping' : key}
              </button>
            ))}
          </div>

          {/* Active Service Showcase Card */}
          <div className="max-w-5xl mx-auto">
            <div className={`p-8 sm:p-10 rounded-3xl bg-slate-950 border ${serviceData[activeService].color} shadow-2xl space-y-6`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
                <div>
                  <span className="text-xs font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 text-white inline-block mb-2">
                    {serviceData[activeService].cycle}
                  </span>
                  <h3 className="text-3xl font-black text-white">
                    {serviceData[activeService].name}
                  </h3>
                </div>
                <button
                  onClick={onOpenRegister}
                  className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white text-sm font-black shadow-md self-start md:self-auto transition-all"
                >
                  Manage {activeService} Filings ➔
                </button>
              </div>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-medium">
                {serviceData[activeService].desc}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-2">
                {serviceData[activeService].forms.map((form, idx) => (
                  <div key={idx} className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-brand-400 shrink-0" />
                    <span className="text-sm font-bold text-slate-200">{form}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How We Help Your Practice (Bento Grid) */}
      <section id="how-we-help" className="py-24 bg-slate-950 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 space-y-14">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-sm font-black uppercase tracking-widest text-brand-400">How We Help</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Designed to Eliminate Practice Stress
            </h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              Save hours every week and give your clients 100% on-time filing confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 text-left shadow-xl hover:border-brand-500/50 transition-all flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-500/15 border border-brand-500/30 text-brand-400 flex items-center justify-center">
                  <Clock className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-white">Never Miss a Deadline</h3>
                <p className="text-base text-slate-400 leading-relaxed font-medium">
                  The auto-priority engine automatically flags returns due within 3 days as High Priority (🔥) so your team focuses on what matters first.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center justify-between">
                <span>Cutoff &le; 3 Days:</span>
                <span className="text-rose-400 font-extrabold flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-500" /> High Priority
                </span>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 text-left shadow-xl hover:border-indigo-500/50 transition-all flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center">
                  <Users className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-white">Assign Work & Track Staff</h3>
                <p className="text-base text-slate-400 leading-relaxed font-medium">
                  Delegate clients to specific associates and see live progress. Staff can prepare returns, but only the practice head signs off on final filings.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center justify-between">
                <span>Sign-off Guardrails:</span>
                <span className="text-brand-400 font-extrabold">Lead Admin Approval</span>
              </div>
            </div>

            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 space-y-4 text-left shadow-xl hover:border-emerald-500/50 transition-all flex flex-col justify-between">
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <Search className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-black text-white">1-Click Client Search</h3>
                <p className="text-base text-slate-400 leading-relaxed font-medium">
                  Search across your entire roster by business name, brand name, 15-digit GSTIN, PAN, or contact person with instant filing histories.
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 flex items-center justify-between">
                <span>Search Filters:</span>
                <span className="text-emerald-400 font-extrabold">GSTIN • PAN • Trade Name</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Practice Time Saved Calculator */}
      <section id="calculator" className="py-24 bg-gradient-to-b from-slate-900 to-slate-950 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-10">
          <div className="space-y-3">
            <span className="text-sm font-black uppercase tracking-widest text-emerald-400">Practice Impact</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              See How Much Time Your Firm Saves
            </h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              Drag the slider to match the number of active clients in your firm:
            </p>
          </div>

          <div className="p-8 sm:p-10 rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl space-y-8 text-left">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-base font-black">
                <span className="text-slate-300">Active Client Accounts Managed:</span>
                <span className="text-3xl font-black text-brand-400 font-mono">{clientCount} Clients</span>
              </div>
              <input
                type="range"
                min="5"
                max="250"
                step="5"
                value={clientCount}
                onChange={(e) => setClientCount(Number(e.target.value))}
                className="w-full h-3 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
              />
              <div className="flex justify-between text-xs text-slate-500 font-bold font-mono">
                <span>5 Clients</span>
                <span>100 Clients</span>
                <span>250+ Clients</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs font-bold text-slate-400 block">ESTIMATED HOURS SAVED</span>
                <span className="text-3xl font-black text-emerald-400 block mt-1 font-mono">
                  {Math.round(clientCount * 0.45)} hrs / week
                </span>
                <span className="text-[11px] text-slate-500 font-semibold">Manual follow-up eliminated</span>
              </div>
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs font-bold text-slate-400 block">MISSED FILING PENALTIES</span>
                <span className="text-3xl font-black text-white block mt-1 font-mono">
                  Zero (₹0)
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold">100% on-time cutoffs</span>
              </div>
              <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 text-center">
                <span className="text-xs font-bold text-slate-400 block">PEACE OF MIND SCORE</span>
                <span className="text-3xl font-black text-brand-400 block mt-1 font-mono">
                  100%
                </span>
                <span className="text-[11px] text-brand-300 font-semibold">Stress-free deadlines</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. How to Use in 3 Steps */}
      <section id="how-it-works" className="py-24 bg-slate-900/60 border-t border-slate-800/80">
        <div className="max-w-6xl mx-auto px-6 space-y-14">
          <div className="text-center space-y-3 max-w-3xl mx-auto">
            <span className="text-sm font-black uppercase tracking-widest text-brand-400">How to Use</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">Up and Running in 3 Easy Steps</h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              No complicated installation, software setup, or manual training required.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-4 text-center shadow-xl hover:border-brand-500/40 transition-all">
              <div className="w-16 h-16 rounded-full bg-brand-600 text-white font-black text-2xl flex items-center justify-center mx-auto shadow-lg shadow-brand-600/30">
                1
              </div>
              <h3 className="text-2xl font-black text-white">Create Free Practice</h3>
              <p className="text-base text-slate-400 font-medium leading-relaxed">
                Enter your firm name, contact details, and password. Your private workspace is instantly ready in 30 seconds.
              </p>
            </div>

            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-4 text-center shadow-xl hover:border-indigo-500/40 transition-all">
              <div className="w-16 h-16 rounded-full bg-indigo-600 text-white font-black text-2xl flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/30">
                2
              </div>
              <h3 className="text-2xl font-black text-white">Add Your Clients</h3>
              <p className="text-base text-slate-400 font-medium leading-relaxed">
                Add your client accounts with their GSTIN and PAN. You can also generate automatic monthly tasks in 1 click.
              </p>
            </div>

            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-4 text-center shadow-xl hover:border-emerald-500/40 transition-all">
              <div className="w-16 h-16 rounded-full bg-emerald-600 text-white font-black text-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/30">
                3
              </div>
              <h3 className="text-2xl font-black text-white">Track & Mark Filed</h3>
              <p className="text-base text-slate-400 font-medium leading-relaxed">
                Assign tasks to your staff, track urgent deadlines, and mark returns as filed with complete audit remarks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. 2D Compliance Matrix Grid */}
      <section id="matrix" className="py-24 bg-slate-950 border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-2 gap-14 items-center">
          <div className="space-y-6 text-left">
            <span className="text-sm font-black uppercase tracking-widest text-brand-400">Compliance Matrix</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              See All Client Filings on One Screen
            </h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium leading-relaxed">
              The 2D Compliance Matrix gives you a master overview of all clients across GST, ITR, TDS, ROC, and Books. Spot missing documents and unfiled returns in seconds.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-base font-bold text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Color-coded status (Filed, In Progress, Pending Documents)</span>
              </div>
              <div className="flex items-center gap-3 text-base font-bold text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Filter by month (e.g. August 2026, Q2-2026)</span>
              </div>
              <div className="flex items-center gap-3 text-base font-bold text-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Export clean client reports for monthly partner review</span>
              </div>
            </div>
          </div>

          {/* Matrix Preview Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-base font-black text-white">August 2026 Compliance Grid</span>
              <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30">
                Live Preview
              </span>
            </div>

            <div className="space-y-3 text-sm font-mono">
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">Apex Infotech Solutions Pvt Ltd</span>
                  <span className="text-xs text-slate-400">27AABCA1234F1Z5</span>
                </div>
                <div className="flex gap-2 text-xs font-black">
                  <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">GST: FILED</span>
                  <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">TDS: IN PROGRESS</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">Mahalaxmi FMCG Distributors</span>
                  <span className="text-xs text-slate-400">27AABCM7788L1Z6</span>
                </div>
                <div className="flex gap-2 text-xs font-black">
                  <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">GST: PENDING DOCS</span>
                  <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">ITR: FILED</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Security & Privacy Guarantee */}
      <section id="security" className="py-24 bg-slate-900/60 border-t border-slate-800/80">
        <div className="max-w-6xl mx-auto px-6 text-center space-y-14">
          <div className="space-y-3 max-w-3xl mx-auto">
            <span className="text-sm font-black uppercase tracking-widest text-emerald-400">Security & Privacy</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">Your Practice Data is 100% Confidential</h2>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              We know client tax and financial data is confidential. That's why we build with zero cross-practice sharing.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-3.5 shadow-xl">
              <Shield className="w-10 h-10 text-emerald-400" />
              <h3 className="text-2xl font-black text-white">Zero Data Sharing</h3>
              <p className="text-base text-slate-400 leading-relaxed font-medium">
                No other accountant or practice can ever see or query your client records, team, or task notes.
              </p>
            </div>

            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-3.5 shadow-xl">
              <Lock className="w-10 h-10 text-indigo-400" />
              <h3 className="text-2xl font-black text-white">Encrypted Passwords</h3>
              <p className="text-base text-slate-400 leading-relaxed font-medium">
                Passwords are encrypted using memory-hard bank-grade hashing so your login is protected against unauthorized access.
              </p>
            </div>

            <div className="bg-slate-950 p-8 rounded-3xl border border-slate-800 space-y-3.5 shadow-xl">
              <Zap className="w-10 h-10 text-brand-400" />
              <h3 className="text-2xl font-black text-white">Mobile OTP Login</h3>
              <p className="text-base text-slate-400 leading-relaxed font-medium">
                Log in instantly using a 6-digit OTP sent to your registered mobile number or email address.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ Section */}
      <section id="faq" className="py-24 bg-slate-950 border-t border-slate-800/80">
        <div className="max-w-4xl mx-auto px-6 space-y-12">
          <div className="text-center space-y-3">
            <span className="text-sm font-black uppercase tracking-widest text-brand-400">Got Questions?</span>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "Can any other accountant see my clients or tasks?",
                a: "No, never. Every firm has an isolated private workspace. Your clients, tasks, staff details, and remarks are visible only to you and your authorized team members.",
              },
              {
                q: "What types of filings does this platform handle?",
                a: "It covers GST returns (GSTR-1, 3B, 9), Income Tax Returns (ITR-1 through ITR-7), TDS returns & challans (Form 26Q/24Q), ROC annual filings (AOC-4/MGT-7), monthly bookkeeping, and tax audits.",
              },
              {
                q: "How does the deadline auto-priority work?",
                a: "When you set a filing due date, the platform checks how many days remain: 3 days or less is High Priority (🔥), 4 to 7 days is Medium Priority (⚡), and more than 7 days is Low Priority (☕).",
              },
              {
                q: "Is this software free to use?",
                a: "Yes! You can create your practice account and start managing your clients and filings immediately at no cost.",
              },
            ].map((faq, idx) => (
              <div
                key={idx}
                onClick={() => toggleFaq(idx)}
                className="p-6 rounded-3xl bg-slate-900 border border-slate-800 cursor-pointer hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-extrabold text-white">{faq.q}</h4>
                  <ChevronRight
                    className={`w-6 h-6 text-slate-400 transition-transform ${
                      activeFaq === idx ? 'rotate-90 text-brand-400' : ''
                    }`}
                  />
                </div>
                {activeFaq === idx && (
                  <p className="text-base text-slate-300 mt-4 leading-relaxed font-medium">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Bottom CTA */}
      <section id="cta-banner" className="py-20 bg-gradient-to-r from-brand-700 via-indigo-700 to-brand-800 text-white">
        <div className="max-w-5xl mx-auto px-6 text-center space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight">
            Ready to Organize Your Practice Filings?
          </h2>
          <p className="text-base sm:text-xl text-brand-100 max-w-2xl mx-auto font-medium">
            Join accountants and tax advisory firms across India. Create your practice account in 30 seconds.
          </p>
          <div className="pt-2 flex justify-center">
            <button
              onClick={onOpenRegister}
              className="px-9 py-4 rounded-2xl bg-white text-slate-950 font-black text-lg shadow-2xl hover:bg-slate-100 transition-all hover:scale-105 active:scale-95"
            >
              Start Free Practice Workspace
            </button>
          </div>
        </div>
      </section>

      {/* 11. Footer */}
      <footer className="bg-slate-950 border-t border-slate-800 py-10 text-sm text-slate-400 font-medium">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center text-white font-black text-xs">
              MIS
            </div>
            <span className="text-white font-bold text-base">Tax & Audit MIS Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              onClick={() => setIsManualOpen(true)}
              className="text-brand-400 hover:text-brand-300 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Download User Manual (PDF)</span>
            </button>
            <p>© 2026 Accountant MIS Platform. Built for Indian Accounting & Tax Practices.</p>
          </div>
        </div>
      </footer>

      {/* User Operational Manual & PDF Modal */}
      <UserManualModal
        isOpen={isManualOpen}
        onClose={() => setIsManualOpen(false)}
      />
    </div>
  );
};
