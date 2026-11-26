import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { listDatasets } from '../services/api/client';
import { DatasetMetadata } from '../types';

interface DatasetContextType {
  datasets: DatasetMetadata[];
  activeDataset: DatasetMetadata | null;
  activeDatasetId: string | null;
  setActiveDatasetId: (id: string) => void;
  isLoading: boolean;
  isError: boolean;
  refetchDatasets: () => Promise<any>;
}

const DatasetContext = createContext<DatasetContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'studymetrics_active_dataset_id';

export const DatasetProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const [activeDatasetId, setActiveDatasetIdState] = useState<string | null>(() => {
    return localStorage.getItem(LOCAL_STORAGE_KEY) || null;
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['datasets'],
    queryFn: listDatasets,
  });

  const datasets = data?.datasets || [];

  // Determine active dataset:
  // 1. Matched by activeDatasetId if found
  // 2. Otherwise default to 'students_research_data.csv' if available
  // 3. Otherwise fall back to first dataset in list
  // 4. Otherwise null
  const activeDataset: DatasetMetadata | null = React.useMemo(() => {
    if (datasets.length === 0) return null;
    if (activeDatasetId) {
      const found = datasets.find((d) => d.id === activeDatasetId);
      if (found) return found;
    }
    const primary = datasets.find((d) => d.original_name.includes('students_research_data'));
    if (primary) return primary;
    return datasets[0] || null;
  }, [datasets, activeDatasetId]);

  // Keep state and localStorage synchronized with activeDataset
  const setActiveDatasetId = (id: string) => {
    setActiveDatasetIdState(id);
    if (id) {
      localStorage.setItem(LOCAL_STORAGE_KEY, id);
    } else {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
  };

  useEffect(() => {
    if (activeDataset && activeDataset.id !== activeDatasetId) {
      setActiveDatasetIdState(activeDataset.id);
      localStorage.setItem(LOCAL_STORAGE_KEY, activeDataset.id);
    }
  }, [activeDataset, activeDatasetId]);

  return (
    <DatasetContext.Provider
      value={{
        datasets,
        activeDataset,
        activeDatasetId: activeDataset?.id || null,
        setActiveDatasetId,
        isLoading,
        isError,
        refetchDatasets: async () => {
          await queryClient.invalidateQueries({ queryKey: ['datasets'] });
          return refetch();
        },
      }}
    >
      {children}
    </DatasetContext.Provider>
  );
};

export const useActiveDataset = (): DatasetContextType => {
  const context = useContext(DatasetContext);
  if (!context) {
    throw new Error('useActiveDataset must be used within a DatasetProvider');
  }
  return context;
};
