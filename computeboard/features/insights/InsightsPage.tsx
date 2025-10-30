
import React, { useState, useEffect, useMemo } from 'react';
import { fetchInsights } from '../../services/airtable.service';
import { Insight, InsightSeverity, InsightStatus, Role } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Lightbulb, DollarSign, ExternalLink, Zap } from 'lucide-react';

interface InsightCardProps {
    insight: Insight;
    canEdit: boolean;
}

const InsightCard: React.FC<InsightCardProps> = ({ insight, canEdit }) => {
    const severityStyles = {
        [InsightSeverity.Critical]: {
            border: 'border-red-500',
            bg: 'bg-red-500/10',
            badge: 'bg-red-500/20 text-red-400 border-red-500/30'
        },
        [InsightSeverity.High]: {
            border: 'border-orange-500',
            bg: 'bg-orange-500/10',
            badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30'
        },
        [InsightSeverity.Medium]: {
            border: 'border-yellow-500',
            bg: 'bg-yellow-500/10',
            badge: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
        },
        [InsightSeverity.Low]: {
            border: 'border-blue-500',
            bg: 'bg-blue-500/10',
            badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
        },
    };

    const statusColors: { [key in InsightStatus]: string } = {
        [InsightStatus.Open]: 'bg-blue-500/20 text-blue-400',
        [InsightStatus.InProgress]: 'bg-yellow-500/20 text-yellow-400',
        [InsightStatus.Resolved]: 'bg-green-500/20 text-green-400',
        [InsightStatus.WontFix]: 'bg-gray-500/20 text-gray-400',
    };

    const style = severityStyles[insight.severity];

    return (
        <div className={`border-l-4 ${style.border} ${style.bg} p-4 rounded-r-lg shadow-md flex flex-col justify-between space-y-3`}>
            <div>
                <div className="flex justify-between items-start">
                    <div>
                        <p className="font-bold text-lg">{insight.companyName}</p>
                        <p className="text-sm text-gray-400">{insight.category} &bull; {formatDate(insight.date)}</p>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${style.badge}`}>{insight.severity}</span>
                </div>
                <p className="text-sm text-gray-300 mt-2">{insight.summary}</p>
                <p className="text-sm mt-2"><span className="font-semibold">Action:</span> {insight.recommendedAction}</p>
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-gray-700/50">
                <div className="flex items-center space-x-2 text-green-400">
                    <DollarSign className="h-5 w-5" />
                    <span className="font-semibold">{formatCurrency(insight.estSavings)}</span>
                    <span className="text-xs text-gray-400">(Est. Savings)</span>
                </div>
                <div className="flex items-center space-x-2">
                     <select 
                        defaultValue={insight.status} 
                        disabled={!canEdit}
                        className={`bg-brand-dark border border-gray-600 rounded-md text-xs py-1 px-2 focus:outline-none focus:ring-2 focus:ring-brand-accent ${!canEdit ? 'cursor-not-allowed' : ''}`}
                     >
                        {Object.values(InsightStatus).map(s => <option key={s} value={s}>{s}</option>)}
                     </select>
                    {insight.relatedRunId && <button className="p-1.5 rounded hover:bg-gray-700 text-gray-400" title={`View Run ${insight.relatedRunId}`}><ExternalLink className="h-4 w-4" /></button>}
                </div>
            </div>
        </div>
    );
};

interface InsightsPageProps {
  currentUserRole: Role;
}

const InsightsPage: React.FC<InsightsPageProps> = ({ currentUserRole }) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);

  const canEdit = useMemo(() => ['Admin', 'Analyst'].includes(currentUserRole), [currentUserRole]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchInsights();
        setInsights(data);
      } catch (error) {
        console.error("Failed to fetch insights:", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const groupedInsights = useMemo(() => {
    const groups: { [key in InsightSeverity]?: Insight[] } = {};
    const severityOrder = [InsightSeverity.Critical, InsightSeverity.High, InsightSeverity.Medium, InsightSeverity.Low];
    
    for (const insight of insights) {
      if (!groups[insight.severity]) {
        groups[insight.severity] = [];
      }
      groups[insight.severity]?.push(insight);
    }

    return severityOrder.map(severity => ({
        severity,
        insights: groups[severity] || [],
    })).filter(group => group.insights.length > 0);

  }, [insights]);
  
  if (loading) {
    return <div className="flex justify-center items-center h-64"><Zap className="animate-spin h-8 w-8 text-brand-accent" /></div>;
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold flex items-center"><Lightbulb className="mr-2"/>Insights</h1>
      </div>
      
      {groupedInsights.map(({ severity, insights }) => (
        <div key={severity}>
          <h2 className="text-xl font-semibold mb-4 capitalize">{severity}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {insights.map(insight => (
              <InsightCard key={insight.id} insight={insight} canEdit={canEdit} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default InsightsPage;
