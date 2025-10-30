import { Company, Job, Insight, SavingOpportunity, CompanyStage, InsightSeverity, InsightStatus, SavingsStatus } from '../types';

let AIRTABLE_API_KEY: string | null = null;
let AIRTABLE_BASE_ID: string | null = null;

const API_URL = 'https://api.airtable.com/v0';

interface AirtableRecord {
  id: string;
  fields: { [key: string]: any };
}

// =================================================================================
// Configuration
// =================================================================================

export const setupAirtable = (apiKey: string, baseId: string) => {
  AIRTABLE_API_KEY = apiKey;
  AIRTABLE_BASE_ID = baseId;
};

export const verifyConnection = async (apiKey: string, baseId: string): Promise<boolean> => {
    const tableName = 'Companies / Pilots';
    const url = `${API_URL}/${baseId}/${encodeURIComponent(tableName)}?maxRecords=1`;
    try {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${apiKey}` }
        });
        return response.ok;
    } catch (error) {
        console.error("Airtable connection verification failed:", error);
        return false;
    }
};

// =================================================================================
// Data Parsing Helpers
// =================================================================================

/**
 * Robustly parses a numeric field from Airtable.
 * It handles raw numbers, strings with currency/commas, and array values 
 * from rollups/lookup fields (e.g., [123] or ['$123.45']).
 */
const _parseAirtableNumber = (fieldValue: any): number => {
  if (fieldValue === undefined || fieldValue === null) {
    return 0;
  }

  // Handle Airtable's special NaN object for empty rollups
  if (typeof fieldValue === 'object' && fieldValue !== null && 'specialValue' in fieldValue) {
    return 0;
  }

  // If it's a rollup/lookup, it might be an array. Take the first element.
  const value = Array.isArray(fieldValue) ? fieldValue[0] : fieldValue;
  
  if (value === undefined || value === null) {
    return 0;
  }

  if (typeof value === 'number') {
    return value;
  }

  if (typeof value === 'string') {
    // Remove currency symbols, commas, and whitespace then parse
    const cleanedString = value.replace(/[$,\s]/g, '');
    if (cleanedString === '') return 0;
    const num = parseFloat(cleanedString);
    return isNaN(num) ? 0 : num;
  }
  
  return 0;
};


// =================================================================================
// Data Fetching and Caching
// =================================================================================

let companiesCache: Company[] | null = null;

export const clearCache = () => {
    companiesCache = null;
}

const _fetchTable = async (tableName: string): Promise<AirtableRecord[]> => {
    if (!AIRTABLE_API_KEY || !AIRTABLE_BASE_ID) {
        throw new Error("Airtable credentials are not set up.");
    }
    const url = `${API_URL}/${AIRTABLE_BASE_ID}/${encodeURIComponent(tableName)}`;
    try {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${AIRTABLE_API_KEY}` }
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Airtable API error for table ${tableName}: ${errorData.error?.message || response.statusText}`);
        }
        const data = await response.json();
        return data.records as AirtableRecord[];
    } catch (error) {
        console.error(`Failed to fetch from table ${tableName}:`, error);
        return []; // Return empty array on failure to prevent app crash
    }
};

/**
 * Fetches raw, unprocessed data from an Airtable table for debugging purposes.
 */
export const fetchRawTableData = async (tableName: string): Promise<AirtableRecord[]> => {
    return await _fetchTable(tableName);
};

const getCompanies = async (): Promise<Company[]> => {
    if (companiesCache) return companiesCache;
    
    const records = await _fetchTable('Companies / Pilots');
    companiesCache = records.map(r => ({
        id: r.id,
        name: r.fields['Company Name'],
        cloud: r.fields['Cloud'],
        region: r.fields['Region'],
        monthlySpend: _parseAirtableNumber(r.fields['Monthly AI Compute Spend ($)']),
        avgGpuUtil: _parseAirtableNumber(r.fields['Avg GPU Utilization (%)']),
        totalRealizedSavings: _parseAirtableNumber(r.fields['Total Realized Savings ($)']),
        potentialMonthlySavings: _parseAirtableNumber(r.fields['Potential Monthly Savings ($)']),
        stage: r.fields['Stage'] as CompanyStage,
        startDate: r.fields['Start Date'],
        tags: r.fields['Tags'] || [],
        infraNotes: r.fields['Infra Notes'] || '',
    }));
    return companiesCache;
};

export const fetchCompanies = (): Promise<Company[]> => getCompanies();

export const fetchJobs = async (): Promise<Job[]> => {
    const records = await _fetchTable('Jobs / Runs');
    const companies = await getCompanies();
    const companyMap = new Map(companies.map(c => [c.id, c.name]));
    
    const jobs = records.map(r => ({
        id: r.fields['Run ID'] || r.id,
        companyId: (r.fields['Company'] && r.fields['Company'][0]) || '',
        companyName: companyMap.get((r.fields['Company'] && r.fields['Company'][0])) || 'Unknown',
        jobType: r.fields['Job Type'],
        gpuType: r.fields['GPU Type'],
        gpuCount: _parseAirtableNumber(r.fields['GPU Count']),
        startTime: r.fields['Start Time'],
        endTime: r.fields['End Time'],
        runHours: _parseAirtableNumber(r.fields['Run Hours']),
        gpuUtil: _parseAirtableNumber(r.fields['GPU Util %']),
        idleGpuHours: _parseAirtableNumber(r.fields['Idle GPU Hours']),
        cost: _parseAirtableNumber(r.fields['Cost ($)']),
        wasteFlag: r.fields['Waste Flag'] || false,
        notes: r.fields['Notes'],
        // Assuming time series is not in Airtable for now
        gpuUtilTimeSeries: undefined,
    }));

    return jobs.filter(job => job.companyName !== 'Unknown');
};

export const fetchInsights = async (): Promise<Insight[]> => {
    const records = await _fetchTable('Insights / Reports');
    const companies = await getCompanies();
    const companyMap = new Map(companies.map(c => [c.id, c.name]));

    const insights = records.map(r => ({
        id: r.fields['Insight ID'] || r.id,
        companyId: (r.fields['Company'] && r.fields['Company'][0]) || '',
        companyName: companyMap.get((r.fields['Company'] && r.fields['Company'][0])) || 'Unknown',
        relatedRunId: (r.fields['Related Run'] && r.fields['Related Run'][0]) || undefined,
        date: r.fields['Date'],
        category: r.fields['Category'],
        severity: r.fields['Severity'] as InsightSeverity,
        summary: r.fields['Summary'],
        recommendedAction: r.fields['Recommended Action'],
        estSavings: _parseAirtableNumber(r.fields['Est Savings ($)']),
        status: r.fields['Status'] as InsightStatus,
    }));

    return insights.filter(insight => insight.companyName !== 'Unknown');
};

export const fetchSavings = async (): Promise<SavingOpportunity[]> => {
    const records = await _fetchTable('Savings Tracker');
    const companies = await getCompanies();
    const companyMap = new Map(companies.map(c => [c.id, c.name]));

    const savings = records.map(r => ({
        id: r.fields['Opportunity'] || r.id,
        opportunity: r.fields['Opportunity'],
        companyId: (r.fields['Company'] && r.fields['Company'][0]) || '',
        companyName: companyMap.get((r.fields['Company'] && r.fields['Company'][0])) || 'Unknown',
        source: r.fields['Source'],
        baseline: _parseAirtableNumber(r.fields['Baseline']),
        current: _parseAirtableNumber(r.fields['Current']),
        estimatedMonthlySavings: _parseAirtableNumber(r.fields['Estimated Monthly Savings']),
        realizedSavings: _parseAirtableNumber(r.fields['Realized Savings']),
        status: r.fields['Status'] as SavingsStatus,
        startDate: r.fields['Start Date'],
        endDate: r.fields['End Date'],
    }));

    return savings.filter(saving => saving.companyName !== 'Unknown');
};

// Functions to fetch data for the detail drawer
export const fetchJobsByCompanyId = async (companyId: string): Promise<Job[]> => {
    const allJobs = await fetchJobs();
    return allJobs.filter(j => j.companyId === companyId);
};
export const fetchInsightsByCompanyId = async (companyId: string): Promise<Insight[]> => {
    const allInsights = await fetchInsights();
    return allInsights.filter(i => i.companyId === companyId);
};
export const fetchSavingsByCompanyId = async (companyId: string): Promise<SavingOpportunity[]> => {
    const allSavings = await fetchSavings();
    return allSavings.filter(s => s.companyId === companyId);
};

// These are not used in the current app but kept for API consistency
export const fetchCompanyById = async (id: string): Promise<Company | undefined> => {
    const companies = await getCompanies();
    return companies.find(c => c.id === id);
}
export const fetchJobById = async (id: string): Promise<Job | undefined> => {
    const jobs = await fetchJobs();
    return jobs.find(j => j.id === id);
}