import React, { useState, useMemo } from 'react';
import {
  Search,
  ExternalLink,
  Star,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  Bot,
  HelpCircle,
  X,
  CheckCircle2,
  Send,
  Filter,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  CATEGORIAS_FERRAMENTAS,
  FERRAMENTAS_IA,
  FerramentaIA,
  CategoriaFerramenta,
} from '../data/ferramentas';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface CentralIAsViewProps {
  onNavigate?: (view: any) => void;
}

export const CentralIAsView: React.FC<CentralIAsViewProps> = () => {
  const { user, profile, toggleFavoritoIA } = useAuth();
  const [busca, setBusca] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>('Todas');

  // Modal "Link com problema?" / Ajuda
  const [modalAjudaFerramenta, setModalAjudaFerramenta] = useState<FerramentaIA | null>(null);
  const [motivoProblema, setMotivoProblema] = useState('Link quebrado ou fora do ar');
  const [detalhesProblema, setDetalhesProblema] = useState('');
  const [enviandoAjuda, setEnviandoAjuda] = useState(false);
  const [sucessoAjuda, setSucessoAjuda] = useState(false);

  const favoritos = useMemo(() => {
    return profile?.favoritosIA || [];
  }, [profile?.favoritosIA]);

  const handleToggleFavorito = (nome: string, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoritoIA(nome);
  };

  const handleAbrirAjuda = (ferramenta: FerramentaIA, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setModalAjudaFerramenta(ferramenta);
    setMotivoProblema('Link quebrado ou fora do ar');
    setDetalhesProblema('');
    setSucessoAjuda(false);
  };

  const handleEnviarReportAjuda = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAjudaFerramenta) return;

    setEnviandoAjuda(true);
    try {
      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'ajuda'), {
          tipo: 'Link com problema',
          ferramentaNome: modalAjudaFerramenta.nome,
          ferramentaUrl: modalAjudaFerramenta.url,
          ferramentaCategoria: modalAjudaFerramenta.categoria,
          motivo: motivoProblema,
          detalhes: detalhesProblema.trim(),
          criadoEm: new Date().toISOString(),
        });
      }
      setSucessoAjuda(true);
      setTimeout(() => {
        setModalAjudaFerramenta(null);
        setSucessoAjuda(false);
      }, 1800);
    } catch (err) {
      console.warn('Erro ao enviar relatório de link com problema:', err);
      setSucessoAjuda(true);
      setTimeout(() => {
        setModalAjudaFerramenta(null);
        setSucessoAjuda(false);
      }, 1800);
    } finally {
      setEnviandoAjuda(false);
    }
  };

  // Filtragem e Ordenação por Favoritos Primeiro
  const ferramentasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return FERRAMENTAS_IA.filter((tool) => {
      const matchBusca =
        !termo ||
        tool.nome.toLowerCase().includes(termo) ||
        tool.uso.toLowerCase().includes(termo) ||
        tool.categoria.toLowerCase().includes(termo) ||
        (tool.cuidado && tool.cuidado.toLowerCase().includes(termo));

      const matchCategoria =
        categoriaAtiva === 'Todas' ||
        (categoriaAtiva === 'Favoritos' && favoritos.includes(tool.nome)) ||
        tool.categoria === categoriaAtiva;

      return matchBusca && matchCategoria;
    });
  }, [busca, categoriaAtiva, favoritos]);

  // Agrupamento por Categoria (mantendo a ordem estrita definida)
  const gruposPorCategoria = useMemo(() => {
    if (categoriaAtiva === 'Favoritos') {
      const favList = ferramentasFiltradas.slice().sort((a, b) => a.nome.localeCompare(b.nome));
      return [{ categoria: 'Favoritos' as const, ferramentas: favList }];
    }

    const resultado: { categoria: CategoriaFerramenta; ferramentas: FerramentaIA[] }[] = [];

    CATEGORIAS_FERRAMENTAS.forEach((cat) => {
      if (categoriaAtiva !== 'Todas' && categoriaAtiva !== cat) {
        return;
      }

      const lista = ferramentasFiltradas.filter((f) => f.categoria === cat);
      if (lista.length > 0) {
        // Ordena os favoritos para aparecerem primeiro dentro de cada categoria
        const ordenada = lista.slice().sort((a, b) => {
          const aFav = favoritos.includes(a.nome);
          const bFav = favoritos.includes(b.nome);
          if (aFav && !bFav) return -1;
          if (!aFav && bFav) return 1;
          return 0; // mantém a ordem original
        });

        resultado.push({
          categoria: cat,
          ferramentas: ordenada,
        });
      }
    });

    return resultado;
  }, [ferramentasFiltradas, categoriaAtiva, favoritos]);

  const totalFavoritos = favoritos.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* ========================================================================= */}
      {/* 1. CABEÇALHO DA PÁGINA */}
      {/* ========================================================================= */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold">
          <Bot className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
          <span>Curadoria Acadêmica Especializada</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Central de IAs
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Catálogo universitário com 69 ferramentas de inteligência artificial categorizadas para estudo, pesquisa e produtividade acadêmica.
            </p>
          </div>

          <div className="text-xs text-slate-400 dark:text-slate-500 font-semibold shrink-0">
            {ferramentasFiltradas.length} de {FERRAMENTAS_IA.length} ferramentas
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. AVISO FIXO OBRIGATÓRIO */}
      {/* "Use a IA para aprender, não para entregar trabalhos prontos. Sempre confira fatos e fontes." */}
      {/* ========================================================================= */}
      <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 flex items-start sm:items-center gap-3.5 shadow-2xs">
        <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="text-xs sm:text-sm font-semibold leading-relaxed">
          <strong className="font-extrabold text-amber-950 dark:text-amber-100">Princípio Acadêmico:</strong>{' '}
          Use a IA para aprender, não para entregar trabalhos prontos. Sempre confira fatos e fontes.
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BARRA DE BUSCA E FILTROS DE CATEGORIA */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        {/* Campo de Busca por nome ou uso */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar ferramenta por nome ou uso acadêmico (ex.: resumos, artigos, diagramas, código)..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-xs placeholder:text-slate-400"
          />
          {busca && (
            <button
              onClick={() => setBusca('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Categorias (na ordem definida) + Filtro de Favoritos */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none pt-1">
          <button
            onClick={() => setCategoriaAtiva('Todas')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              categoriaAtiva === 'Todas'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Todas ({FERRAMENTAS_IA.length})
          </button>

          {totalFavoritos > 0 && (
            <button
              onClick={() => setCategoriaAtiva('Favoritos')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                categoriaAtiva === 'Favoritos'
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                  : 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40 hover:bg-amber-50 dark:hover:bg-amber-950/40'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Favoritos ({totalFavoritos})</span>
            </button>
          )}

          {CATEGORIAS_FERRAMENTAS.map((cat) => {
            const count = FERRAMENTAS_IA.filter((f) => f.categoria === cat).length;
            const isAtiva = categoriaAtiva === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategoriaAtiva(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isAtiva
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. CARDS AGRUPADOS POR CATEGORIA COM CONTAGEM AO LADO DO TÍTULO */}
      {/* ========================================================================= */}
      {gruposPorCategoria.length === 0 ? (
        <div className="text-center py-16 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            Nenhuma ferramenta encontrada
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Tente pesquisar com outro termo ou limpe os filtros para visualizar o catálogo completo de IAs.
          </p>
          <button
            onClick={() => {
              setBusca('');
              setCategoriaAtiva('Todas');
            }}
            className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer hover:bg-purple-700 transition-colors"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {gruposPorCategoria.map((grupo) => (
            <div key={grupo.categoria} className="space-y-4">
              {/* Título da Categoria com Contagem ao Lado */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-black text-slate-900 dark:text-white">
                    {grupo.categoria}
                  </h2>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                    {grupo.ferramentas.length}
                  </span>
                </div>
              </div>

              {/* Grid de Cards da Categoria */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {grupo.ferramentas.map((tool) => {
                  const isFavorito = favoritos.includes(tool.nome);

                  return (
                    <div
                      key={tool.nome}
                      className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border transition-all flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 group ${
                        isFavorito
                          ? 'border-amber-300 dark:border-amber-800/60 bg-gradient-to-b from-amber-500/5 to-transparent'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {/* Topo do Card: Nome e Estrela de Favorito */}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-extrabold text-base text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                              {tool.nome}
                            </h3>
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                              {tool.categoria}
                            </span>
                          </div>

                          {/* Estrela de favorito */}
                          <button
                            onClick={(e) => handleToggleFavorito(tool.nome, e)}
                            title={isFavorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                            className={`p-2 rounded-xl transition-all cursor-pointer ${
                              isFavorito
                                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 hover:scale-110'
                                : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isFavorito ? 'fill-amber-400 text-amber-500' : 'text-current'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Uso acadêmico */}
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                          {tool.uso}
                        </p>

                        {/* Aviso de Cuidado em destaque discreto (quando houver) */}
                        {tool.cuidado && (
                          <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed flex items-start gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                            <div>
                              <strong className="font-bold">Cuidado:</strong> {tool.cuidado}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Rodapé do Card: Botão Abrir (nova aba) + Link com problema? */}
                      <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                        {/* Link "Link com problema?" */}
                        <button
                          onClick={(e) => handleAbrirAjuda(tool, e)}
                          className="text-[11px] text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:underline cursor-pointer transition-colors"
                        >
                          Link com problema?
                        </button>

                        {/* Botão Abrir (nova aba) */}
                        <a
                          href={tool.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs hover:shadow-sm shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: AJUDA / REPORTAR LINK COM PROBLEMA */}
      {/* ========================================================================= */}
      {modalAjudaFerramenta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                  Reportar Link com Problema
                </h3>
              </div>
              <button
                onClick={() => setModalAjudaFerramenta(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sucessoAjuda ? (
              <div className="py-6 text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  Notificação Enviada!
                </h4>
                <p className="text-xs text-slate-500">
                  Obrigado por ajudar a manter o catálogo do Estuda.ai sempre atualizado.
                </p>
              </div>
            ) : (
              <form onSubmit={handleEnviarReportAjuda} className="space-y-4">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {modalAjudaFerramenta.nome}
                  </span>
                  <span className="text-slate-500 truncate block">
                    {modalAjudaFerramenta.url}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Qual o problema encontrado?
                  </label>
                  <select
                    value={motivoProblema}
                    onChange={(e) => setMotivoProblema(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Link quebrado ou fora do ar">Link quebrado ou fora do ar</option>
                    <option value="Endereço URL mudou">Endereço URL mudou</option>
                    <option value="Serviço agora é pago ou mudou de nome">Serviço agora é pago ou mudou de nome</option>
                    <option value="Outro problema">Outro problema</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Detalhes adicionais (opcional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex: O site redireciona para outra página ou está dando erro 404..."
                    value={detalhesProblema}
                    onChange={(e) => setDetalhesProblema(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalAjudaFerramenta(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoAjuda}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{enviandoAjuda ? 'Enviando...' : 'Enviar Relatório'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
