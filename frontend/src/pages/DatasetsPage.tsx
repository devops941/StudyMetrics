import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { uploadDataset, fetchDatasetPreview, createSampleDataset } from '../services/api/client';
import { useActiveDataset } from '../context/DatasetContext';
import { Upload, FileSpreadsheet, Eye, ArrowRight, Check, CheckCircle, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DatasetsPage: React.FC = () => {
  const { datasets, activeDatasetId, setActiveDatasetId, refetchDatasets, isLoading } = useActiveDataset();
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const previewTargetId = selectedPreviewId || activeDatasetId;

  const { data: previewData, isLoading: isPreviewLoading } = useQuery({
    queryKey: ['preview', previewTargetId],
    queryFn: () => (previewTargetId ? fetchDatasetPreview(previewTargetId, 15) : null),
    enabled: !!previewTargetId,
  });

  const uploadMutation = useMutation({
    mutationFn: uploadDataset,
    onSuccess: async (data) => {
      await refetchDatasets();
      setActiveDatasetId(data.dataset_id);
      setSelectedPreviewId(data.dataset_id);
      setUploadSuccessMsg(`"${data.metadata.original_name}" uploaded successfully and activated (${data.metadata.row_count} rows, ${data.metadata.column_count} columns).`);
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadSuccessMsg(null);
      uploadMutation.mutate(e.target.files[0]);
    }
  };

  const handleGenerateSample = async () => {
    try {
      setIsGenerating(true);
      const res = await createSampleDataset(200);
      await refetchDatasets();
      setActiveDatasetId(res.dataset_id);
      setSelectedPreviewId(res.dataset_id);
      setUploadSuccessMsg(`Sample research cohort created and activated (${res.metadata.row_count} rows).`);
    } catch (e) {
      console.error(e);
      alert('Failed to generate sample dataset.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Dataset Manager</h2>
        <p className="text-sm text-slate-500">
          Upload research CSV or XLSX files for observational study analysis.
        </p>
      </div>

      {/* Upload Success Alert */}
      {uploadSuccessMsg && (
        <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl flex items-center justify-between text-xs text-emerald-900 shadow-sm animate-fadeIn">
          <span className="flex items-center gap-2 font-semibold">
            <CheckCircle className="h-4 w-4 text-emerald-700" /> {uploadSuccessMsg}
          </span>
          <button onClick={() => setUploadSuccessMsg(null)} className="font-bold text-emerald-700 hover:text-emerald-950">
            &times;
          </button>
        </div>
      )}

      {/* Upload File Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 mb-2 text-slate-900 font-bold">
          <Upload className="h-5 w-5 text-emerald-700" />
          <h3>Upload Research File</h3>
        </div>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Upload institutional or survey CSV or Excel files. Files are verified, pseudonymized, and securely stored in private server storage.
        </p>

        <label className="border-2 border-dashed border-slate-300 hover:border-emerald-600 rounded-xl p-8 text-center cursor-pointer transition-colors bg-slate-50 hover:bg-emerald-50/40 flex flex-col items-center justify-center">
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
            className="hidden"
            disabled={uploadMutation.isPending}
          />
          <div className="p-3 bg-emerald-100/60 text-emerald-800 rounded-full mb-2">
            <Upload className="h-6 w-6" />
          </div>
          <span className="text-sm font-semibold text-emerald-900">
            {uploadMutation.isPending ? 'Uploading & parsing dataset...' : 'Click to select or drag CSV / XLSX file here'}
          </span>
          <p className="text-xs text-slate-400 mt-1">Supported formats: .csv, .xlsx, .xls &bull; Maximum file size: 20MB</p>
        </label>
      </div>

      {/* Dataset Selection List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-md font-bold text-slate-900">Available Datasets</h3>
          <button
            onClick={handleGenerateSample}
            disabled={isGenerating}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
            {isGenerating ? 'Generating...' : 'Generate Sample Data (200 rows)'}
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-slate-500">Loading datasets...</p>
        ) : datasets.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-slate-500 mb-3">No datasets uploaded yet in the database.</p>
            <button
              onClick={handleGenerateSample}
              disabled={isGenerating}
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {isGenerating ? 'Generating...' : 'Generate Sample Research Dataset'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {datasets.map((d) => (
              <div
                key={d.id}
                onClick={() => setSelectedPreviewId(d.id)}
                className={`py-3 px-3 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                  previewTargetId === d.id ? 'bg-emerald-50/70 border border-emerald-200' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-5 w-5 text-slate-600 shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{d.original_name}</p>
                      {activeDatasetId === d.id && (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {d.row_count} rows &bull; {d.column_count} columns &bull; Source: {d.source_type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeDatasetId === d.id ? (
                    <span className="text-xs text-emerald-800 font-bold flex items-center gap-1 px-2.5 py-1 bg-emerald-100/70 rounded-md">
                      <Check className="h-3.5 w-3.5" /> Current Active
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDatasetId(d.id);
                      }}
                      className="px-3 py-1 bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-md transition-colors shadow-xs"
                    >
                      Set as Active
                    </button>
                  )}
                  <Link
                    to="/dashboard"
                    onClick={() => setActiveDatasetId(d.id)}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-md flex items-center gap-1 transition-colors"
                  >
                    Analyze <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    to={`/data-quality?id=${d.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="px-3 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-medium rounded-md border border-slate-200 transition-colors"
                  >
                    Quality Audit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dataset Preview Table */}
      {previewTargetId && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-md font-bold text-slate-900 flex items-center gap-2">
              <Eye className="h-4 w-4 text-emerald-700" /> Tabular Preview (First 15 Rows)
            </h3>
            {previewData && (
              <span className="text-xs text-slate-500">
                Displaying 15 of {previewData.total_rows} total rows
              </span>
            )}
          </div>

          {isPreviewLoading ? (
            <p className="text-sm text-slate-500">Loading preview data...</p>
          ) : previewData ? (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 font-semibold text-slate-700">
                  <tr>
                    {previewData.columns.map((col: string) => (
                      <th key={col} className="px-3 py-2 text-left whitespace-nowrap">
                        {col}
                        <span className="block text-[10px] text-slate-400 font-normal">
                          {previewData.dtypes[col]}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {previewData.rows.map((row: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/80">
                      {previewData.columns.map((col: string) => (
                        <td key={col} className="px-3 py-2 text-slate-700 whitespace-nowrap font-mono text-[11px]">
                          {row[col] !== null ? String(row[col]) : <span className="text-red-400 font-sans italic">null</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
