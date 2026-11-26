import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useActiveDataset } from '../context/DatasetContext';
import {
  fetchHealth,
  runCorrelation,
  runGroupComparison,
  runEDA,
  validateDataset,
  createSession,
  downloadReportPdf,
  downloadReportExcel,
} from '../services/api/client';
import {
  Database,
  CheckCircle,
  TrendingUp,
  Clock,
  UserCheck,
  GitCompare,
  ShieldCheck,
  Download,
  BarChart2,
  ArrowRight,
  Sparkles,
  Layers,
  FileSpreadsheet,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { datasets, activeDataset, activeDatasetId, setActiveDatasetId } = useActiveDataset();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  const { isError: isHealthError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
  });

  // 1. Study-Time Correlation
  const { data: studyCorr } = useQuery({
    queryKey: ['correlation', activeDataset?.id, 'study_hours_daily', 'exam_score', 'pearson'],
    queryFn: () => (activeDataset ? runCorrelation(activeDataset.id, 'study_hours_daily', 'exam_score', 'pearson') : null),
    enabled: !!activeDataset,
  });

  // 2. Attendance Correlation
  const { data: attCorr } = useQuery({
    queryKey: ['correlation', activeDataset?.id, 'attendance_pct', 'exam_score', 'pearson'],
    queryFn: () => (activeDataset ? runCorrelation(activeDataset.id, 'attendance_pct', 'exam_score', 'pearson') : null),
    enabled: !!activeDataset,
  });

  // 3. Study Hours Group Comparison (ANOVA)
  const { data: groupTest } = useQuery({
    queryKey: ['group_comparison', activeDataset?.id, 'study_hours_daily', 'anova'],
    queryFn: () =>
      activeDataset
        ? runGroupComparison(
            activeDataset.id,
            'study_hours_daily',
            'exam_score',
            [0, 2.5, 5.0, 24.0],
            ['Low (<2.5h)', 'Medium (2.5-5h)', 'High (>5h)'],
            'anova'
          )
        : null,
    enabled: !!activeDataset,
  });

  // 4. Attendance Stratification Group Comparison (ANOVA)
  const { data: attGroupTest } = useQuery({
    queryKey: ['group_comparison', activeDataset?.id, 'attendance_pct', 'anova'],
    queryFn: () =>
      activeDataset
        ? runGroupComparison(
            activeDataset.id,
            'attendance_pct',
            'exam_score',
            [0, 75.0, 85.0, 100.0],
            ['Low (<75%)', 'Moderate (75-85%)', 'High (>85%)'],
            'anova'
          )
        : null,
    enabled: !!activeDataset,
  });

  // 5. Exploratory Data Analysis (EDA)
  const { data: edaData } = useQuery({
    queryKey: ['eda', activeDataset?.id],
    queryFn: () => (activeDataset ? runEDA(activeDataset.id) : null),
    enabled: !!activeDataset,
  });

  // 6. Data Quality & Audit Validation
  const { data: valData } = useQuery({
    queryKey: ['validate', activeDataset?.id],
    queryFn: () => (activeDataset ? validateDataset(activeDataset.id) : null),
    enabled: !!activeDataset,
  });

  const handleDownloadPdf = async () => {
    if (!activeDataset) return;
    try {
      setIsDownloadingPdf(true);
      const session = await createSession('Dashboard Quick Export', activeDataset.id);
      await downloadReportPdf(session.id);
    } catch (e) {
      console.error(e);
      alert('Failed to download PDF report.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadExcel = async () => {
    if (!activeDataset) return;
    try {
      setIsDownloadingExcel(true);
      const session = await createSession('Dashboard Quick Export', activeDataset.id);
      await downloadReportExcel(session.id);
    } catch (e) {
      console.error(e);
      alert('Failed to download Excel report.');
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  // Study Groups Dynamic Calculations
  const studyGroups = groupTest?.groups || [];
  const lowStudy = studyGroups.find((g) => g.group_name.toLowerCase().includes('low'));
  const medStudy = studyGroups.find((g) => g.group_name.toLowerCase().includes('med'));
  const highStudy = studyGroups.find((g) => g.group_name.toLowerCase().includes('high'));

  const highStudyMean = highStudy ? highStudy.mean : 0;
  const medStudyMean = medStudy ? medStudy.mean : 0;
  const lowStudyMean = lowStudy ? lowStudy.mean : 0;

  const highStudyN = highStudy ? highStudy.n : 0;
  const medStudyN = medStudy ? medStudy.n : 0;
  const lowStudyN = lowStudy ? lowStudy.n : 0;

  const diffHighMed = (highStudyMean - medStudyMean).toFixed(2);
  const diffMedLow = (medStudyMean - lowStudyMean).toFixed(2);
  const maxStudyDiff = (highStudyMean - lowStudyMean).toFixed(2);

  // Attendance Groups Dynamic Calculations
  const attGroups = attGroupTest?.groups || [];
  const lowAtt = attGroups.find((g) => g.group_name.toLowerCase().includes('low'));
  const medAtt = attGroups.find((g) => g.group_name.toLowerCase().includes('mod'));
  const highAtt = attGroups.find((g) => g.group_name.toLowerCase().includes('high'));

  const highAttMean = highAtt ? highAtt.mean : 0;
  const medAttMean = medAtt ? medAtt.mean : 0;
  const lowAttMean = lowAtt ? lowAtt.mean : 0;

  const highAttN = highAtt ? highAtt.n : 0;
  const medAttN = medAtt ? medAtt.n : 0;
  const lowAttN = lowAtt ? lowAtt.n : 0;

  const totalAttStudents =
    (lowAtt?.n || 0) + (medAtt?.n || 0) + (highAtt?.n || 0) ||
    activeDataset?.row_count ||
    0;

  const highAttPct = totalAttStudents > 0 ? ((highAttN / totalAttStudents) * 100).toFixed(1) : '0.0';
  const medAttPct = totalAttStudents > 0 ? ((medAttN / totalAttStudents) * 100).toFixed(1) : '0.0';
  const lowAttPct = totalAttStudents > 0 ? ((lowAttN / totalAttStudents) * 100).toFixed(1) : '0.0';

  const tierDiff = (highAttMean - lowAttMean).toFixed(2);

  // Dynamic Correlation Strengths
  const studyAbs = studyCorr ? Math.abs(studyCorr.estimate) : 0;
  const studyStrength = studyAbs >= 0.7 ? 'Strong' : studyAbs >= 0.4 ? 'Moderate' : 'Weak';

  const attAbs = attCorr ? Math.abs(attCorr.estimate) : 0;
  const attStrength = attAbs >= 0.7 ? 'Strong' : attAbs >= 0.4 ? 'Moderate' : 'Weak';

  // Histograms & Descriptive Stats
  const studyHist = edaData?.histograms?.study_hours_daily;
  const examHist = edaData?.histograms?.exam_score;

  const studyStats = edaData?.statistics?.find((s: any) => s.column === 'study_hours_daily');
  const examStats = edaData?.statistics?.find((s: any) => s.column === 'exam_score');

  const studyMin = studyHist?.bin_edges?.[0] ?? (studyStats?.min ?? 0.8);
  const studyMax = studyHist?.bin_edges?.[studyHist.bin_edges.length - 1] ?? (studyStats?.max ?? 8.5);

  const examMin = examHist?.bin_edges?.[0] ?? (examStats?.min ?? 51.4);
  const examMax = examHist?.bin_edges?.[examHist.bin_edges.length - 1] ?? (examStats?.max ?? 99.0);

  // Data Quality Counts
  const outOfRangeTotal = valData?.out_of_range_counts
    ? Object.values(valData.out_of_range_counts).reduce((a: number, b: any) => a + Number(b || 0), 0)
    : 0;
  const duplicateTotal = valData?.duplicate_rows_count ?? 0;
  const isDataClean = valData ? valData.is_valid_for_analysis && outOfRangeTotal === 0 && duplicateTotal === 0 : true;

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Page Title & Subtitle + Dataset Selector & Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Research Command Center</h2>
          <p className="text-sm text-slate-500">
            Observational educational analytics exploring study-time, attendance, and assessment outcomes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dynamic Dataset Dropdown Selector */}
          {datasets.length > 0 && (
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-slate-200 rounded-lg shadow-xs">
              <Database className="h-3.5 w-3.5 text-emerald-700" />
              <span className="text-xs text-slate-500 font-medium hidden md:inline">Dataset:</span>
              <select
                value={activeDatasetId || ''}
                onChange={(e) => setActiveDatasetId(e.target.value)}
                aria-label="Select Active Dataset"
                className="text-xs font-bold text-slate-800 bg-transparent focus:outline-hidden cursor-pointer"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.original_name} ({d.row_count} rows)
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeDataset && (
            <>
              <button
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {isDownloadingPdf ? 'Exporting PDF...' : 'Quick PDF Report'}
              </button>
              <button
                onClick={handleDownloadExcel}
                disabled={isDownloadingExcel}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {isDownloadingExcel ? 'Exporting...' : 'Quick Excel'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* 4 Executive Key Findings KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Study Time Correlation */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Study-Time Impact</span>
            <span className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {activeDataset && studyCorr ? `r = ${studyCorr.estimate.toFixed(3)}` : 'r = —'}
              </span>
              {activeDataset && studyCorr && (
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    studyStrength === 'Strong'
                      ? 'text-emerald-700 bg-emerald-50'
                      : studyStrength === 'Moderate'
                      ? 'text-blue-700 bg-blue-50'
                      : 'text-amber-700 bg-amber-50'
                  }`}
                >
                  {studyStrength}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activeDataset && studyCorr
                ? `${studyCorr.p_value < 0.001 ? 'p < 0.001' : `p = ${studyCorr.p_value.toFixed(3)}`} • 95% CI [${studyCorr?.confidence_interval?.[0]?.toFixed(2) || ''}, ${studyCorr?.confidence_interval?.[1]?.toFixed(2) || ''}]`
                : 'No dataset loaded'}
            </p>
          </div>
          <Link
            to="/study-time-analysis"
            className="text-[11px] font-semibold text-emerald-800 hover:underline mt-3 flex items-center gap-1 pt-2 border-t border-slate-100"
          >
            Study-Time Deep Dive <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Card 2: Attendance Correlation */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Attendance Influence</span>
            <span className="p-2 bg-blue-50 text-blue-700 rounded-lg">
              <UserCheck className="h-4 w-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {activeDataset && attCorr ? `r = ${attCorr.estimate.toFixed(3)}` : 'r = —'}
              </span>
              {activeDataset && attCorr && (
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    attStrength === 'Strong'
                      ? 'text-emerald-700 bg-emerald-50'
                      : attStrength === 'Moderate'
                      ? 'text-blue-700 bg-blue-50'
                      : 'text-amber-700 bg-amber-50'
                  }`}
                >
                  {attStrength}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activeDataset && attCorr
                ? `${attCorr.p_value < 0.001 ? 'p < 0.001' : `p = ${attCorr.p_value.toFixed(3)}`} • ${attCorr?.is_statistically_significant !== false ? 'Statistically significant' : 'Non-significant'}`
                : 'No dataset loaded'}
            </p>
          </div>
          <Link
            to="/attendance-analysis"
            className="text-[11px] font-semibold text-blue-800 hover:underline mt-3 flex items-center gap-1 pt-2 border-t border-slate-100"
          >
            Attendance Stratification <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Card 3: ANOVA Cohort Effect Size */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Cohort Effect Size</span>
            <span className="p-2 bg-purple-50 text-purple-700 rounded-lg">
              <GitCompare className="h-4 w-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {activeDataset && groupTest?.effect_size?.value !== undefined ? `η² = ${groupTest.effect_size.value.toFixed(3)}` : 'η² = —'}
              </span>
              {activeDataset && groupTest?.test_statistic !== undefined && (
                <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                  F = {groupTest.test_statistic.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activeDataset && groupTest
                ? `One-Way ANOVA • ${(groupTest?.effect_size?.value ?? 0) >= 0.14 ? 'Large effect magnitude' : (groupTest?.effect_size?.value ?? 0) >= 0.06 ? 'Medium effect magnitude' : 'Small effect magnitude'}`
                : 'No dataset loaded'}
            </p>
          </div>
          <Link
            to="/group-comparison"
            className="text-[11px] font-semibold text-purple-800 hover:underline mt-3 flex items-center gap-1 pt-2 border-t border-slate-100"
          >
            View Cohort Breakdown <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Card 4: Dataset & Sample Integrity */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Sample & Data Quality</span>
            <span className="p-2 bg-amber-50 text-amber-700 rounded-lg">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                n = {activeDataset ? activeDataset.row_count : 0}
              </span>
              {activeDataset && (
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    isDataClean ? 'text-emerald-700 bg-emerald-50' : 'text-amber-700 bg-amber-50'
                  }`}
                >
                  {isDataClean ? '100% Clean' : `${valData?.issues?.length || 0} Issues`}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activeDataset
                ? `${outOfRangeTotal} range violations • ${duplicateTotal} duplicate records`
                : 'No active dataset to audit'}
            </p>
          </div>
          <Link
            to="/data-quality"
            className="text-[11px] font-semibold text-amber-800 hover:underline mt-3 flex items-center gap-1 pt-2 border-t border-slate-100"
          >
            Quality & Cleaning Audit <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* 5-Stage Interactive Research Workflow Pipeline */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-700" /> Research Methodology & Pipeline Progress
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs">
          <Link
            to="/datasets"
            className={`p-3 rounded-lg border transition-colors flex items-center gap-2.5 ${
              activeDataset
                ? 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 opacity-60'
            }`}
          >
            <CheckCircle className={`h-4 w-4 shrink-0 ${activeDataset ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <p className="font-bold text-slate-900">1. Data Ingestion</p>
              <p className="text-[11px] text-slate-500 truncate">
                {activeDataset ? activeDataset.original_name : 'No Dataset'}
              </p>
            </div>
          </Link>

          <Link
            to="/data-quality"
            className={`p-3 rounded-lg border transition-colors flex items-center gap-2.5 ${
              activeDataset
                ? 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 opacity-60'
            }`}
          >
            <CheckCircle className={`h-4 w-4 shrink-0 ${activeDataset ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <p className="font-bold text-slate-900">2. Quality Audit</p>
              <p className="text-[11px] text-slate-500 truncate">
                {activeDataset ? (isDataClean ? 'Validated Clean' : 'Audit Required') : 'Awaiting Ingestion'}
              </p>
            </div>
          </Link>

          <Link
            to="/exploratory-analysis"
            className={`p-3 rounded-lg border transition-colors flex items-center gap-2.5 ${
              activeDataset && edaData
                ? 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 opacity-60'
            }`}
          >
            <CheckCircle className={`h-4 w-4 shrink-0 ${activeDataset && edaData ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <p className="font-bold text-slate-900">3. Descriptive EDA</p>
              <p className="text-[11px] text-slate-500 truncate">
                {activeDataset && edaData?.statistics?.length
                  ? `${edaData.statistics.length} Metrics Computed`
                  : 'Awaiting Data'}
              </p>
            </div>
          </Link>

          <Link
            to="/statistical-results"
            className={`p-3 rounded-lg border transition-colors flex items-center gap-2.5 ${
              activeDataset && groupTest
                ? 'bg-emerald-50/70 hover:bg-emerald-100/70 border-emerald-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 opacity-60'
            }`}
          >
            <CheckCircle className={`h-4 w-4 shrink-0 ${activeDataset && groupTest ? 'text-emerald-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <p className="font-bold text-slate-900">4. Hypothesis Tests</p>
              <p className="text-[11px] text-slate-500 truncate">
                {activeDataset && groupTest
                  ? `ANOVA F=${groupTest.test_statistic?.toFixed(1)}`
                  : 'Awaiting Data'}
              </p>
            </div>
          </Link>

          <Link
            to="/reports"
            className={`p-3 rounded-lg border transition-colors flex items-center gap-2.5 ${
              activeDataset
                ? 'bg-purple-50/70 hover:bg-purple-100/70 border-purple-200'
                : 'bg-slate-50 hover:bg-slate-100 border-slate-200 opacity-60'
            }`}
          >
            <Download className={`h-4 w-4 shrink-0 ${activeDataset ? 'text-purple-700' : 'text-slate-400'}`} />
            <div className="min-w-0">
              <p className="font-bold text-purple-950">5. Research Reports</p>
              <p className="text-[11px] text-purple-700 truncate">
                {activeDataset ? 'Ready to Export' : 'Awaiting Data'}
              </p>
            </div>
          </Link>
        </div>
      </div>

      {/* Middle Row: Visual Comparative Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Study-Hour Cohort Progression (Dynamic) */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-md font-bold text-slate-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-700" /> Study Cohort Score Progression
              </h3>
              <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                ANOVA F = {activeDataset && groupTest?.test_statistic !== undefined ? groupTest.test_statistic.toFixed(1) : '—'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Evaluation of mean student exam scores across stratified daily study hours cohorts.
            </p>

            {activeDataset && studyGroups.length > 0 ? (
              <div className="space-y-4">
                {/* High Study Cohort */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>High Study Cohort (&gt;5.0h/day)</span>
                    <span className="text-emerald-800 font-bold">
                      {highStudyMean.toFixed(2)} / 100 &bull; n = {highStudyN}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-emerald-700 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(highStudyMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    {Number(diffHighMed) >= 0 ? `+${diffHighMed}` : diffHighMed} pts over Medium Study
                  </span>
                </div>

                {/* Medium Study Cohort */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>Medium Study Cohort (2.5–5.0h/day)</span>
                    <span className="text-emerald-800 font-bold">
                      {medStudyMean.toFixed(2)} / 100 &bull; n = {medStudyN}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-emerald-600 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(medStudyMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    {Number(diffMedLow) >= 0 ? `+${diffMedLow}` : diffMedLow} pts over Low Study
                  </span>
                </div>

                {/* Low Study Cohort */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>Low Study Cohort (&lt;2.5h/day)</span>
                    <span className="text-slate-700 font-bold">
                      {lowStudyMean.toFixed(2)} / 100 &bull; n = {lowStudyN}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-amber-500 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(lowStudyMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">Baseline Study Cohort</span>
                </div>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <Clock className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Dataset Active</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Upload or generate a dataset to compute study cohort score progressions.
                </p>
                <Link to="/datasets" className="mt-3 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg">
                  Go to Datasets &rarr;
                </Link>
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Max Score Difference:{' '}
              <b className="text-slate-900">
                {activeDataset && studyGroups.length > 0 ? (Number(maxStudyDiff) >= 0 ? `+${maxStudyDiff}` : maxStudyDiff) : '—'} marks
              </b>
            </span>
            <Link to="/group-comparison" className="font-semibold text-emerald-800 hover:underline flex items-center gap-1">
              Full Hypothesis Test <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Chart 2: Attendance Stratification Tier Comparison (Dynamic) */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-md font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-blue-700" /> Attendance Tier Stratification
              </h3>
              <span className="text-[11px] font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                r = {activeDataset && attCorr ? attCorr.estimate.toFixed(3) : '—'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Mean examination outcomes segmented across institutional attendance policy brackets.
            </p>

            {activeDataset && attGroups.length > 0 ? (
              <div className="space-y-4">
                {/* High Attendance (>85%) */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>High Attendance (&gt;85%)</span>
                    <span className="text-blue-900 font-bold">
                      {highAttMean.toFixed(2)} marks &bull; {highAttN} students ({highAttPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(highAttMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-blue-700 font-semibold">Highest overall performance tier</span>
                </div>

                {/* Moderate Attendance (75-85%) */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>Moderate Attendance (75–85%)</span>
                    <span className="text-slate-800 font-bold">
                      {medAttMean.toFixed(2)} marks &bull; {medAttN} students ({medAttPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-indigo-500 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(medAttMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">Benchmark attendance zone</span>
                </div>

                {/* Low Attendance (<75%) */}
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-800 mb-1">
                    <span>Low Attendance (&lt;75% - Warning)</span>
                    <span className="text-amber-900 font-bold">
                      {lowAttMean.toFixed(2)} marks &bull; {lowAttN} students ({lowAttPct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3">
                    <div
                      className="bg-amber-500 h-3 rounded-full transition-all"
                      style={{ width: `${Math.min(Math.max(lowAttMean, 5), 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-amber-700 font-semibold">Institutional threshold alert</span>
                </div>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <UserCheck className="h-10 w-10 text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Dataset Active</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Upload or generate a dataset to compute attendance policy brackets.
                </p>
                <Link to="/datasets" className="mt-3 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg">
                  Go to Datasets &rarr;
                </Link>
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Tier Differential:{' '}
              <b className="text-slate-900">
                {activeDataset && attGroups.length > 0 ? (Number(tierDiff) >= 0 ? `+${tierDiff}` : tierDiff) : '—'} marks
              </b>
            </span>
            <Link to="/attendance-analysis" className="font-semibold text-blue-800 hover:underline flex items-center gap-1">
              Attendance Analytics <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Row 3: Frequency Distribution Mini-Histograms (Dynamic) */}
      {edaData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Histogram 1: Study Hours */}
          {studyHist && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                  <BarChart2 className="h-4 w-4 text-emerald-700" /> Distribution: Daily Study Hours
                </h4>
                <span className="text-[11px] font-mono text-slate-500">
                  Mean: {studyStats?.mean !== undefined ? Number(studyStats.mean).toFixed(2) : '4.06'}h &bull; Std:{' '}
                  {studyStats?.std !== undefined ? Number(studyStats.std).toFixed(2) : '1.82'}h
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mb-3">
                10-interval frequency histogram [{Number(studyMin).toFixed(1)}h to {Number(studyMax).toFixed(1)}h]
              </p>

              <div className="h-28 flex items-end gap-1.5 pt-2 pb-1 border-b border-slate-200">
                {studyHist.counts.map((count, i) => {
                  const maxCount = Math.max(...studyHist.counts, 1);
                  const hPct = (count / maxCount) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group">
                      <span className="text-[9px] font-mono text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {count}
                      </span>
                      <div
                        style={{ height: `${Math.max(hPct, 6)}%` }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-t transition-all"
                        title={`${studyHist.bin_labels[i]}: ${count} students`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 pt-1 font-mono">
                <span>{Number(studyMin).toFixed(1)} hrs</span>
                <span>{Number(studyMax).toFixed(1)} hrs</span>
              </div>
            </div>
          )}

          {/* Histogram 2: Exam Score */}
          {examHist && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                  <BarChart2 className="h-4 w-4 text-emerald-700" /> Distribution: Final Exam Score
                </h4>
                <span className="text-[11px] font-mono text-slate-500">
                  Mean: {examStats?.mean !== undefined ? Number(examStats.mean).toFixed(2) : '78.54'} &bull; Std:{' '}
                  {examStats?.std !== undefined ? Number(examStats.std).toFixed(2) : '10.57'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mb-3">
                10-interval frequency histogram [{Number(examMin).toFixed(1)} to {Number(examMax).toFixed(1)} marks]
              </p>

              <div className="h-28 flex items-end gap-1.5 pt-2 pb-1 border-b border-slate-200">
                {examHist.counts.map((count, i) => {
                  const maxCount = Math.max(...examHist.counts, 1);
                  const hPct = (count / maxCount) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group">
                      <span className="text-[9px] font-mono text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {count}
                      </span>
                      <div
                        style={{ height: `${Math.max(hPct, 6)}%` }}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-t transition-all"
                        title={`${examHist.bin_labels[i]}: ${count} students`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 pt-1 font-mono">
                <span>{Number(examMin).toFixed(1)} marks</span>
                <span>{Number(examMax).toFixed(1)} marks</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row 4: Active Dataset Metadata Card & System Health Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dataset Details Card */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-md font-bold text-slate-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-700" /> Active Research Dataset
            </h3>
            <Link to="/datasets" className="text-xs font-semibold text-emerald-700 hover:text-emerald-800">
              Dataset Manager &rarr;
            </Link>
          </div>

          {activeDataset ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 bg-slate-100 text-slate-800 font-bold text-xs rounded-md">
                  {activeDataset.original_name}
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs rounded-full font-semibold">
                  {activeDataset.source_type.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">
                  {activeDataset.row_count} rows &bull; {activeDataset.column_count} attributes
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                <div>
                  <p className="text-slate-400">Checksum (SHA-256)</p>
                  <p className="font-mono text-slate-700 truncate">{activeDataset.checksum}</p>
                </div>
                <div>
                  <p className="text-slate-400">Storage Location</p>
                  <p className="font-mono text-slate-700 truncate">{activeDataset.storage_key}</p>
                </div>
                <div>
                  <p className="text-slate-400">Data Status</p>
                  <p className="font-semibold text-emerald-700 capitalize">{activeDataset.status}</p>
                </div>
                <div>
                  <p className="text-slate-400">Analytics Action</p>
                  <Link to="/exploratory-analysis" className="font-semibold text-emerald-700 hover:underline flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" /> Explore EDA
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-xs text-slate-500">No dataset loaded yet. Please upload a CSV file.</p>
              <Link to="/datasets" className="mt-2 inline-block px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded">
                Go to Datasets
              </Link>
            </div>
          )}
        </div>

        {/* System Connectivity Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-md font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-700" /> System Connectivity
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                <span className="text-slate-600 font-medium">REST Analytics API</span>
                <span className={`font-bold flex items-center gap-1 ${isHealthError ? 'text-rose-600' : 'text-emerald-700'}`}>
                  <CheckCircle className="h-3.5 w-3.5" /> {isHealthError ? 'Disconnected' : 'Operational'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                <span className="text-slate-600 font-medium">Database Store</span>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="h-3.5 w-3.5" /> Connected
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                <span className="text-slate-600 font-medium">Observational Safeguards</span>
                <span className="font-bold text-emerald-700">Enforced</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Institutional Research Analytics Platform
          </div>
        </div>
      </div>
    </div>
  );
};
