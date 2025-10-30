import React, { useState, useEffect, useMemo } from 'react';
import { fetchCompanies, fetchInsights, fetchSavings } from '../../services/airtable.service';
import { Company, Insight, SavingOpportunity, SavingsStatus, InsightSeverity } from '../../types';
import { formatCurrency, formatPercent } from '../../lib/utils';
import { TrendingUp, DollarSign, Activity, Building, Briefcase, Lightbulb, Zap } from 'lucide-react';

const KpiCard: React.FC<{ title: string; value: string; icon: React.ElementType; }> = ({ title, value, icon: Icon }) => (
  <div className="bg-brand-secondary p-6 rounded-lg shadow-lg flex items-center space-x-4">
    <div className="bg-gray-700 p-3 rounded-full">
      <Icon className="h-6 w-6 text-brand-accent" />
    </div>
    <div>
      <p className="text-sm text-gray-400">{title}</p>
      <p className="text-2xl font-bold text-white">{value}</p>
    </div>
  </div>
);

const InsightRow: React.FC<{ insight: Insight }> = ({ insight }) => {
    const severityColors = {
        [InsightSeverity.Critical]: 'bg-red-500/20 text-red-400 border-red-500/30',
        [InsightSeverity.High]: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
        [InsightSeverity.Medium]: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
        [InsightSeverity.Low]: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    };

    return (
        <tr className="border-b border-gray-700 hover:bg-gray-800/50">
            <td className="p-3 text-sm">{insight.id}</td>
            <td className="p-3 text-sm font-medium">{insight.companyName}</td>
            <td className="p-3 text-sm">{insight.category}</td>
            <td className="p-3 text-sm">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${severityColors[insight.severity]}`}>
                    {insight.severity}
                </span>
            </td>
            <td className="p-3 text-sm text-green-400">{formatCurrency(insight.estSavings)}</td>
            <td className="p-3 text-sm text-gray-400">{insight.summary}</td>
        </tr>
    );
};

const OpportunityRow: React.FC<{ opp: SavingOpportunity }> = ({ opp }) => {
    const statusColors: { [key in SavingsStatus]: string } = {
        [SavingsStatus.Proposed]: 'bg-blue-500/20 text-blue-400',
        [SavingsStatus.Accepted]: 'bg-purple-500/20 text-purple-400',
        [SavingsStatus.Implementing]: 'bg-yellow-500/20 text-yellow-400',
        [SavingsStatus.Realized]: 'bg-green-500/20 text-green-400',
        [SavingsStatus.Rejected]: 'bg-red-500/20 text-red-400',
    };
    return (
        <tr className="border-b border-gray-700 hover:bg-gray-800/50">
            <td className="p-3 text-sm font-medium">{opp.companyName}</td>
            <td className="p-3 text-sm">{opp.source}</td>
            <td className="p-3 text-sm">{formatCurrency(opp.baseline)}</td>
            <td className="p-3 text-sm">{formatCurrency(opp.current)}</td>
            <td className="p-3 text-sm text-green-400">{formatCurrency(opp.estimatedMonthlySavings)}</td>
            <td className="p-3 text-sm">
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColors[opp.status]}`}>
                    {opp.status}
                </span>
            </td>
        </tr>
    );
};


const HomePage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [savings, setSavings] = useState<SavingOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [companiesData, insightsData, savingsData] = await Promise.all([
          fetchCompanies(),
          fetchInsights(),
          fetchSavings(),
        ]);
        setCompanies(companiesData);
        setInsights(insightsData);
        setSavings(savingsData);
      } catch (error) {
        console.error("Failed to load dashboard data", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const kpiData = useMemo(() => {
    if (!companies.length) return { totalSavings: 0, potentialSavings: 0, avgGpuUtil: 0, pilotCount: 0 };
    
    const totalSavings = companies.reduce((sum, c) => sum + c.totalRealizedSavings, 0);
    const potentialSavings = companies.reduce((sum, c) => sum + c.potentialMonthlySavings, 0);
    const totalGpuUtil = companies.reduce((sum, c) => sum + c.avgGpuUtil, 0);
    const avgGpuUtil = companies.length > 0 ? totalGpuUtil / companies.length : 0;
    const pilotCount = companies.length;

    return { totalSavings, potentialSavings, avgGpuUtil, pilotCount };
  }, [companies]);
  
  const recentInsights = useMemo(() => {
    return [...insights].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
  }, [insights]);

  const activeOpportunities = useMemo(() => {
    const activeStatuses = [SavingsStatus.Proposed, SavingsStatus.Accepted, SavingsStatus.Implementing];
    return savings.filter(s => activeStatuses.includes(s.status));
  }, [savings]);

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Total Realized Savings" value={kpiData.totalSavings > 0 ? formatCurrency(kpiData.totalSavings) : '—'} icon={DollarSign} />
        <KpiCard title="Potential Monthly Savings" value={kpiData.potentialSavings > 0 ? formatCurrency(kpiData.potentialSavings) : '—'} icon={TrendingUp} />
        <KpiCard title="Avg. GPU Utilization" value={formatPercent(kpiData.avgGpuUtil)} icon={Activity} />
        <KpiCard title="Companies / Pilots" value={kpiData.pilotCount.toString()} icon={Building} />
      </div>

      <div className="bg-brand-secondary p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold mb-4 flex items-center"><Lightbulb className="mr-2 h-6 w-6 text-brand-accent"/>Recent Insights</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 text-sm text-gray-400">
                <th className="p-3">Insight ID</th>
                <th className="p-3">Company</th>
                <th className="p-3">Category</th>
                <th className="p-3">Severity</th>
                <th className="p-3">Est. Savings</th>
                <th className="p-3">Summary</th>
              </tr>
            </thead>
            <tbody>
              {recentInsights.map(insight => <InsightRow key={insight.id} insight={insight} />)}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="bg-brand-secondary p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold mb-4 flex items-center"><Briefcase className="mr-2 h-6 w-6 text-brand-accent"/>Active Opportunities</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 text-sm text-gray-400">
                <th className="p-3">Company</th>
                <th className="p-3">Source</th>
                <th className="p-3">Baseline</th>
                <th className="p-3">Current</th>
                <th className="p-3">Est. Monthly Savings</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
                {activeOpportunities.map(opp => <OpportunityRow key={opp.id} opp={opp} />)}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default HomePage;