import React, { useState } from 'react';
import { UserCog, ShieldCheck, Database, Server, Loader2 } from 'lucide-react';
import { fetchRawTableData } from '../../services/airtable.service';

const AdminPage: React.FC = () => {
  const [showDebug, setShowDebug] = useState(false);
  const [debugData, setDebugData] = useState<any>(null);
  const [debugLoading, setDebugLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTable, setActiveTable] = useState<string | null>(null);

  const handleFetchDebugData = async (tableName: string) => {
    setDebugLoading(true);
    setDebugData(null);
    setError(null);
    setActiveTable(tableName);
    try {
      const rawData = await fetchRawTableData(tableName);
      setDebugData(rawData);
    } catch (e: any) {
      setError(`Failed to fetch data: ${e.message}`);
    } finally {
      setDebugLoading(false);
    }
  };
  
  const tablesToDebug = [
      'Companies / Pilots',
      'Jobs / Runs',
      'Insights / Reports',
      'Savings Tracker',
  ];

  return (
    <div className="space-y-8">
      <div className="bg-brand-secondary p-8 rounded-lg shadow-lg text-center">
        <div className="flex justify-center mb-4">
          <UserCog className="h-16 w-16 text-brand-accent" />
        </div>
        <h1 className="text-3xl font-bold mb-2">Admin Control Center</h1>
        <p className="text-gray-400">This area is restricted to administrators.</p>
        <div className="mt-6 border-t border-gray-700 pt-6">
          <p className="flex items-center justify-center text-green-400">
            <ShieldCheck className="h-5 w-5 mr-2" />
            You have full administrative privileges.
          </p>
        </div>
      </div>

      <div className="bg-brand-secondary p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center">
            <Database className="h-6 w-6 mr-3 text-brand-accent"/>
            Airtable Raw Data Inspector
          </h2>
          <button
            onClick={() => setShowDebug(!showDebug)}
            className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition duration-150 ease-in-out"
          >
            {showDebug ? 'Hide Inspector' : 'Show Inspector'}
          </button>
        </div>

        {showDebug && (
          <div className="mt-6 pt-6 border-t border-gray-700">
            <p className="text-gray-400 mb-4">
              Use this tool to fetch raw, unprocessed data directly from an Airtable table. This is useful for debugging field name mismatches or unexpected data formats.
            </p>
            <div className="flex flex-wrap gap-4 mb-4">
              {tablesToDebug.map(tableName => (
                <button
                    key={tableName}
                    onClick={() => handleFetchDebugData(tableName)}
                    disabled={debugLoading}
                    className="flex items-center bg-brand-accent hover:bg-brand-accent-hover text-white font-bold py-2 px-4 rounded-md transition duration-150 ease-in-out disabled:opacity-50 disabled:cursor-wait"
                >
                  <Server className="h-5 w-5 mr-2" />
                  Fetch "{tableName}"
                </button>
              ))}
            </div>
            {debugLoading && (
              <div className="flex justify-center items-center h-48 bg-brand-dark rounded-md">
                <Loader2 className="animate-spin h-8 w-8 text-brand-accent" />
                 <p className="ml-4">Fetching from "{activeTable}"...</p>
              </div>
            )}
            {error && (
                <div className="bg-red-900/50 text-red-300 p-4 rounded-md">
                    <p className="font-bold">Error:</p>
                    <p>{error}</p>
                </div>
            )}
            {debugData && (
              <div>
                <h3 className="text-lg font-semibold mb-2">Raw JSON Response from "{activeTable}":</h3>
                <pre className="bg-brand-dark p-4 rounded-md overflow-x-auto text-xs text-gray-300 max-h-96">
                  {JSON.stringify(debugData, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;