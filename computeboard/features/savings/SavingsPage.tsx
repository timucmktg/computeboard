
import React, { useState, useEffect, useMemo } from 'react';
import { fetchSavings } from '../../services/airtable.service';
import { SavingOpportunity, SavingsStatus } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Zap } from 'lucide-react';

type SavingsView = 'Active' | 'Realized' | 'All';

const SavingsPage: React.FC = () => {
  const [savings, setSavings] = useState<SavingOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<SavingsView>('Active');

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchSavings();
        setSavings(data);
      } catch (error) {
        console.error("Failed to fetch savings data:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const filteredAndSortedSavings = useMemo(() => {
    let filtered = savings;
    if (view === 'Active') {
        const activeStatuses = [SavingsStatus.Proposed, SavingsStatus.Accepted, SavingsStatus.Implementing];
        filtered = savings.filter(s => activeStatuses.includes(s.status));
    } else if (view === 'Realized') {
        filtered = savings.filter(s => s.status === SavingsStatus.Realized);
    }
    
    return filtered.sort((a, b) => b.estimatedMonthlySavings - a.estimatedMonthlySavings || b.realizedSavings - a.realizedSavings);
  }, [savings, view]);

  const statusColors: { [key in SavingsStatus]: string } = {
    [SavingsStatus.Proposed]: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    [SavingsStatus.Accepted]: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    [SavingsStatus.Implementing]: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    [SavingsStatus.Realized]: 'bg-green-500/20 text-green-400 border-green-500/30',
    [SavingsStatus.Rejected]: 'bg-red-500/20 text-red-400 border-red-500/30',
  };
  
  if (loading) {
    return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Savings Leaderboard</h1>
        <div className="flex items-center space-x-2 bg-brand-secondary p-1 rounded-lg">
          {(['Active', 'Realized', 'All'] as SavingsView[]).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                view === v ? 'bg-brand-accent text-white' : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      
      <div className="bg-brand-secondary rounded-lg shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 bg-gray-800/50 text-sm text-gray-400">
                <th className="p-4">Opportunity</th>
                <th className="p-4">Company</th>
                <th className="p-4">Source</th>
                <th className="p-4">Baseline ($/mo)</th>
                <th className="p-4">Current ($/mo)</th>
                <th className="p-4">Estimated Monthly Savings</th>
                <th className="p-4">Realized Savings</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date Range</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSortedSavings.map(s => (
                <tr key={s.id} className="border-b border-gray-700 hover:bg-gray-800/50">
                  <td className="p-4 font-medium">{s.opportunity}</td>
                  <td className="p-4">{s.companyName}</td>
                  <td className="p-4">{s.source}</td>
                  <td className="p-4">{formatCurrency(s.baseline)}</td>
                  <td className="p-4">{formatCurrency(s.current)}</td>
                  <td className="p-4 text-yellow-400 font-semibold">{formatCurrency(s.estimatedMonthlySavings)}</td>
                  <td className="p-4 text-green-400 font-semibold">{formatCurrency(s.realizedSavings)}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${statusColors[s.status]}`}>
                        {s.status}
                    </span>
                  </td>
                  <td className="p-4 text-xs">{s.startDate ? formatDate(s.startDate) : '—'} / {s.endDate ? formatDate(s.endDate) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SavingsPage;
