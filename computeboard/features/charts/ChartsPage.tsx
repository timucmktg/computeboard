
import React, { useState, useEffect, useMemo } from 'react';
import { fetchCompanies, fetchJobs, fetchSavings } from '../../services/airtable.service';
import { Company, Job, SavingOpportunity } from '../../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { formatCurrency } from '../../lib/utils';
import { Zap } from 'lucide-react';

const ChartContainer: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-brand-secondary p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-semibold mb-4">{title}</h2>
        <div className="h-80">
            {children}
        </div>
    </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-brand-dark p-2 border border-gray-600 rounded-md shadow-lg">
        <p className="font-semibold">{label}</p>
        <p className="text-brand-accent">{`${payload[0].name}: ${formatCurrency(payload[0].value)}`}</p>
      </div>
    );
  }
  return null;
};

const ChartsPage: React.FC = () => {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [jobs, setJobs] = useState<Job[]>([]);
    const [savings, setSavings] = useState<SavingOpportunity[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [companiesData, jobsData, savingsData] = await Promise.all([
                    fetchCompanies(),
                    fetchJobs(),
                    fetchSavings(),
                ]);
                setCompanies(companiesData);
                setJobs(jobsData);
                setSavings(savingsData);
            } catch (error) {
                console.error("Failed to load chart data", error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const costByCompanyData = useMemo(() => {
        const data = jobs.reduce((acc, job) => {
            acc[job.companyName] = (acc[job.companyName] || 0) + job.cost;
            return acc;
        }, {} as { [key: string]: number });
        return Object.entries(data).map(([name, cost]) => ({ name, cost }));
    }, [jobs]);
    
    const costByJobTypeData = useMemo(() => {
        const data = jobs.reduce((acc, job) => {
            acc[job.jobType] = (acc[job.jobType] || 0) + job.cost;
            return acc;
        }, {} as { [key: string]: number });
        return Object.entries(data).map(([name, cost]) => ({ name, cost }));
    }, [jobs]);
    
    const avgGpuUtilByCompanyData = useMemo(() => {
        return companies.map(c => ({ name: c.name, 'Avg GPU Util': c.avgGpuUtil * 100 }));
    }, [companies]);

    const savingsByStatusData = useMemo(() => {
        const data = savings.reduce((acc, s) => {
            acc[s.status] = (acc[s.status] || 0) + s.estimatedMonthlySavings;
            return acc;
        }, {} as { [key: string]: number });
        return Object.entries(data).map(([name, value]) => ({ name, value }));
    }, [savings]);

    const PIE_COLORS = ['#3B82F6', '#8B5CF6', '#FBBF24', '#10B981', '#EF4444'];

    if (loading) {
        return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ChartContainer title="Cost by Company">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costByCompanyData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <XAxis dataKey="name" tick={{ fill: '#9CA3AF' }} />
                        <YAxis tickFormatter={(tick) => formatCurrency(tick)} tick={{ fill: '#9CA3AF' }} />
                        <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(107, 114, 128, 0.2)'}} />
                        <Bar dataKey="cost" fill="#3B82F6" />
                    </BarChart>
                </ResponsiveContainer>
            </ChartContainer>
            
            <ChartContainer title="Cost by Job Type">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costByJobTypeData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <XAxis dataKey="name" tick={{ fill: '#9CA3AF' }} />
                        <YAxis tickFormatter={(tick) => formatCurrency(tick)} tick={{ fill: '#9CA3AF' }} />
                        <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(107, 114, 128, 0.2)'}} />
                        <Bar dataKey="cost" fill="#8B5CF6" />
                    </BarChart>
                </ResponsiveContainer>
            </ChartContainer>
            
            <ChartContainer title="Average GPU Utilization by Company">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={avgGpuUtilByCompanyData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                        <XAxis dataKey="name" tick={{ fill: '#9CA3AF' }} />
                        <YAxis tickFormatter={(tick) => `${tick}%`} tick={{ fill: '#9CA3AF' }} />
                        <Tooltip formatter={(value: number) => [`${value.toFixed(1)}%`, 'Avg GPU Util']} contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563'}} cursor={{fill: 'rgba(107, 114, 128, 0.2)'}}/>
                        <Bar dataKey="Avg GPU Util" fill="#10B981" />
                    </BarChart>
                </ResponsiveContainer>
            </ChartContainer>
            
            <ChartContainer title="Savings by Status">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={savingsByStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                            {savingsByStatusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => [formatCurrency(value), 'Est. Savings']} contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563'}} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </ChartContainer>
        </div>
    );
};

export default ChartsPage;
