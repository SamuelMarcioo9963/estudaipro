import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Bookmark,
  Award,
  BookOpen,
  Search,
  ExternalLink,
  Star,
  AlertTriangle,
  Layers,
  GraduationCap,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Filter,
  TrendingUp,
  Calendar,
  Zap,
  HelpCircle,
  X,
  FileText,
  Download,
  Eye,
  CheckSquare,
  Square,
  Upload,
  AlertCircle,
  FileCheck,
  Send,
  PauseCircle,
  PlayCircle,
  Check,
  Building,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  EIXOS_CURSOS,
  EixoCurso,
  NivelCurso,
  SiteCursoItem,
  SITES_CURSOS,
} from '../data/sitesCursos';
import { TRILHAS_CARREIRA, TrilhaCarreira } from '../data/trilhas';
import { CursoUsuario, StatusCurso, PrioridadeCurso } from '../types';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  updateDoc,
  addDoc,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { jsPDF } from 'jspdf';

interface CursosViewProps {
  initialTab?: 'explorar' | 'trilhas' | 'meus_cursos' | 'certificados';
  onTabChange?: (tab: 'explorar' | 'trilhas' | 'meus_cursos' | 'certificados') => void;
}

export const CursosView: React.FC<CursosViewProps> = ({
  initialTab = 'explorar',
  onTabChange,
}) => {
  const { user, profile, toggleFavoritoCurso, toggleCompetenciaTrilha } = useAuth();
  const [activeTab, setActiveTab] = useState<'explorar' | 'trilhas' | 'meus_cursos' | 'certificados'>(
    initialTab
  );

  useEffect(() => {
    if (initialTab && initialTab !== activeTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabClick = (tab: 'explorar' | 'trilhas' | 'meus_cursos' | 'certificados') => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  // =========================================================================
  // 1. ABA EXPLORAR - ESTADOS E FILTROS
  // =========================================================================
  const [busca, setBusca] = useState('');
  const [filtroEixo, setFiltroEixo] = useState<string>('todos');
  const [filtroNivel, setFiltroNivel] = useState<string>('todos');

  // Modal Reportar Link com Problema
  const [modalLinkReport, setModalLinkReport] = useState<SiteCursoItem | null>(null);
  const [motivoReport, setMotivoReport] = useState('Link quebrado ou fora do ar');
  const [detalhesReport, setDetalhesReport] = useState('');
  const [enviandoReport, setEnviandoReport] = useState(false);
  const [reportSucesso, setReportSucesso] = useState(false);

  // Modal Adicionar a Meus Cursos a partir de Explorar
  const [modalAdicionarCurso, setModalAdicionarCurso] = useState<Partial<CursoUsuario> | null>(null);

  // =========================================================================
  // 2. MEUS CURSOS - ESTADOS (users/{uid}/cursos)
  // =========================================================================
  const [cursos, setCursos] = useState<CursoUsuario[]>([]);
  const [loadingCursos, setLoadingCursos] = useState(true);
  const [cursoEditando, setCursoEditando] = useState<CursoUsuario | null>(null);
  const [showNovoCursoModal, setShowNovoCursoModal] = useState(false);

  // Modal Conclusão & Upload de Certificado (quando marca Concluído)
  const [cursoParaConcluir, setCursoParaConcluir] = useState<CursoUsuario | null>(null);
  const [dataConclusaoInput, setDataConclusaoInput] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [arquivoCertificado, setArquivoCertificado] = useState<File | null>(null);
  const [uploadingCertificado, setUploadingCertificado] = useState(false);
  const [uploadProgresso, setUploadProgresso] = useState(0);

  // Modal Preview de Certificado
  const [previewCertificadoUrl, setPreviewCertificadoUrl] = useState<string | null>(null);
  const [previewCertificadoTitulo, setPreviewCertificadoTitulo] = useState<string>('');

  // Formulário de Criação/Edição de Curso
  const [formCurso, setFormCurso] = useState<{
    curso: string;
    instituicao: string;
    eixo: string;
    status: StatusCurso;
    prioridade: PrioridadeCurso;
    gratuitoPago: 'Gratuito' | 'Pago';
    cargaHoraria: number;
    progresso: number;
    dataInicio: string;
    previsaoTermino: string;
    dataConclusao: string;
    linkCurso: string;
    motivoPausa: string;
    retomarEm: string;
    notaPessoal: number;
    noCurriculo: boolean;
    noLinkedIn: boolean;
  }>({
    curso: '',
    instituicao: '',
    eixo: EIXOS_CURSOS[0],
    status: 'Planejado',
    prioridade: 'Média',
    gratuitoPago: 'Gratuito',
    cargaHoraria: 20,
    progresso: 0,
    dataInicio: '',
    previsaoTermino: '',
    dataConclusao: '',
    linkCurso: '',
    motivoPausa: '',
    retomarEm: '',
    notaPessoal: 5,
    noCurriculo: false,
    noLinkedIn: false,
  });

  // Carregar Cursos do Usuário
  const carregarCursos = async () => {
    if (!user) return;
    setLoadingCursos(true);
    try {
      const snap = await getDocs(collection(db, 'users', user.uid, 'cursos'));
      const list: CursoUsuario[] = [];
      snap.forEach((d) => {
        list.push({
          id: d.id,
          ...(d.data() as Omit<CursoUsuario, 'id'>),
        });
      });
      setCursos(list);
    } catch (e) {
      console.warn('Erro ao carregar cursos:', e);
    } finally {
      setLoadingCursos(false);
    }
  };

  useEffect(() => {
    carregarCursos();
  }, [user]);

  // =========================================================================
  // MAPEAMENTO DO EIXO DO CURSO DO ALUNO
  // =========================================================================
  const eixoDoCursoAluno = useMemo<EixoCurso | null>(() => {
    const area = (profile?.areaCurso || '').toLowerCase();
    const c = (profile?.curso || '').toLowerCase();

    if (
      area.includes('administração') ||
      area.includes('negócios') ||
      c.includes('administração') ||
      c.includes('gestão') ||
      c.includes('contábeis') ||
      c.includes('marketing')
    ) {
      return 'Administração e Negócios';
    }
    if (
      area.includes('finanças') ||
      c.includes('finanças') ||
      c.includes('economia') ||
      c.includes('atuariais')
    ) {
      return 'Finanças e Mercado Financeiro';
    }
    if (
      area.includes('tecnologia') ||
      area.includes('dados') ||
      area.includes('ia') ||
      area.includes('engenharia') ||
      area.includes('exatas') ||
      c.includes('computação') ||
      c.includes('sistemas') ||
      c.includes('software') ||
      c.includes('dados') ||
      c.includes('ti')
    ) {
      return 'Tecnologia, Dados e IA';
    }
    if (
      area.includes('saúde') ||
      c.includes('medicina') ||
      c.includes('enfermagem') ||
      c.includes('farmácia') ||
      c.includes('psicologia') ||
      c.includes('fisioterapia') ||
      c.includes('odontologia') ||
      c.includes('biomedicina')
    ) {
      return 'Saúde';
    }
    if (
      area.includes('direito') ||
      area.includes('pública') ||
      c.includes('direito') ||
      c.includes('gestão pública') ||
      c.includes('serviço social')
    ) {
      return 'Governo e Serviço Público';
    }
    if (
      area.includes('artes') ||
      area.includes('design') ||
      c.includes('design') ||
      c.includes('arquitetura') ||
      c.includes('artes') ||
      c.includes('publicidade')
    ) {
      return 'Artes e Design';
    }
    if (
      area.includes('educação') ||
      area.includes('licenciatura') ||
      c.includes('pedagogia') ||
      c.includes('letras') ||
      c.includes('licenciatura')
    ) {
      return 'Universidades e Fundações';
    }
    return null;
  }, [profile?.areaCurso, profile?.curso]);

  // Lista de eixos ordenada com o eixo do aluno primeiro
  const eixosOrdenados = useMemo<EixoCurso[]>(() => {
    if (!eixoDoCursoAluno) return [...EIXOS_CURSOS];
    const outros = EIXOS_CURSOS.filter((e) => e !== eixoDoCursoAluno);
    return [eixoDoCursoAluno, ...outros];
  }, [eixoDoCursoAluno]);

  // Favoritos de cursos do aluno
  const favoritosCursos = profile?.favoritosCursos || [];

  // =========================================================================
  // FILTRAGEM DOS SITES (ABA EXPLORAR)
  // =========================================================================
  const sitesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return SITES_CURSOS.filter((site) => {
      const matchNome = !termo || site.nome.toLowerCase().includes(termo) || site.subeixo.toLowerCase().includes(termo);
      const matchEixo = filtroEixo === 'todos' || site.eixo === filtroEixo;
      const matchNivel =
        filtroNivel === 'todos'
          ? true
          : filtroNivel === 'Sem nível'
          ? site.nivel === ''
          : site.nivel === filtroNivel;

      return matchNome && matchEixo && matchNivel;
    });
  }, [busca, filtroEixo, filtroNivel]);

  // Agrupamento por Eixo e, dentro de cada eixo, por Subeixo em ordem alfabética
  const estruturaPorEixo = useMemo(() => {
    const resultado: {
      eixo: EixoCurso;
      isParaSeuCurso: boolean;
      subeixos: { subeixo: string; sites: SiteCursoItem[] }[];
    }[] = [];

    eixosOrdenados.forEach((eixo) => {
      if (filtroEixo !== 'todos' && filtroEixo !== eixo) return;

      const sitesDoEixo = sitesFiltrados.filter((s) => s.eixo === eixo);
      if (sitesDoEixo.length === 0) return;

      // Agrupar por subeixo
      const mapSubeixos = new Map<string, SiteCursoItem[]>();
      sitesDoEixo.forEach((s) => {
        const arr = mapSubeixos.get(s.subeixo) || [];
        arr.push(s);
        mapSubeixos.set(s.subeixo, arr);
      });

      // Ordenar subeixos em ordem alfabética
      const subeixosOrdenados = Array.from(mapSubeixos.keys())
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
        .map((sub) => {
          const sitesDaLista = mapSubeixos.get(sub) || [];
          // Favoritos primeiro dentro de cada subeixo
          const sitesOrdenados = sitesDaLista.slice().sort((a, b) => {
            const aFav = favoritosCursos.includes(a.nome);
            const bFav = favoritosCursos.includes(b.nome);
            if (aFav && !bFav) return -1;
            if (!aFav && bFav) return 1;
            return a.nome.localeCompare(b.nome, 'pt-BR');
          });

          return {
            subeixo: sub,
            sites: sitesOrdenados,
          };
        });

      resultado.push({
        eixo,
        isParaSeuCurso: eixo === eixoDoCursoAluno,
        subeixos: subeixosOrdenados,
      });
    });

    return resultado;
  }, [eixosOrdenados, sitesFiltrados, filtroEixo, eixoDoCursoAluno, favoritosCursos]);

  // =========================================================================
  // HANDLERS DE AÇÃO DE EXPLORAR
  // =========================================================================
  const handleToggleFavSite = (nome: string, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoritoCurso(nome);
  };

  const handleAbrirAdicionarDoSite = (site: SiteCursoItem) => {
    setFormCurso({
      curso: `Curso em ${site.nome}`,
      instituicao: site.nome,
      eixo: site.eixo,
      status: 'Planejado',
      prioridade: 'Média',
      gratuitoPago: 'Gratuito',
      cargaHoraria: 20,
      progresso: 0,
      dataInicio: new Date().toISOString().split('T')[0],
      previsaoTermino: '',
      dataConclusao: '',
      linkCurso: site.url,
      motivoPausa: '',
      retomarEm: '',
      notaPessoal: 5,
      noCurriculo: false,
      noLinkedIn: false,
    });
    setCursoEditando(null);
    setShowNovoCursoModal(true);
  };

  const handleEnviarReportLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalLinkReport) return;

    setEnviandoReport(true);
    try {
      if (user) {
        await addDoc(collection(db, 'users', user.uid, 'ajuda'), {
          tipo: 'Link com problema - Curso',
          siteNome: modalLinkReport.nome,
          siteUrl: modalLinkReport.url,
          siteEixo: modalLinkReport.eixo,
          motivo: motivoReport,
          detalhes: detalhesReport.trim(),
          criadoEm: new Date().toISOString(),
        });
      }
      setReportSucesso(true);
      setTimeout(() => {
        setModalLinkReport(null);
        setReportSucesso(false);
      }, 1800);
    } catch (err) {
      console.warn('Erro ao enviar relatório de link:', err);
      setReportSucesso(true);
      setTimeout(() => {
        setModalLinkReport(null);
        setReportSucesso(false);
      }, 1800);
    } finally {
      setEnviandoReport(false);
    }
  };

  // =========================================================================
  // 3. MEUS CURSOS - KANBAN & HORAS COMPLEMENTARES
  // =========================================================================
  const totalHorasIniciais = profile?.horasIniciais || 0;
  const cursosConcluidos = useMemo(
    () => cursos.filter((c) => c.status === 'Concluído'),
    [cursos]
  );

  const horasConcluidasCursos = useMemo(() => {
    return cursosConcluidos.reduce((acc, c) => acc + (Number(c.cargaHoraria) || 0), 0);
  }, [cursosConcluidos]);

  const totalHorasAcumuladas = totalHorasIniciais + horasConcluidasCursos;
  const metaHorasTotal = profile?.metaHorasComplementares || 100;
  const porcentagemMeta = Math.min(100, Math.round((totalHorasAcumuladas / metaHorasTotal) * 100));

  // Horas concluídas por eixo
  const horasPorEixo = useMemo(() => {
    const mapa = new Map<string, number>();
    cursosConcluidos.forEach((c) => {
      const e = c.eixo || 'Outros';
      const h = Number(c.cargaHoraria) || 0;
      mapa.set(e, (mapa.get(e) || 0) + h);
    });
    return Array.from(mapa.entries()).map(([eixo, horas]) => ({ eixo, horas }));
  }, [cursosConcluidos]);

  // Colunas do Kanban
  const colunasStatus: StatusCurso[] = [
    'Planejado',
    'Em andamento',
    'Concluído',
    'Pausado',
    'Descartado',
  ];

  const handleSalvarCurso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formCurso.curso.trim() || !formCurso.instituicao.trim()) return;

    try {
      const uid = user.uid;
      const payload: Omit<CursoUsuario, 'id'> = {
        curso: formCurso.curso.trim(),
        instituicao: formCurso.instituicao.trim(),
        eixo: formCurso.eixo,
        status: formCurso.status,
        prioridade: formCurso.prioridade,
        gratuitoPago: formCurso.gratuitoPago,
        cargaHoraria: Number(formCurso.cargaHoraria) || 0,
        progresso: Number(formCurso.progresso) || 0,
        dataInicio: formCurso.dataInicio,
        previsaoTermino: formCurso.previsaoTermino,
        dataConclusao: formCurso.dataConclusao,
        linkCurso: formCurso.linkCurso.trim(),
        motivoPausa: formCurso.motivoPausa.trim(),
        retomarEm: formCurso.retomarEm,
        notaPessoal: formCurso.notaPessoal,
        noCurriculo: formCurso.noCurriculo,
        noLinkedIn: formCurso.noLinkedIn,
        updatedAt: new Date().toISOString(),
      };

      if (cursoEditando) {
        await updateDoc(doc(db, 'users', uid, 'cursos', cursoEditando.id), payload);
        setCursos((prev) =>
          prev.map((c) => (c.id === cursoEditando.id ? { id: c.id, ...payload } : c))
        );
      } else {
        const docRef = await addDoc(collection(db, 'users', uid, 'cursos'), {
          ...payload,
          criadoEm: new Date().toISOString(),
        });
        const novo: CursoUsuario = {
          id: docRef.id,
          ...payload,
          criadoEm: new Date().toISOString(),
        };
        setCursos((prev) => [...prev, novo]);
      }

      setShowNovoCursoModal(false);
      setCursoEditando(null);
    } catch (err) {
      console.error('Erro ao salvar curso:', err);
    }
  };

  const handleMudarStatusCurso = async (cursoItem: CursoUsuario, novoStatus: StatusCurso) => {
    if (!user) return;

    if (novoStatus === 'Concluído') {
      // Abre modal de conclusão para data e upload do certificado
      setCursoParaConcluir(cursoItem);
      setDataConclusaoInput(cursoItem.dataConclusao || new Date().toISOString().split('T')[0]);
      setArquivoCertificado(null);
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid, 'cursos', cursoItem.id), {
        status: novoStatus,
        updatedAt: new Date().toISOString(),
      });
      setCursos((prev) =>
        prev.map((c) => (c.id === cursoItem.id ? { ...c, status: novoStatus } : c))
      );
    } catch (err) {
      console.error('Erro ao atualizar status do curso:', err);
    }
  };

  const handleConfirmarConclusaoCurso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !cursoParaConcluir) return;

    try {
      setUploadingCertificado(true);
      let certificadoUrl = cursoParaConcluir.certificadoUrl || '';
      let certificadoNome = cursoParaConcluir.certificadoNome || '';

      if (arquivoCertificado) {
        // Validação de até 10 MB
        if (arquivoCertificado.size > 10 * 1024 * 1024) {
          alert('O arquivo deve ter no máximo 10 MB.');
          setUploadingCertificado(false);
          return;
        }

        const safeNome = arquivoCertificado.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const storageRef = ref(storage, `users/${user.uid}/certificados/${Date.now()}_${safeNome}`);
        const uploadTask = uploadBytesResumable(storageRef, arquivoCertificado);

        await new Promise<void>((resolve, reject) => {
          uploadTask.on(
            'state_changed',
            (snap) => {
              const p = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
              setUploadProgresso(p);
            },
            (error) => reject(error),
            async () => {
              certificadoUrl = await getDownloadURL(uploadTask.snapshot.ref);
              certificadoNome = arquivoCertificado.name;
              resolve();
            }
          );
        });
      }

      // Atualiza o curso com status Concluído
      await updateDoc(doc(db, 'users', user.uid, 'cursos', cursoParaConcluir.id), {
        status: 'Concluído',
        progresso: 100,
        dataConclusao: dataConclusaoInput,
        certificadoUrl,
        certificadoNome,
        updatedAt: new Date().toISOString(),
      });

      // Sincroniza em users/{uid}/certificados para horas e visualização
      await setDoc(doc(db, 'users', user.uid, 'certificados', cursoParaConcluir.id), {
        tituloCurso: cursoParaConcluir.curso,
        instituicao: cursoParaConcluir.instituicao,
        horasComplementares: Number(cursoParaConcluir.cargaHoraria) || 0,
        horas: Number(cursoParaConcluir.cargaHoraria) || 0,
        eixo: cursoParaConcluir.eixo,
        dataEmissao: dataConclusaoInput,
        dataConclusao: dataConclusaoInput,
        urlCertificado: certificadoUrl,
        nomeArquivo: certificadoNome,
        createdAt: new Date().toISOString(),
      });

      setCursos((prev) =>
        prev.map((c) =>
          c.id === cursoParaConcluir.id
            ? {
                ...c,
                status: 'Concluído',
                progresso: 100,
                dataConclusao: dataConclusaoInput,
                certificadoUrl,
                certificadoNome,
              }
            : c
        )
      );

      setCursoParaConcluir(null);
      setArquivoCertificado(null);
    } catch (err) {
      console.error('Erro ao concluir curso:', err);
      alert('Não foi possível fazer o upload do certificado. Tente novamente.');
    } finally {
      setUploadingCertificado(false);
      setUploadProgresso(0);
    }
  };

  const handleExcluirCurso = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !confirm('Tem certeza que deseja excluir este curso?')) return;

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'cursos', id));
      await deleteDoc(doc(db, 'users', user.uid, 'certificados', id)).catch(() => {});
      setCursos((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      console.error('Erro ao excluir curso:', err);
    }
  };

  const handleEditarCurso = (cursoItem: CursoUsuario, e: React.MouseEvent) => {
    e.stopPropagation();
    setCursoEditando(cursoItem);
    setFormCurso({
      curso: cursoItem.curso,
      instituicao: cursoItem.instituicao,
      eixo: cursoItem.eixo,
      status: cursoItem.status,
      prioridade: cursoItem.prioridade,
      gratuitoPago: cursoItem.gratuitoPago,
      cargaHoraria: cursoItem.cargaHoraria,
      progresso: cursoItem.progresso,
      dataInicio: cursoItem.dataInicio || '',
      previsaoTermino: cursoItem.previsaoTermino || '',
      dataConclusao: cursoItem.dataConclusao || '',
      linkCurso: cursoItem.linkCurso || '',
      motivoPausa: cursoItem.motivoPausa || '',
      retomarEm: cursoItem.retomarEm || '',
      notaPessoal: cursoItem.notaPessoal || 5,
      noCurriculo: !!cursoItem.noCurriculo,
      noLinkedIn: !!cursoItem.noLinkedIn,
    });
    setShowNovoCursoModal(true);
  };

  // =========================================================================
  // 4. CERTIFICADOS & RELATÓRIO PDF (ABA CERTIFICADOS)
  // =========================================================================
  const certificadosPorEixo = useMemo(() => {
    const mapa = new Map<string, CursoUsuario[]>();
    cursosConcluidos.forEach((c) => {
      const e = c.eixo || 'Universidades e Fundações';
      const arr = mapa.get(e) || [];
      arr.push(c);
      mapa.set(e, arr);
    });
    return Array.from(mapa.entries());
  }, [cursosConcluidos]);

  const handleGerarRelatorioPDF = () => {
    const docPdf = new jsPDF();
    const nomeAluno = profile?.nome || user?.displayName || 'Estudante Universitário';
    const cursoAluno = profile?.curso || 'Graduação';
    const instituicaoAluno = profile?.instituicao || 'Instituição de Ensino Superior';
    const hojeFormatado = new Date().toLocaleDateString('pt-BR');

    // Cabeçalho institucional
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(18);
    docPdf.text('RELATÓRIO DE HORAS COMPLEMENTARES', 105, 20, { align: 'center' });

    docPdf.setFontSize(10);
    docPdf.setFont('helvetica', 'normal');
    docPdf.text('Estuda.ai • Sistema Universitário de Gestão Acadêmica', 105, 27, { align: 'center' });

    // Linha separadora
    docPdf.setDrawColor(180, 180, 180);
    docPdf.line(20, 32, 190, 32);

    // Dados do Aluno
    docPdf.setFontSize(11);
    docPdf.setFont('helvetica', 'bold');
    docPdf.text('DADOS DO ESTUDANTE:', 20, 42);

    docPdf.setFont('helvetica', 'normal');
    docPdf.setFontSize(10);
    docPdf.text(`Nome Completo: ${nomeAluno}`, 20, 49);
    docPdf.text(`Curso de Graduação: ${cursoAluno}`, 20, 56);
    docPdf.text(`Instituição de Ensino: ${instituicaoAluno}`, 20, 63);
    docPdf.text(`Data de Emissão: ${hojeFormatado}`, 20, 70);

    // Resumo de Horas
    docPdf.setFont('helvetica', 'bold');
    docPdf.text('RESUMO DE CARGA HORÁRIA:', 20, 82);

    docPdf.setFont('helvetica', 'normal');
    docPdf.text(`Horas Iniciais Averigadas: ${totalHorasIniciais} horas`, 20, 89);
    docPdf.text(`Horas Concluídas em Cursos Livres: ${horasConcluidasCursos} horas`, 20, 96);
    docPdf.setFont('helvetica', 'bold');
    docPdf.text(`TOTAL GERAL CONCLUÍDO: ${totalHorasAcumuladas} horas (Meta: ${metaHorasTotal} horas)`, 20, 103);

    // Linha separadora
    docPdf.line(20, 108, 190, 108);

    // Lista de Cursos Concluídos
    docPdf.setFont('helvetica', 'bold');
    docPdf.setFontSize(11);
    docPdf.text('CURSOS LIVRES E ATIVIDADES COMPLEMENTARES CONCLUÍDAS:', 20, 118);

    let yPosition = 127;
    docPdf.setFontSize(9);

    if (cursosConcluidos.length === 0) {
      docPdf.setFont('helvetica', 'italic');
      docPdf.text('Nenhum curso marcado como concluído até o momento.', 20, yPosition);
    } else {
      cursosConcluidos.forEach((c, idx) => {
        if (yPosition > 260) {
          docPdf.addPage();
          yPosition = 25;
        }

        docPdf.setFont('helvetica', 'bold');
        docPdf.text(`${idx + 1}. ${c.curso}`, 20, yPosition);

        docPdf.setFont('helvetica', 'normal');
        docPdf.text(
          `Instituição: ${c.instituicao} | Eixo: ${c.eixo} | Carga: ${c.cargaHoraria}h | Conclusão: ${c.dataConclusao || 'Atestada'}`,
          24,
          yPosition + 5
        );

        yPosition += 12;
      });
    }

    // Rodapé de autenticação
    const totalPaginas = docPdf.getNumberOfPages();
    for (let i = 1; i <= totalPaginas; i++) {
      docPdf.setPage(i);
      docPdf.setFontSize(8);
      docPdf.setFont('helvetica', 'italic');
      docPdf.text(
        'Documento gerado automaticamente pela plataforma Estuda.ai. Verifique a aceitação dos certificados junto à sua coordenação de curso.',
        105,
        285,
        { align: 'center' }
      );
    }

    docPdf.save(`relatorio-horas-complementares-${nomeAluno.toLowerCase().replace(/\s+/g, '_')}.pdf`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in duration-200">
      {/* ========================================================================= */}
      {/* 1. CABEÇALHO COM ABAS */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-xs font-semibold mb-2">
              <Compass className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Desenvolvimento Acadêmico & Horas Complementares</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Cursos & Horas Complementares
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Explore 104 plataformas de cursos recomendadas, trilhas de competências, kanban de estudos e emissão de relatório formal.
            </p>
          </div>

          {activeTab === 'meus_cursos' && (
            <button
              onClick={() => {
                setCursoEditando(null);
                setFormCurso({
                  curso: '',
                  instituicao: '',
                  eixo: EIXOS_CURSOS[0],
                  status: 'Planejado',
                  prioridade: 'Média',
                  gratuitoPago: 'Gratuito',
                  cargaHoraria: 20,
                  progresso: 0,
                  dataInicio: new Date().toISOString().split('T')[0],
                  previsaoTermino: '',
                  dataConclusao: '',
                  linkCurso: '',
                  motivoPausa: '',
                  retomarEm: '',
                  notaPessoal: 5,
                  noCurriculo: false,
                  noLinkedIn: false,
                });
                setShowNovoCursoModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Curso</span>
            </button>
          )}

          {activeTab === 'certificados' && (
            <button
              onClick={handleGerarRelatorioPDF}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Relatório de Horas (PDF)</span>
            </button>
          )}
        </div>

        {/* As 4 Abas Solicitadas: Explorar, Trilhas, Meus cursos, Certificados */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px overflow-x-auto scrollbar-none">
          <button
            onClick={() => handleTabClick('explorar')}
            className={`pb-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'explorar'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Explorar ({SITES_CURSOS.length} sites)</span>
          </button>

          <button
            onClick={() => handleTabClick('trilhas')}
            className={`pb-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'trilhas'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Trilhas ({TRILHAS_CARREIRA.length})</span>
          </button>

          <button
            onClick={() => handleTabClick('meus_cursos')}
            className={`pb-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'meus_cursos'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Meus cursos ({cursos.length})</span>
          </button>

          <button
            onClick={() => handleTabClick('certificados')}
            className={`pb-3.5 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'certificados'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Certificados ({cursosConcluidos.length})</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: EXPLORAR */}
      {/* ========================================================================= */}
      {activeTab === 'explorar' && (
        <div className="space-y-8 animate-in fade-in duration-150">
          {/* Aviso Obrigatório no Topo */}
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-900 dark:text-amber-200 flex items-start sm:items-center gap-3.5 shadow-2xs">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-xs sm:text-sm font-semibold leading-relaxed">
              <strong className="font-extrabold text-amber-950 dark:text-amber-100">Atenção acadêmica:</strong>{' '}
              Antes de fazer um curso para horas complementares, confira se a sua coordenação aceita esse certificado.
            </div>
          </div>

          {/* Barra de Busca e Filtros */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar site ou plataforma por nome ou subeixo..."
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

            {/* Filtros por Eixo e por Nível */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Filtro por Nível */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <span className="text-xs font-bold text-slate-400 shrink-0">Nível:</span>
                {[
                  { id: 'todos', label: 'Todos os níveis' },
                  { id: 'A', label: 'Nível A (Prioridade máxima)' },
                  { id: 'B', label: 'Nível B (Muito boa)' },
                  { id: 'C', label: 'Nível C (Complementar)' },
                  { id: 'Sem nível', label: 'Sem nível' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setFiltroNivel(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      filtroNivel === item.id
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Seletor rápido de Eixo */}
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={filtroEixo}
                  onChange={(e) => setFiltroEixo(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                >
                  <option value="todos">Todos os 12 eixos</option>
                  {eixosOrdenados.map((e) => (
                    <option key={e} value={e}>
                      {e} {e === eixoDoCursoAluno ? '★ (Para seu curso)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Cards agrupados por eixo e por subeixo em ordem alfabética */}
          {estruturaPorEixo.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Nenhum site encontrado com os filtros atuais
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Tente alterar os termos de busca ou selecionar "Todos os níveis" e "Todos os eixos".
              </p>
              <button
                onClick={() => {
                  setBusca('');
                  setFiltroEixo('todos');
                  setFiltroNivel('todos');
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer hover:bg-purple-700 transition-colors"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {estruturaPorEixo.map((grupoEixo) => (
                <div key={grupoEixo.eixo} className="space-y-6">
                  {/* Cabeçalho do Eixo com badge "Para o seu curso" */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-slate-200 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                        {grupoEixo.eixo}
                      </h2>
                      {grupoEixo.isParaSeuCurso && (
                        <span className="px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-xs font-extrabold border border-purple-300 dark:border-purple-800 flex items-center gap-1.5 shadow-2xs animate-pulse">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>Para o seu curso</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subeixos em ordem alfabética */}
                  <div className="space-y-6">
                    {grupoEixo.subeixos.map((grupoSub) => (
                      <div key={grupoSub.subeixo} className="space-y-3.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 pl-1 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-purple-500" />
                          <span>{grupoSub.subeixo}</span>
                          <span className="text-[10px] font-normal text-slate-400">
                            ({grupoSub.sites.length})
                          </span>
                        </h3>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {grupoSub.sites.map((site) => {
                            const isFav = favoritosCursos.includes(site.nome);

                            return (
                              <div
                                key={site.nome}
                                className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border transition-all flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 group ${
                                  isFav
                                    ? 'border-amber-300 dark:border-amber-800/60 bg-gradient-to-b from-amber-500/5 to-transparent'
                                    : 'border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                <div className="space-y-3">
                                  {/* Topo do card: Nome + Nível + Estrela */}
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <h4 className="font-extrabold text-base text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                                        {site.nome}
                                      </h4>
                                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">
                                        {site.subeixo}
                                      </span>
                                    </div>

                                    <button
                                      onClick={(e) => handleToggleFavSite(site.nome, e)}
                                      title={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                                      className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                                        isFav
                                          ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60 hover:scale-110'
                                          : 'text-slate-300 dark:text-slate-600 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                                      }`}
                                    >
                                      <Star
                                        className={`w-4 h-4 ${
                                          isFav ? 'fill-amber-400 text-amber-500' : 'text-current'
                                        }`}
                                      />
                                    </button>
                                  </div>

                                  {/* Selo do Nível (A, B, C ou sem selo quando vazio) */}
                                  <div>
                                    {site.nivel === 'A' && (
                                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                        Nível A • Prioridade máxima
                                      </span>
                                    )}
                                    {site.nivel === 'B' && (
                                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                                        Nível B • Muito boa
                                      </span>
                                    )}
                                    {site.nivel === 'C' && (
                                      <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                                        Nível C • Complementar
                                      </span>
                                    )}
                                  </div>

                                  {/* Observação quando houver */}
                                  {site.observacao && (
                                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed flex items-start gap-1.5">
                                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                      <div>
                                        <strong>Nota:</strong> {site.observacao}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Rodapé do Card: Acessar, Adicionar e Link com problema? */}
                                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      onClick={() => handleAbrirAdicionarDoSite(site)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                                      title="Adicionar aos Meus Cursos"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Adicionar</span>
                                    </button>

                                    <a
                                      href={site.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs hover:shadow-sm shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                                    >
                                      <span>Acessar</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  </div>

                                  <div className="text-right">
                                    <button
                                      onClick={(e) => {
                                        e.preventDefault();
                                        setModalLinkReport(site);
                                        setMotivoReport('Link quebrado ou fora do ar');
                                        setDetalhesReport('');
                                        setReportSucesso(false);
                                      }}
                                      className="text-[11px] text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:underline cursor-pointer transition-colors"
                                    >
                                      Link com problema?
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: TRILHAS DE CARREIRA */}
      {/* ========================================================================= */}
      {activeTab === 'trilhas' && (
        <div className="space-y-8 animate-in fade-in duration-150">
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-slate-900 border border-purple-800/40 text-white space-y-2">
            <h2 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              <span>Trilhas Estratégicas de Competências Acadêmicas</span>
            </h2>
            <p className="text-xs sm:text-sm text-purple-200/90 leading-relaxed max-w-3xl">
              Desenvolva as habilidades mais valorizadas pelo mercado nas principais áreas de atuação. Marque as competências que você já domina para acompanhar seu progresso percentual e acesse as plataformas sugeridas diretamente pelos links.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {TRILHAS_CARREIRA.map((trilha) => {
              const compsDesenvolvidas = profile?.trilhas?.[trilha.id] || [];
              const totalComps = trilha.competencias.length;
              const concluidas = trilha.competencias.filter((c) =>
                compsDesenvolvidas.includes(c)
              ).length;
              const pct = totalComps > 0 ? Math.round((concluidas / totalComps) * 100) : 0;

              return (
                <div
                  key={trilha.id}
                  className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-5 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Topo da Trilha: Nome e Porcentagem */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-white">
                          {trilha.nome}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {concluidas} de {totalComps} competências adquiridas
                        </p>
                      </div>

                      <span className="text-sm font-black text-purple-600 dark:text-purple-400 px-3 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/80 border border-purple-200 dark:border-purple-800">
                        {pct}%
                      </span>
                    </div>

                    {/* Barra de Progresso da Trilha */}
                    <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 via-indigo-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    {/* Plataformas Recomendadas com Links para sitesCursos */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                        Plataformas Recomendadas:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {trilha.plataformas.map((plat) => {
                          const siteItem = SITES_CURSOS.find(
                            (s) => s.nome.toLowerCase() === plat.toLowerCase()
                          );

                          if (siteItem) {
                            return (
                              <a
                                key={plat}
                                href={siteItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800 transition-colors cursor-pointer"
                              >
                                <span>{plat}</span>
                                <ExternalLink className="w-3 h-3 text-purple-500" />
                              </a>
                            );
                          }

                          return (
                            <span
                              key={plat}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700"
                            >
                              {plat}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Competências: Checklist Interativo */}
                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                        Competências para Desenvolver:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {trilha.competencias.map((comp) => {
                          const dominada = compsDesenvolvidas.includes(comp);

                          return (
                            <div
                              key={comp}
                              onClick={() => toggleCompetenciaTrilha(trilha.id, comp)}
                              className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition-all ${
                                dominada
                                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-bold'
                                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-purple-300'
                              }`}
                            >
                              <span className="capitalize">{comp}</span>
                              <div className="shrink-0">
                                {dominada ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: MEUS CURSOS (KANBAN & HORAS COMPLEMENTARES) */}
      {/* ========================================================================= */}
      {activeTab === 'meus_cursos' && (
        <div className="space-y-8 animate-in fade-in duration-150">
          {/* Painel de Horas Complementares no Topo */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block">
                  Carga Horária Averiguada
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                    {totalHorasAcumuladas} h
                  </span>
                  <span className="text-sm font-semibold text-slate-400">
                    de {metaHorasTotal} h requeridas ({porcentagemMeta}%)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {totalHorasIniciais > 0
                    ? `Inclui ${totalHorasIniciais}h de horas iniciais cadastradas no seu perfil + ${horasConcluidasCursos}h em cursos concluídos.`
                    : `${horasConcluidasCursos}h acumuladas em cursos concluídos no Estuda.ai.`}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowNovoCursoModal(true)}
                  className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Cadastrar Curso</span>
                </button>
              </div>
            </div>

            {/* Barra de Progresso até a Meta */}
            <div className="space-y-1.5">
              <div className="w-full h-3.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-emerald-500 transition-all duration-500 shadow-xs"
                  style={{ width: `${porcentagemMeta}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                <span>0 horas</span>
                <span>Faltam {Math.max(0, metaHorasTotal - totalHorasAcumuladas)} horas para atingir a meta</span>
                <span>{metaHorasTotal} horas</span>
              </div>
            </div>

            {/* Horas concluídas por eixo */}
            {horasPorEixo.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Distribuição de Horas por Eixo Temático:
                </span>
                <div className="flex flex-wrap gap-2">
                  {horasPorEixo.map((item) => (
                    <div
                      key={item.eixo}
                      className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800/80 text-xs font-semibold text-purple-800 dark:text-purple-300 flex items-center gap-2"
                    >
                      <span>{item.eixo}</span>
                      <span className="font-extrabold bg-purple-200 dark:bg-purple-900 px-1.5 py-0.5 rounded-md text-[10px]">
                        {item.horas} h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quadro Kanban por Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
            {colunasStatus.map((statusColuna) => {
              const cursosDaColuna = cursos.filter((c) => c.status === statusColuna);

              return (
                <div
                  key={statusColuna}
                  className="p-4 rounded-3xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 space-y-3 min-h-[420px] flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Cabeçalho da Coluna Kanban */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                      <span className="font-black text-xs uppercase tracking-wide text-slate-700 dark:text-slate-300">
                        {statusColuna}
                      </span>
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {cursosDaColuna.length}
                      </span>
                    </div>

                    {/* Lista de Cards da Coluna */}
                    <div className="space-y-3">
                      {cursosDaColuna.map((cursoItem) => (
                        <div
                          key={cursoItem.id}
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-purple-400 dark:hover:border-purple-600 transition-all space-y-3 group"
                        >
                          {/* Topo do card do curso */}
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                                {cursoItem.curso}
                              </h4>
                              {/* Prioridade */}
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                  cursoItem.prioridade === 'Alta'
                                    ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                    : cursoItem.prioridade === 'Média'
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                {cursoItem.prioridade}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 font-semibold truncate">
                              {cursoItem.instituicao}
                            </p>
                            <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium truncate block">
                              {cursoItem.eixo}
                            </span>
                          </div>

                          {/* Carga Horária e Gratuito/Pago */}
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="font-bold flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{cursoItem.cargaHoraria} horas</span>
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {cursoItem.gratuitoPago}
                            </span>
                          </div>

                          {/* Barra de Progresso do Curso */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                              <span>Progresso</span>
                              <span>{cursoItem.progresso}%</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-purple-600"
                                style={{ width: `${cursoItem.progresso}%` }}
                              />
                            </div>
                          </div>

                          {/* Se for Pausado: Motivo e Retomada */}
                          {cursoItem.status === 'Pausado' && cursoItem.motivoPausa && (
                            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 text-[10px] text-amber-800 dark:text-amber-300">
                              <span>Pausado: {cursoItem.motivoPausa}</span>
                              {cursoItem.retomarEm && (
                                <span className="block mt-0.5">Retomar em: {cursoItem.retomarEm}</span>
                              )}
                            </div>
                          )}

                          {/* Ações do Card */}
                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                            {/* Mover Status Rápido */}
                            <select
                              value={cursoItem.status}
                              onChange={(e) =>
                                handleMudarStatusCurso(cursoItem, e.target.value as StatusCurso)
                              }
                              className="text-[10px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border-none focus:outline-none cursor-pointer"
                            >
                              {colunasStatus.map((st) => (
                                <option key={st} value={st}>
                                  Mover: {st}
                                </option>
                              ))}
                            </select>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => handleEditarCurso(cursoItem, e)}
                                className="p-1 rounded text-slate-400 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                title="Editar curso"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => handleExcluirCurso(cursoItem.id, e)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                                title="Excluir curso"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {cursosDaColuna.length === 0 && (
                        <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-600 italic border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                          Nenhum curso
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: CERTIFICADOS */}
      {/* ========================================================================= */}
      {activeTab === 'certificados' && (
        <div className="space-y-8 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-purple-600" />
                <span>Repositório de Certificados Acadêmicos</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Certificados dos cursos concluídos agrupados por eixo, disponíveis para inspeção e inclusão no relatório de horas.
              </p>
            </div>

            <button
              onClick={handleGerarRelatorioPDF}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Baixar Relatório de Horas (PDF)</span>
            </button>
          </div>

          {certificadosPorEixo.length === 0 ? (
            <div className="text-center py-16 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Nenhum certificado cadastrado
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Ao marcar um curso como "Concluído" na aba Meus Cursos, anexe o comprovante ou certificado emitido pela instituição para gerenciar aqui.
              </p>
              <button
                onClick={() => handleTabClick('meus_cursos')}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer hover:bg-purple-700 transition-colors"
              >
                Ir para Meus Cursos
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {certificadosPorEixo.map(([eixoNome, cursosDoEixo]) => (
                <div key={eixoNome} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <span>{eixoNome}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                        {cursosDoEixo.length} certificados
                      </span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {cursosDoEixo.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs hover:shadow-md transition-all space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                              {cert.curso}
                            </h4>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 shrink-0">
                              {cert.cargaHoraria} horas
                            </span>
                          </div>

                          <p className="text-xs font-semibold text-slate-500">
                            {cert.instituicao}
                          </p>

                          <div className="text-[11px] text-slate-400 space-y-0.5">
                            <div>Data de conclusão: {cert.dataConclusao || 'Atestada'}</div>
                            {cert.certificadoNome && (
                              <div className="truncate text-purple-600 dark:text-purple-400 font-medium">
                                Arquivo: {cert.certificadoNome}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Botões Visualizar e Baixar */}
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                          {cert.certificadoUrl ? (
                            <>
                              <button
                                onClick={() => {
                                  setPreviewCertificadoUrl(cert.certificadoUrl || null);
                                  setPreviewCertificadoTitulo(cert.curso);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Visualizar</span>
                              </button>

                              <a
                                href={cert.certificadoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                download={cert.certificadoNome || 'certificado'}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Baixar</span>
                              </a>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              Sem arquivo de certificado anexado
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NOVO / EDITAR CURSO (MEUS CURSOS) */}
      {/* ========================================================================= */}
      {showNovoCursoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {cursoEditando ? 'Editar Curso' : 'Adicionar Novo Curso'}
              </h3>
              <button
                onClick={() => {
                  setShowNovoCursoModal(false);
                  setCursoEditando(null);
                }}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarCurso} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nome do Curso *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Formação em Análise de Dados com Power BI"
                    value={formCurso.curso}
                    onChange={(e) => setFormCurso({ ...formCurso, curso: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Instituição / Plataforma *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Microsoft Learn, FGV, Coursera"
                    value={formCurso.instituicao}
                    onChange={(e) => setFormCurso({ ...formCurso, instituicao: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Eixo Temático *
                  </label>
                  <select
                    value={formCurso.eixo}
                    onChange={(e) => setFormCurso({ ...formCurso, eixo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    {EIXOS_CURSOS.map((eixo) => (
                      <option key={eixo} value={eixo}>
                        {eixo}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formCurso.status}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, status: e.target.value as StatusCurso })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    {colunasStatus.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Prioridade
                  </label>
                  <select
                    value={formCurso.prioridade}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, prioridade: e.target.value as PrioridadeCurso })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Média">Média</option>
                    <option value="Baixa">Baixa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Gratuito ou Pago
                  </label>
                  <select
                    value={formCurso.gratuitoPago}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, gratuitoPago: e.target.value as 'Gratuito' | 'Pago' })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="Gratuito">Gratuito</option>
                    <option value="Pago">Pago</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Carga Horária (horas)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formCurso.cargaHoraria}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, cargaHoraria: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Progresso Atual (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={formCurso.progresso}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, progresso: Number(e.target.value) || 0 })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link do Curso (opcional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formCurso.linkCurso}
                    onChange={(e) => setFormCurso({ ...formCurso, linkCurso: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Data de Início
                  </label>
                  <input
                    type="date"
                    value={formCurso.dataInicio}
                    onChange={(e) => setFormCurso({ ...formCurso, dataInicio: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Previsão de Término
                  </label>
                  <input
                    type="date"
                    value={formCurso.previsaoTermino}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, previsaoTermino: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {formCurso.status === 'Pausado' && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Motivo da Pausa
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Foco nas semanas de provas da faculdade"
                        value={formCurso.motivoPausa}
                        onChange={(e) => setFormCurso({ ...formCurso, motivoPausa: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Retomar Em
                      </label>
                      <input
                        type="date"
                        value={formCurso.retomarEm}
                        onChange={(e) => setFormCurso({ ...formCurso, retomarEm: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Checkboxes de Currículo e LinkedIn */}
              <div className="pt-2 flex items-center gap-6 text-xs text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formCurso.noCurriculo}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, noCurriculo: e.target.checked })
                    }
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Adicionado ao Currículo</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formCurso.noLinkedIn}
                    onChange={(e) =>
                      setFormCurso({ ...formCurso, noLinkedIn: e.target.checked })
                    }
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                  <span>Adicionado ao LinkedIn</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowNovoCursoModal(false);
                    setCursoEditando(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer"
                >
                  {cursoEditando ? 'Salvar Alterações' : 'Cadastrar Curso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONCLUSÃO & UPLOAD DE CERTIFICADO (PDF / IMAGEM ATÉ 10MB) */}
      {/* ========================================================================= */}
      {cursoParaConcluir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Concluir Curso & Certificado
                </h3>
              </div>
              <button
                onClick={() => setCursoParaConcluir(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmarConclusaoCurso} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/60 text-xs space-y-1">
                <span className="font-bold text-purple-950 dark:text-purple-200 block">
                  {cursoParaConcluir.curso}
                </span>
                <span className="text-purple-800 dark:text-purple-300 block">
                  {cursoParaConcluir.instituicao} • {cursoParaConcluir.cargaHoraria} horas
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Data de Conclusão *
                </label>
                <input
                  type="date"
                  required
                  value={dataConclusaoInput}
                  onChange={(e) => setDataConclusaoInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Upload do Certificado (PDF ou imagem, até 10 MB)
                </label>
                <div className="p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-center space-y-2 hover:border-purple-400 transition-colors">
                  <Upload className="w-6 h-6 text-purple-600 dark:text-purple-400 mx-auto" />
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <label className="font-bold text-purple-600 hover:underline cursor-pointer">
                      <span>Clique para selecionar o arquivo</span>
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setArquivoCertificado(e.target.files[0]);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Formatos aceitos: PDF, PNG, JPG até 10 MB. Salvo em armazenamento privado.
                  </p>
                  {arquivoCertificado && (
                    <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                      <span className="truncate">{arquivoCertificado.name}</span>
                      <button
                        type="button"
                        onClick={() => setArquivoCertificado(null)}
                        className="text-slate-400 hover:text-rose-600 p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {uploadingCertificado && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-purple-600">
                    <span>Enviando certificado...</span>
                    <span>{uploadProgresso}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-purple-600 transition-all duration-300"
                      style={{ width: `${uploadProgresso}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCursoParaConcluir(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={uploadingCertificado}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  {uploadingCertificado ? 'Concluindo...' : 'Salvar como Concluído'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PREVIEW DE CERTIFICADO */}
      {/* ========================================================================= */}
      {previewCertificadoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                Certificado: {previewCertificadoTitulo}
              </h3>
              <button
                onClick={() => setPreviewCertificadoUrl(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 min-h-[480px] bg-slate-100 dark:bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-800">
              <iframe
                src={previewCertificadoUrl}
                title="Visualização do Certificado"
                className="w-full h-full min-h-[500px] border-none"
              />
            </div>

            <div className="flex justify-end pt-2">
              <a
                href={previewCertificadoUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Arquivo</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: AJUDA / REPORTAR LINK COM PROBLEMA DE SITE */}
      {/* ========================================================================= */}
      {modalLinkReport && (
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
                onClick={() => setModalLinkReport(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSucesso ? (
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
              <form onSubmit={handleEnviarReportLink} className="space-y-4">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs space-y-1">
                  <span className="font-bold text-slate-900 dark:text-white block">
                    {modalLinkReport.nome}
                  </span>
                  <span className="text-slate-500 truncate block">
                    {modalLinkReport.url}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Qual o problema com o site?
                  </label>
                  <select
                    value={motivoReport}
                    onChange={(e) => setMotivoReport(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Link quebrado ou fora do ar">Link quebrado ou fora do ar</option>
                    <option value="Endereço URL mudou">Endereço URL mudou</option>
                    <option value="Plataforma agora cobra mensalidade">Plataforma agora cobra mensalidade</option>
                    <option value="Outro problema">Outro problema</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Observações adicionais (opcional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex: A página retorna erro 404 ou exige login pago..."
                    value={detalhesReport}
                    onChange={(e) => setDetalhesReport(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalLinkReport(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={enviandoReport}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{enviandoReport ? 'Enviando...' : 'Enviar Relatório'}</span>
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
