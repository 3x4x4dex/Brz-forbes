
import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabaseClient';
import { ClientData, EconomicReport } from './types';
import { RichCard } from './components/RichCard';
import { StatsPanel } from './components/StatsPanel';
import { generateEconomicReport } from './services/geminiService';
import { ShieldAlert, RefreshCw, TrendingUp, UserCheck, Database } from 'lucide-react';

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<ClientData[]>([]);
  const [report, setReport] = useState<EconomicReport | null>(null);

  const processRealData = (rawData: any[]): ClientData[] => {
    return rawData.map((item) => {
      // Mapeamento baseado no print da tabela: user_name (texto) e rus (número)
      const wealth = Number(item.rus || 0);
      const name = item.user_name || "Cidadão Anonimizado";

      return {
        ...item,
        // Usamos user_name como ID único já que é a chave na tabela
        id: item.user_name || Math.random().toString(36).substr(2, 9),
        user_name: name,
        rus: wealth,
        total_wealth: wealth,
        job: "Membro da Elite" // Valor padrão caso a coluna 'job' não exista
      };
    });
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Buscando as colunas confirmadas: user_name e rus
      const { data, error: sbError } = await supabase
        .from('clients')
        .select('user_name, rus');

      if (sbError) throw sbError;
      
      if (!data || data.length === 0) {
        setClients([]);
        setLoading(false);
        return;
      }

      const processed = processRealData(data);
      
      // Ordenação decrescente: do maior 'rus' para o menor
      const sorted = processed
        .sort((a, b) => b.total_wealth - a.total_wealth)
        .slice(0, 20);

      setClients(sorted);

      // Geração automática de análise econômica via Gemini
      try {
        const aiReport = await generateEconomicReport(sorted);
        setReport(aiReport);
      } catch (aiErr) {
        console.error("Falha na análise da IA:", aiErr);
      }

    } catch (err: any) {
      console.error("Erro Supabase:", err);
      setError(`Erro de conexão com a tabela 'clients': ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-slate-200 selection:bg-emerald-500/30">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#0a0a0b]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <UserCheck className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter text-white uppercase italic">
                BRz RP <span className="text-emerald-500">FORBES</span>
              </h1>
              <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500">
                Data Source: clients (user_name + rus)
              </p>
            </div>
          </div>
          <button 
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2 rounded-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 transition-all disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span className="text-sm font-bold uppercase tracking-widest">Sincronizar Banco</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {error && (
          <div className="mb-12 p-8 bg-red-500/5 border border-red-500/20 rounded-3xl flex flex-col items-center text-center gap-4">
            <ShieldAlert size={48} className="text-red-500 opacity-50" />
            <div className="space-y-1">
              <p className="text-lg font-bold text-red-400">Falha na Sincronização</p>
              <p className="text-sm text-red-400/70 max-w-md">{error}</p>
            </div>
          </div>
        )}

        {report && !loading && !error && (
          <div className="mb-12 relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-500/[0.03] to-blue-500/[0.03] border border-white/5 p-8">
            <div className="flex items-center gap-3 mb-6">
              <TrendingUp size={20} className="text-emerald-400" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">Economic Analysis</span>
            </div>
            <p className="text-2xl font-light leading-relaxed text-slate-100 italic mb-8">
              "{report.summary}"
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                <span className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Trend Dominante</span>
                <span className="text-lg font-bold text-white">{report.topTrend}</span>
              </div>
              <div className="bg-white/5 rounded-2xl p-5 border border-white/5">
                <span className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Índice de Concentração</span>
                <span className="text-lg font-bold text-white">{report.inequalityScore}</span>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 space-y-4">
            <RefreshCw size={64} className="animate-spin text-emerald-500/10" />
            <div className="flex items-center gap-2 text-slate-500">
               <Database size={16} />
               <p className="text-sm font-bold uppercase tracking-[0.3em] animate-pulse">Consultando 'clients'...</p>
            </div>
          </div>
        ) : clients.length > 0 ? (
          <>
            <div className="mb-20">
               <h2 className="text-center text-[10px] font-black uppercase tracking-[0.5em] text-emerald-500 mb-8 opacity-50">Cúpula de Poder</h2>
               <div className="max-w-xl mx-auto transform hover:scale-[1.02] transition-transform duration-700">
                  <RichCard client={clients[0]} rank={1} />
               </div>
            </div>

            <StatsPanel data={clients} />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
              {clients.slice(1).map((client, index) => (
                <RichCard key={String(client.id)} client={client} rank={index + 2} />
              ))}
            </div>
          </>
        ) : !error && (
          <div className="text-center py-32 bg-white/5 rounded-3xl border border-dashed border-white/10">
            <p className="text-slate-500 uppercase tracking-widest text-sm">Nenhum milionário encontrado no banco de dados.</p>
          </div>
        )}
      </main>

      <footer className="border-t border-white/5 py-12 bg-black/40">
        <div className="mx-auto max-w-7xl px-4 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 opacity-30 grayscale hover:grayscale-0 transition-all">
            <Database size={14} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Supabase Engine</span>
          </div>
          <p className="text-[10px] text-slate-700 uppercase tracking-widest font-black">
            BRz Roleplay Network &copy; 2024 - Todos os Direitos Reservados
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
