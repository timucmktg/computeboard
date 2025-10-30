import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Loader2, CornerDownLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { fetchCompanies, fetchJobs, fetchInsights, fetchSavings } from '../../services/airtable.service';
import { getAIResponse } from '../../services/ai.service';
import { Company, Job, Insight, SavingOpportunity } from '../../types';

interface AIAssistantProps {
    onClose: () => void;
}

const AIAssistant: React.FC<AIAssistantProps> = ({ onClose }) => {
    const [query, setQuery] = useState('');
    const [response, setResponse] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const dataCache = useRef<{
        companies: Company[],
        jobs: Job[],
        insights: Insight[],
        savings: SavingOpportunity[]
    } | null>(null);

    useEffect(() => {
        // Focus input on mount
        inputRef.current?.focus();

        // Add keyboard listener for 'Escape' key
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);
    
    // Pre-fetch data when component mounts
    useEffect(() => {
        const loadAllData = async () => {
             if (dataCache.current) return;
             try {
                const [companies, jobs, insights, savings] = await Promise.all([
                    fetchCompanies(),
                    fetchJobs(),
                    fetchInsights(),
                    fetchSavings()
                ]);
                dataCache.current = { companies, jobs, insights, savings };
             } catch (e) {
                setError("Could not load data context for AI assistant.");
             }
        };
        loadAllData();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim() || isLoading) return;

        setIsLoading(true);
        setResponse('');
        setError(null);
        
        if (!dataCache.current) {
            setError("Data context is not loaded yet. Please try again in a moment.");
            setIsLoading(false);
            return;
        }

        try {
            const aiResponse = await getAIResponse(query, dataCache.current);
            setResponse(aiResponse);
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-20" onClick={onClose}>
            <div className="bg-brand-secondary w-full max-w-2xl rounded-lg shadow-2xl border border-gray-700" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-gray-700">
                    <form onSubmit={handleSubmit}>
                        <div className="relative">
                            <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-brand-accent" />
                            <input
                                ref={inputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Ask about your data... (e.g., 'Which company has the highest spend?')"
                                className="w-full bg-brand-dark border border-gray-600 rounded-md pl-10 pr-12 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-accent"
                                disabled={isLoading}
                            />
                             <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" disabled={isLoading || !query.trim()}>
                                <CornerDownLeft className="h-5 w-5" />
                            </button>
                        </div>
                    </form>
                </div>
                <div className="p-6 min-h-[200px] max-h-[60vh] overflow-y-auto">
                    {isLoading && (
                        <div className="flex items-center justify-center h-full">
                            <Loader2 className="h-8 w-8 animate-spin text-brand-accent" />
                            <p className="ml-4 text-gray-400">Thinking...</p>
                        </div>
                    )}
                    {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
                    {response && (
                         <div className="text-gray-300 space-y-2">
                             <ReactMarkdown
                                components={{
                                    h1: ({node, ...props}) => <h1 className="text-xl font-bold text-white" {...props} />,
                                    h2: ({node, ...props}) => <h2 className="text-lg font-bold text-white" {...props} />,
                                    h3: ({node, ...props}) => <h3 className="text-md font-bold text-white" {...props} />,
                                    p: ({node, ...props}) => <p className="mb-2 leading-relaxed" {...props} />,
                                    ul: ({node, ...props}) => <ul className="list-disc list-inside space-y-1 my-2" {...props} />,
                                    ol: ({node, ...props}) => <ol className="list-decimal list-inside space-y-1 my-2" {...props} />,
                                    li: ({node, ...props}) => <li className="pl-2" {...props} />,
                                    strong: ({node, ...props}) => <strong className="font-bold text-white" {...props} />,
                                    code: ({node, ...props}) => <code className="bg-brand-dark px-1 py-0.5 rounded text-sm text-yellow-300" {...props} />,
                                }}
                             >{response}</ReactMarkdown>
                        </div>
                    )}
                     {!isLoading && !response && !error && (
                        <div className="text-center text-gray-500 py-10">
                            <p>Ask a question about companies, jobs, savings, or insights.</p>
                            <p className="text-xs mt-2">Examples: "Summarize insights for [Company Name]", "List all jobs with waste flags", "What is the total realized savings?"</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIAssistant;
