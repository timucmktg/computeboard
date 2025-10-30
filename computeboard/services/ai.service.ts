import { GoogleGenAI } from "@google/genai";
import { Company, Job, Insight, SavingOpportunity } from '../types';

export const getAIResponse = async (query: string, context: { companies: Company[], jobs: Job[], insights: Insight[], savings: SavingOpportunity[] }): Promise<string> => {
    if (!process.env.API_KEY) {
        return "Error: API_KEY for Gemini is not configured. Please set the API_KEY environment variable.";
    }
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Minimize the context to essential fields to fit within token limits and improve performance.
        const relevantContext = {
            companies: context.companies.map(({id, name, monthlySpend, avgGpuUtil, totalRealizedSavings, potentialMonthlySavings, stage}) => ({id, name, monthlySpend, avgGpuUtil, totalRealizedSavings, potentialMonthlySavings, stage})),
            jobs: context.jobs.map(({id, companyName, jobType, gpuUtil, cost, wasteFlag}) => ({id, companyName, jobType, gpuUtil, cost, wasteFlag})),
            insights: context.insights.map(({id, companyName, category, severity, summary, estSavings, status}) => ({id, companyName, category, severity, summary, estSavings, status})),
            savings: context.savings.map(({id, companyName, opportunity, estimatedMonthlySavings, realizedSavings, status}) => ({id, companyName, opportunity, estimatedMonthlySavings, realizedSavings, status}))
        };
        
        const stringifiedContext = JSON.stringify(relevantContext);

        const prompt = `
            You are a FinOps expert analyzing cloud compute data for WastedCompute.ai.
            Based on the following JSON data, answer the user's question concisely and helpfully.
            Use markdown for formatting if it improves clarity (e.g., lists, bolding).
            Do not mention that you are an AI or that you were given data. Just answer the question directly.
            If the data is insufficient to answer, say so.

            DATA CONTEXT (JSON):
            ---
            ${stringifiedContext.substring(0, 100000)}
            ---

            USER QUESTION:
            ${query}
        `;
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error getting AI response:", error);
        return "Sorry, I encountered an error trying to process your request. Please check the console for more details.";
    }
};
