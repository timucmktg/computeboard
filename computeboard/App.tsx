import React, { useState, useMemo, useEffect } from 'react';
import { Home, Building, Wrench, Lightbulb, TrendingUp, BarChart2, UserCog, Briefcase, LogOut, Loader2 } from 'lucide-react';
import HomePage from './features/home/HomePage';
import CompaniesPage from './features/companies/CompaniesPage';
import JobsPage from './features/jobs/JobsPage';
import InsightsPage from './features/insights/InsightsPage';
import SavingsPage from './features/savings/SavingsPage';
import ChartsPage from './features/charts/ChartsPage';
import AdminPage from './features/admin/AdminPage';
import { Role } from './types';
import { setupAirtable, verifyConnection, clearCache } from './services/airtable.service';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'companies', label: 'Companies', icon: Building, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'jobs', label: 'Jobs', icon: Briefcase, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'insights', label: 'Insights', icon: Lightbulb, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'savings', label: 'Savings', icon: TrendingUp, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'charts', label: 'Charts', icon: BarChart2, roles: ['Admin', 'Analyst', 'Viewer'] },
  { id: 'admin', label: 'Admin', icon: UserCog, roles: ['Admin'] },
];

const AirtableConnectForm: React.FC<{ onConnect: (key: string, base: string) => void; error: string | null; isConnecting: boolean }> = ({ onConnect, error, isConnecting }) => {
    const [apiKey, setApiKey] = useState('');
    const [baseId, setBaseId] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onConnect(apiKey, baseId);
    };
    
    return (
        <div className="fixed inset-0 bg-brand-dark bg-opacity-90 flex items-center justify-center z-50">
            <div className="bg-brand-secondary p-8 rounded-lg shadow-2xl w-full max-w-md border border-gray-700">
                <div className="flex items-center space-x-4 mb-6">
                  <Wrench className="h-10 w-10 text-brand-accent" />
                  <div>
                    <h2 className="text-2xl font-bold text-white">Connect to Airtable</h2>
                    <p className="text-gray-400">Enter your credentials to load your data.</p>
                  </div>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="apiKey" className="block text-sm font-medium text-gray-300">API Key</label>
                        <input
                            id="apiKey"
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            className="mt-1 block w-full bg-brand-dark border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-brand-accent focus:border-brand-accent"
                            placeholder="key..."
                            required
                        />
                    </div>
                    <div>
                        <label htmlFor="baseId" className="block text-sm font-medium text-gray-300">Base ID</label>
                        <input
                            id="baseId"
                            type="text"
                            value={baseId}
                            onChange={(e) => setBaseId(e.target.value)}
                            className="mt-1 block w-full bg-brand-dark border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-brand-accent focus:border-brand-accent"
                            placeholder="app..."
                            required
                        />
                    </div>
                    {error && <p className="text-red-400 text-sm">{error}</p>}
                    <button
                        type="submit"
                        disabled={isConnecting}
                        className="w-full flex justify-center items-center bg-brand-accent hover:bg-brand-accent-hover text-white font-bold py-2 px-4 rounded-md transition duration-150 ease-in-out disabled:opacity-50 disabled:cursor-wait"
                    >
                        {isConnecting ? <Loader2 className="animate-spin h-5 w-5" /> : 'Connect'}
                    </button>
                </form>
            </div>
        </div>
    );
};


const App: React.FC = () => {
  const [activePage, setActivePage] = useState<string>('home');
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Mock current user role. In a real app, this would come from an auth context.
  const currentUserRole: Role = 'Admin'; 

  useEffect(() => {
    const apiKey = localStorage.getItem('airtableApiKey');
    const baseId = localStorage.getItem('airtableBaseId');
    if (apiKey && baseId) {
        handleConnect(apiKey, baseId);
    }
  }, []);

  const handleConnect = async (apiKey: string, baseId: string) => {
    setIsConnecting(true);
    setConnectionError(null);
    const success = await verifyConnection(apiKey, baseId);
    if (success) {
        localStorage.setItem('airtableApiKey', apiKey);
        localStorage.setItem('airtableBaseId', baseId);
        setupAirtable(apiKey, baseId);
        setIsConnected(true);
    } else {
        setConnectionError('Connection failed. Please check your API Key and Base ID.');
        localStorage.removeItem('airtableApiKey');
        localStorage.removeItem('airtableBaseId');
    }
    setIsConnecting(false);
  };
  
  const handleDisconnect = () => {
    localStorage.removeItem('airtableApiKey');
    localStorage.removeItem('airtableBaseId');
    clearCache();
    setIsConnected(false);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'home': return <HomePage />;
      case 'companies': return <CompaniesPage currentUserRole={currentUserRole} />;
      case 'jobs': return <JobsPage />;
      case 'insights': return <InsightsPage currentUserRole={currentUserRole} />;
      case 'savings': return <SavingsPage />;
      case 'charts': return <ChartsPage />;
      case 'admin': return <AdminPage />;
      default: return <HomePage />;
    }
  };
  
  const accessibleNavItems = useMemo(() => NAV_ITEMS.filter(item => item.roles.includes(currentUserRole)), [currentUserRole]);

  if (!isConnected) {
    return <AirtableConnectForm onConnect={handleConnect} error={connectionError} isConnecting={isConnecting} />;
  }

  return (
    <>
      <div className="min-h-screen flex flex-col">
        <header className="bg-brand-secondary border-b border-gray-700 sticky top-0 z-40">
          <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <Wrench className="h-8 w-8 text-brand-accent" />
                <span className="font-bold text-xl text-white">WastedCompute.ai ComputeBoard</span>
              </div>
              <div className="hidden md:flex items-center">
                <div className="flex items-baseline space-x-4">
                  {accessibleNavItems.map(item => (
                    <button
                      key={item.id}
                      onClick={() => setActivePage(item.id)}
                      className={`flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-150 ${
                        activePage === item.id
                          ? 'bg-brand-accent text-white'
                          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                      }`}
                    >
                      <item.icon className="h-5 w-5 mr-2" />
                      {item.label}
                    </button>
                  ))}
                </div>
                 <button
                    onClick={handleDisconnect}
                    title="Disconnect from Airtable"
                    className="ml-6 flex items-center p-2 rounded-full text-sm font-medium transition-colors duration-150 text-gray-400 hover:bg-red-500/20 hover:text-red-400"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
              </div>
              <div className="md:hidden">
                {/* Placeholder for potential mobile-specific header actions */}
              </div>
            </div>
          </nav>
        </header>
        <main className="flex-grow container mx-auto p-4 sm:p-6 lg:p-8">
          {renderPage()}
        </main>
        {/* Mobile navigation */}
         <div className="md:hidden fixed bottom-0 left-0 right-0 bg-brand-secondary border-t border-gray-700 flex justify-around py-2 z-40">
           {accessibleNavItems.map(item => (
             <button
               key={item.id}
               onClick={() => setActivePage(item.id)}
               className={`flex flex-col items-center w-full text-xs font-medium transition-colors duration-150 ${
                 activePage === item.id ? 'text-brand-accent' : 'text-gray-400 hover:text-white'
               }`}
             >
               <item.icon className="h-6 w-6 mb-1" />
               {item.label}
             </button>
           ))}
         </div>
         <div className="pb-16 md:pb-0"></div> {/* Spacer for mobile nav */}
      </div>
    </>
  );
};

export default App;