
import React, { useState, useEffect, useMemo, Fragment } from 'react';
import { fetchJobs } from '../../services/airtable.service';
import { Job } from '../../types';
import { formatCurrency, formatPercent, formatDateTime } from '../../lib/utils';
import { Search, Filter, AlertTriangle, CheckCircle, ChevronDown, ChevronRight, Zap } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const JobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchJobs();
        setJobs(data);
      } catch (error) {
        console.error("Failed to fetch jobs:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => 
      job.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.jobType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.gpuType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [jobs, searchTerm]);

  const handleRowClick = (jobId: string) => {
    setExpandedRow(expandedRow === jobId ? null : jobId);
  };
  
  if (loading) {
    return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Jobs / Runs</h1>
        <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search runs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-brand-secondary border border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-accent"
              />
            </div>
            <button className="flex items-center space-x-2 bg-brand-secondary border border-gray-600 rounded-lg px-4 py-2 hover:bg-gray-700">
                <Filter className="h-5 w-5 text-gray-400" />
                <span>Filters</span>
            </button>
        </div>
      </div>
      
      <div className="bg-brand-secondary rounded-lg shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 bg-gray-800/50 text-sm text-gray-400">
                <th className="p-4"></th>
                <th className="p-4">Run ID</th>
                <th className="p-4">Company</th>
                <th className="p-4">Job Type</th>
                <th className="p-4">GPU Type</th>
                <th className="p-4">GPU Count</th>
                <th className="p-4">Start Time</th>
                <th className="p-4">End Time</th>
                <th className="p-4">GPU Util %</th>
                <th className="p-4">Cost</th>
                <th className="p-4">Waste Flag</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map(job => (
                <Fragment key={job.id}>
                  <tr onClick={() => handleRowClick(job.id)} className="border-b border-gray-700 hover:bg-gray-800/50 cursor-pointer transition-colors duration-150">
                    <td className="p-4 text-center">
                        {expandedRow === job.id ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                    </td>
                    <td className="p-4 font-mono text-xs">{job.id}</td>
                    <td className="p-4 font-medium">{job.companyName}</td>
                    <td className="p-4">{job.jobType}</td>
                    <td className="p-4">{job.gpuType}</td>
                    <td className="p-4 text-center">{job.gpuCount}</td>
                    <td className="p-4 text-xs">{formatDateTime(job.startTime)}</td>
                    <td className="p-4 text-xs">{formatDateTime(job.endTime)}</td>
                    <td className="p-4 font-semibold">{formatPercent(job.gpuUtil)}</td>
                    <td className="p-4">{formatCurrency(job.cost)}</td>
                    <td className="p-4">
                      {job.wasteFlag ? 
                        <span className="flex items-center text-orange-400"><AlertTriangle className="h-5 w-5 mr-2" /> Yes</span> : 
                        <span className="flex items-center text-green-400"><CheckCircle className="h-5 w-5 mr-2" /> No</span>
                      }
                    </td>
                  </tr>
                  {expandedRow === job.id && (
                    <tr className="bg-gray-900/50">
                      <td colSpan={11} className="p-4">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1">
                                <h4 className="font-semibold mb-2">Details</h4>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <p><span className="text-gray-400">Run Hours:</span> {job.runHours}</p>
                                    <p><span className="text-gray-400">Idle GPU Hours:</span> {job.idleGpuHours}</p>
                                    <p><span className="text-gray-400">Notes:</span> {job.notes || '—'}</p>
                                </div>
                            </div>
                            <div className="flex-1 min-h-[150px]">
                                <h4 className="font-semibold mb-2">GPU Utilization Over Time</h4>
                                {job.gpuUtilTimeSeries ? (
                                    <ResponsiveContainer width="100%" height={150}>
                                        <LineChart data={job.gpuUtilTimeSeries}>
                                            <XAxis dataKey="time" tick={{fill: '#9CA3AF', fontSize: 10}}/>
                                            <YAxis tickFormatter={(tick) => formatPercent(tick)} tick={{fill: '#9CA3AF', fontSize: 10}}/>
                                            <Tooltip contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563'}} formatter={(value: number) => [formatPercent(value), "Utilization"]} />
                                            <Line type="monotone" dataKey="util" stroke="#3B82F6" strokeWidth={2} dot={false} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex items-center justify-center h-full text-gray-500">
                                        No time series data available.
                                    </div>
                                )}
                            </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default JobsPage;
