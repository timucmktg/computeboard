import React, { useState, useEffect, useMemo } from 'react';
import { fetchCompanies } from '../../services/airtable.service';
import { Company, Role } from '../../types';
import { formatCurrency, formatPercent, formatDate } from '../../lib/utils';
import { Search, ChevronRight, Zap } from 'lucide-react';
import CompanyDetailDrawer from './CompanyDetailDrawer';

interface CompaniesPageProps {
  currentUserRole: Role;
}

const CompaniesPage: React.FC<CompaniesPageProps> = ({ currentUserRole }) => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchCompanies();
        setCompanies(data);
      } catch (error) {
        console.error("Failed to fetch companies:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  
  const filteredCompanies = useMemo(() => {
    return companies.filter(company => 
      company.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [companies, searchTerm]);

  const handleRowClick = (company: Company) => {
    setSelectedCompany(company);
  };

  const handleCloseDrawer = () => {
    setSelectedCompany(null);
  };

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Companies</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-brand-secondary border border-gray-600 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-brand-accent"
          />
        </div>
      </div>

      <div className="bg-brand-secondary rounded-lg shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-gray-600 bg-gray-800/50 text-sm text-gray-400">
                <th className="p-4">Company Name</th>
                <th className="p-4">Cloud</th>
                <th className="p-4">Region</th>
                <th className="p-4">Monthly Spend</th>
                <th className="p-4">Avg GPU Util %</th>
                <th className="p-4">Total Realized Savings</th>
                <th className="p-4">Potential Monthly Savings</th>
                <th className="p-4">Stage</th>
                <th className="p-4">Start Date</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.map(company => (
                <tr key={company.id} onClick={() => handleRowClick(company)} className="border-b border-gray-700 hover:bg-gray-800/50 cursor-pointer transition-colors duration-150">
                  <td className="p-4 font-medium">{company.name}</td>
                  <td className="p-4">{company.cloud}</td>
                  <td className="p-4">{company.region}</td>
                  <td className="p-4">{formatCurrency(company.monthlySpend)}</td>
                  <td className="p-4">{company.avgGpuUtil > 0 ? formatPercent(company.avgGpuUtil) : '—'}</td>
                  <td className="p-4 text-green-400">{company.totalRealizedSavings > 0 ? formatCurrency(company.totalRealizedSavings) : '—'}</td>
                  <td className="p-4 text-yellow-400">{company.potentialMonthlySavings > 0 ? formatCurrency(company.potentialMonthlySavings) : '—'}</td>
                  <td className="p-4">{company.stage}</td>
                  <td className="p-4">{formatDate(company.startDate)}</td>
                  <td className="p-4"><ChevronRight className="h-5 w-5 text-gray-500" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {selectedCompany && <CompanyDetailDrawer company={selectedCompany} onClose={handleCloseDrawer} currentUserRole={currentUserRole} />}
    </div>
  );
};

export default CompaniesPage;