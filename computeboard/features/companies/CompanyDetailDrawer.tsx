
import React, { useState, useEffect } from 'react';
import { Company, Job, Insight, SavingOpportunity, Role, InsightSeverity, SavingsStatus } from '../../types';
import { fetchJobsByCompanyId, fetchInsightsByCompanyId, fetchSavingsByCompanyId } from '../../services/airtable.service';
import { X, Zap, HardDrive, Lightbulb, TrendingUp, StickyNote, Briefcase } from 'lucide-react';
import { formatCurrency, formatPercent, formatDate, formatDateTime } from '../../lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface CompanyDetailDrawerProps {
  company: Company;
  onClose: () => void;
  currentUserRole: Role;
}

const DetailCard: React.FC<{ title: string, value: string }> = ({ title, value }) => (
    <div className="bg-gray-700/50 p-3 rounded-md">
        <p className="text-xs text-gray-400">{title}</p>
        <p className="text-sm font-semibold">{value}</p>
    </div>
);

const CompanyDetailDrawer: React.FC<CompanyDetailDrawerProps> = ({ company, onClose, currentUserRole }) => {
  const [activeTab, setActiveTab] = useState('runs');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [savings, setSavings] = useState<SavingOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [jobsData, insightsData, savingsData] = await Promise.all([
          fetchJobsByCompanyId(company.id),
          fetchInsightsByCompanyId(company.id),
          fetchSavingsByCompanyId(company.id),
        ]);
        setJobs(jobsData);
        setInsights(insightsData);
        setSavings(savingsData);
      } catch (error) {
        console.error("Failed to load company details", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [company.id]);

  const TABS = [
    { id: 'runs', label: 'Runs', icon: Briefcase },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'savings', label: 'Savings', icon: TrendingUp },
    { id: 'notes', label: 'Notes', icon: StickyNote },
  ];

  const renderContent = () => {
    if (loading) return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;

    switch(activeTab) {
        case 'runs':
            return (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="border-b border-gray-600 text-gray-400">
                                <th className="p-2">Run ID</th><th className="p-2">Job Type</th><th className="p-2">GPU Util</th><th className="p-2">Cost</th><th className="p-2">End Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {jobs.slice(0, 10).map(job => (
                                <tr key={job.id} className="border-b border-gray-700 hover:bg-gray-800/50">
                                    <td className="p-2 font-mono text-xs">{job.id}</td>
                                    <td className="p-2">{job.jobType}</td>
                                    <td className="p-2">{formatPercent(job.gpuUtil)}</td>
                                    <td className="p-2">{formatCurrency(job.cost)}</td>
                                    <td className="p-2">{formatDateTime(job.endTime)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        case 'insights':
            const severityColors = {
                [InsightSeverity.Critical]: 'border-l-4 border-red-500',
                [InsightSeverity.High]: 'border-l-4 border-orange-500',
                [InsightSeverity.Medium]: 'border-l-4 border-yellow-500',
                [InsightSeverity.Low]: 'border-l-4 border-blue-500',
            };
            return (
                <div className="space-y-3">
                    {insights.map(insight => (
                        <div key={insight.id} className={`bg-gray-800/60 p-3 rounded-md ${severityColors[insight.severity]}`}>
                            <div className="flex justify-between items-start">
                                <p className="font-semibold">{insight.category}</p>
                                <p className="text-sm text-green-400">{formatCurrency(insight.estSavings)}</p>
                            </div>
                            <p className="text-sm text-gray-400 mt-1">{insight.summary}</p>
                        </div>
                    ))}
                </div>
            );
        case 'savings':
             const statusColors: { [key in SavingsStatus]: string } = {
                [SavingsStatus.Proposed]: 'bg-blue-500/20 text-blue-400', [SavingsStatus.Accepted]: 'bg-purple-500/20 text-purple-400',
                [SavingsStatus.Implementing]: 'bg-yellow-500/20 text-yellow-400', [SavingsStatus.Realized]: 'bg-green-500/20 text-green-400',
                [SavingsStatus.Rejected]: 'bg-red-500/20 text-red-400',
            };
             return (
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead><tr className="border-b border-gray-600 text-gray-400"><th className="p-2">Opportunity</th><th className="p-2">Est. Savings</th><th className="p-2">Status</th></tr></thead>
                        <tbody>
                            {savings.map(s => (
                                <tr key={s.id} className="border-b border-gray-700 hover:bg-gray-800/50">
                                    <td className="p-2">{s.opportunity}</td>
                                    <td className="p-2 text-green-400">{formatCurrency(s.estimatedMonthlySavings)}</td>
                                    <td className="p-2"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColors[s.status]}`}>{s.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
             );
        case 'notes':
            return <div className="bg-gray-800/60 p-4 rounded-md text-sm text-gray-300 whitespace-pre-wrap">{company.infraNotes || 'No notes available.'}</div>;
        default: return null;
    }
  }

  return (
    <>
        <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose}></div>
        <div className="fixed top-0 right-0 h-full w-full max-w-2xl bg-brand-secondary shadow-2xl z-50 transform transition-transform duration-300 ease-in-out translate-x-0 flex flex-col">
            <header className="p-4 border-b border-gray-700 flex justify-between items-center flex-shrink-0">
                <h2 className="text-xl font-bold">{company.name}</h2>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-700"><X className="h-6 w-6" /></button>
            </header>
            <div className="p-6 space-y-4 flex-shrink-0">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <DetailCard title="Cloud" value={company.cloud} />
                    <DetailCard title="Region" value={company.region} />
                    <DetailCard title="Monthly Spend" value={formatCurrency(company.monthlySpend)} />
                    <DetailCard title="Start Date" value={formatDate(company.startDate)} />
                </div>
                 <div className="h-40 bg-gray-900/50 rounded-lg p-2">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[{name: 'Avg GPU Util', value: company.avgGpuUtil}, {name: 'Potential Savings', value: company.potentialMonthlySavings / 1000}, {name: 'Realized Savings', value: company.totalRealizedSavings / 1000}]}>
                            <XAxis dataKey="name" tick={{fill: '#9CA3AF', fontSize: 12}} axisLine={false} tickLine={false} />
                            <YAxis tick={{fill: '#9CA3AF', fontSize: 12}} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563', color: '#E5E7EB'}} cursor={{fill: 'rgba(107, 114, 128, 0.2)'}}/>
                            <Bar dataKey="value" fill="#3B82F6" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="px-6 border-b border-gray-700 flex-shrink-0">
                <div className="flex space-x-4">
                    {TABS.map(tab => (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center space-x-2 py-3 px-1 text-sm font-medium border-b-2 transition-colors duration-150 ${activeTab === tab.id ? 'border-brand-accent text-white' : 'border-transparent text-gray-400 hover:text-white'}`}>
                            <tab.icon className="h-5 w-5" /><span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>
            <div className="p-6 flex-grow overflow-y-auto">
                {renderContent()}
            </div>
        </div>
    </>
  );
};

export default CompanyDetailDrawer;
