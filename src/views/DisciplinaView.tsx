import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BrainCircuit,
  Flame,
  Calendar,
  Upload,
  FileText,
  FileUp,
  Sparkles,
  Send,
  HelpCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Plus,
  Trash2,
  ExternalLink,
  ChevronRight,
  Clock,
  Check,
  Search,
  Eye,
  AlertCircle,
  Layers,
  BookMarked,
  X,
  FileCheck,
  Zap,
  Trophy,
  Award,
} from 'lucide-react';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  orderBy,
  query,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useLixeira } from '../contexts/LixeiraContext';
import {
  Disciplina,
  Material,
  PaginaMaterial,
  TutorMessage,
  Question,
  Flashcard,
  Prova,
  RespostaTreino,
  PlanoEstudoSemanal,
  MapaMentalNode,
  TopicoMapa,
  SimuladoRegistro,
} from '../types';
import { ExportGoogleCalendarModal } from '../components/ExportGoogleCalendarModal';
import { MindMapViewer } from '../components/MindMapViewer';
import { SimuladoModal } from '../components/SimuladoModal';
import { RevisaoRapidaModal } from '../components/RevisaoRapidaModal';
import {
  saveOfflineFlashcards,
  getOfflineFlashcards,
  useOnlineStatus,
} from '../utils/offlineStorage';

interface DisciplinaViewProps {
  disciplina: Disciplina;
  onBack: () => void;
  onOpenFlashcardReview?: (cards: Flashcard[]) => void;
}

export const DisciplinaView: React.FC<DisciplinaViewProps> = ({
  disciplina,
  onBack,
  onOpenFlashcardReview,
}) => {
  const {
    user,
    profile,
    stats,
    incrementarUsoTutor,
    registrarTopicoErro,
    registrarTopicoDominado,
    adicionarXpEstudo,
    adicionarTempoEstudo,
    registrarRevisaoCard,
  } = useAuth();
  const [ultimoXpGanho, setUltimoXpGanho] = useState<string | null>(null);
  const [avisoNivelSubiu, setAvisoNivelSubiu] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'materiais' | 'tutor' | 'treino' | 'provas'>('materiais');

  // Registro automático de tempo focado na interação com o Tutor
  const tempoTutorAcumuladoRef = useRef(0);
  useEffect(() => {
    if (activeTab !== 'tutor') return;
    const interval = setInterval(() => {
      tempoTutorAcumuladoRef.current += 1;
      // Salva a cada 60s acumulados
      if (tempoTutorAcumuladoRef.current >= 60) {
        if (adicionarTempoEstudo) {
          adicionarTempoEstudo(tempoTutorAcumuladoRef.current, `Tutor: ${disciplina.nome}`);
        }
        tempoTutorAcumuladoRef.current = 0;
      }
    }, 1000);
    return () => {
      clearInterval(interval);
      if (tempoTutorAcumuladoRef.current >= 10 && adicionarTempoEstudo) {
        adicionarTempoEstudo(tempoTutorAcumuladoRef.current, `Tutor: ${disciplina.nome}`);
        tempoTutorAcumuladoRef.current = 0;
      }
    };
  }, [activeTab, disciplina.nome, adicionarTempoEstudo]);

  // =========================================================================
  // MATERIAIS STATE
  // =========================================================================
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const { moverParaLixeira } = useLixeira();
  const [materialTab, setMaterialTab] = useState<'resumo' | 'glossario' | 'conceitos' | 'paginas' | 'mapa_mental'>('resumo');
  const [loadingMateriais, setLoadingMateriais] = useState(true);

  // Modais de Mapa Mental da Disciplina, Simulado e Revisão Rápida
  const [showMapaDisciplinaModal, setShowMapaDisciplinaModal] = useState(false);
  const [showSimuladoModal, setShowSimuladoModal] = useState(false);
  const [provaParaRevisaoRapida, setProvaParaRevisaoRapida] = useState<Prova | null>(null);
  const [simuladosHistorico, setSimuladosHistorico] = useState<SimuladoRegistro[]>([]);
  const [loadingSimulados, setLoadingSimulados] = useState(false);
  const [simuladoSelecionadoDetalhes, setSimuladoSelecionadoDetalhes] = useState<SimuladoRegistro | null>(null);

  // Upload/Leitor modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitulo, setUploadTitulo] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTextoManual, setUploadTextoManual] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processandoLeitor, setProcessandoLeitor] = useState(false);
  const [leitorStatusMsg, setLeitorStatusMsg] = useState('');
  const [leitorError, setLeitorError] = useState<string | null>(null);

  // =========================================================================
  // TUTOR STATE
  // =========================================================================
  const [mensagens, setMensagens] = useState<TutorMessage[]>([]);
  const [inputMensagem, setInputMensagem] = useState('');
  const [enviandoTutor, setEnviandoTutor] = useState(false);
  const [modoAprofundado, setModoAprofundado] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Citation inspector modal
  const [citacaoModal, setCitacaoModal] = useState<{
    titulo: string;
    pagina: number;
    texto: string;
  } | null>(null);

  // =========================================================================
  // TREINO STATE
  // =========================================================================
  const [materialTreinoId, setMaterialTreinoId] = useState<string>('');
  const [questoes, setQuestoes] = useState<Question[]>([]);
  const [respostasUsuario, setRespostasUsuario] = useState<{ [qId: string]: string }>({});
  const [respostasVerificadas, setRespostasVerificadas] = useState<{ [qId: string]: boolean }>({});
  const [gerandoQuestoes, setGerandoQuestoes] = useState(false);
  const [cardsDisciplina, setCardsDisciplina] = useState<Flashcard[]>([]);

  // Simple spaced repetition modal state (Acertei / Errei)
  const [revisaoModalAberta, setRevisaoModalAberta] = useState(false);
  const [cardRevisaoIdx, setCardRevisaoIdx] = useState(0);
  const [revisaoCardVirado, setRevisaoCardVirado] = useState(false);
  const [cardsParaRevisarHoje, setCardsParaRevisarHoje] = useState<Flashcard[]>([]);

  // =========================================================================
  // PROVAS STATE
  // =========================================================================
  const [provas, setProvas] = useState<Prova[]>([]);
  const [showNovaProvaModal, setShowNovaProvaModal] = useState(false);
  const [novaProvaTitulo, setNovaProvaTitulo] = useState('');
  const [novaProvaData, setNovaProvaData] = useState('');
  const [novaProvaTopicos, setNovaProvaTopicos] = useState('');
  const [salvandoProva, setSalvandoProva] = useState(false);
  const [planoEstudo, setPlanoEstudo] = useState<PlanoEstudoSemanal | null>(null);
  const [gerandoPlano, setGerandoPlano] = useState(false);
  const [showCalendarExportModal, setShowCalendarExportModal] = useState(false);

  // =========================================================================
  // CARREGAMENTO DE DADOS
  // =========================================================================
  const carregarDadosDisciplina = async () => {
    if (!user) return;
    setLoadingMateriais(true);
    const uid = user.uid;
    const discId = disciplina.id;
    const hojeStr = new Date().toISOString().split('T')[0];

    try {
      // 1. Materiais
      const matSnap = await getDocs(
        collection(db, 'users', uid, 'disciplinas', discId, 'materiais')
      );
      const matList: Material[] = matSnap.docs
        .filter((d) => !d.data().excluidoEm)
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            disciplinaId: discId,
            titulo: data.titulo || 'Material',
            caminhoArquivo: data.caminhoArquivo || '',
            urlDownload: data.urlDownload || '',
            status: data.status || 'Pronto',
            mensagemErro: data.mensagemErro || '',
            paginas: data.paginas || [],
            resumo: data.resumo || [],
            glossario: data.glossario || [],
            conceitosPrincipais: data.conceitosPrincipais || data.conceitos || [],
            conceitos: data.conceitosPrincipais || data.conceitos || [],
            mapaMental: data.mapaMental,
            criadoEm: data.criadoEm || data.createdAt || data.data || new Date().toISOString(),
            tipo: data.tipo || 'pdf',
            textoExtraido: data.textoExtraido || '',
            data: data.data || data.criadoEm || '',
          };
        });

      setMateriais(matList);
      if (matList.length > 0) {
        if (!selectedMaterial) {
          setSelectedMaterial(matList[0]);
        }
        if (!materialTreinoId) {
          setMaterialTreinoId(matList[0].id);
        }
      }

      // 2. Histórico de Conversas com o Tutor
      try {
        const convRef = collection(db, 'users', uid, 'disciplinas', discId, 'conversas');
        const convSnap = await getDocs(query(convRef, orderBy('timestamp', 'asc')));
        if (!convSnap.empty) {
          const convList: TutorMessage[] = convSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TutorMessage, 'id'>),
          }));
          setMensagens(convList);
        } else {
          // Mensagem de boas-vindas padrão
          setMensagens([
            {
              id: 'welcome-msg',
              sender: 'assistant',
              text: `Olá! Sou seu Tutor Socrático na disciplina **${disciplina.nome}**.\n\nEstou aqui para guiar seu aprendizado passo a passo exclusivamente com base nos materiais que você enviar. Cite trechos ou faça perguntas sobre conceitos e exercícios!\n\n💡 *Lembrete:* Se pedir a resposta pronta de uma questão ou a redação de um trabalho, eu vou te ajudar a estruturar e entender o raciocínio, mas nunca farei o trabalho por você. O que vamos estudar hoje?`,
              timestamp: Date.now(),
            },
          ]);
        }
      } catch (convErr) {
        console.warn('Erro ao carregar histórico do tutor:', convErr);
      }

      // 3. Flashcards
      const cardsSnap = await getDocs(
        collection(db, 'users', uid, 'disciplinas', discId, 'cards')
      );
      const cardList: Flashcard[] = cardsSnap.docs
        .filter((d) => !d.data().excluidoEm)
        .map((d) => ({
          id: d.id,
          disciplinaId: discId,
          disciplina: disciplina.nome,
          ...(d.data() as Omit<Flashcard, 'id' | 'disciplinaId'>),
        }));
      setCardsDisciplina(cardList);

      // Filtrar cards para revisão hoje (proximaRevisao <= hoje)
      const pendentesHoje = cardList.filter((c) => {
        const prox = (c.proximaRevisao || '').split('T')[0];
        return !prox || prox <= hojeStr;
      });
      setCardsParaRevisarHoje(pendentesHoje);

      // 4. Provas
      const provasSnap = await getDocs(
        collection(db, 'users', uid, 'disciplinas', discId, 'provas')
      );
      const provasList: Prova[] = provasSnap.docs
        .filter((d) => !d.data().excluidoEm)
        .map((d) => ({
          id: d.id,
          disciplinaId: discId,
          disciplinaNome: disciplina.nome,
          disciplinaCor: disciplina.cor,
          ...(d.data() as Omit<Prova, 'id' | 'disciplinaId'>),
        }));
      provasList.sort((a, b) => (a.data > b.data ? 1 : -1));
      setProvas(provasList);

      // 5. Histórico de Simulados
      await carregarSimulados();
    } catch (error) {
      console.error('Erro ao carregar dados da disciplina:', error);
    } finally {
      setLoadingMateriais(false);
    }
  };

  const carregarSimulados = async () => {
    if (!user) return;
    try {
      setLoadingSimulados(true);
      const simRef = collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'simulados');
      const simSnap = await getDocs(query(simRef, orderBy('criadoEm', 'desc')));
      const lista: SimuladoRegistro[] = simSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SimuladoRegistro, 'id'>),
      }));
      setSimuladosHistorico(lista);
    } catch (err) {
      console.warn('Erro ao carregar simulados:', err);
    } finally {
      setLoadingSimulados(false);
    }
  };

  useEffect(() => {
    carregarDadosDisciplina();
  }, [disciplina.id, user]);

  useEffect(() => {
    if (activeTab === 'tutor') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [mensagens, activeTab]);

  // 7.2 Mapa mental da disciplina juntando todos os materiais em um só
  const mapaMentalDisciplinaCompleto: MapaMentalNode = useMemo(() => {
    const topicosConsolidados: TopicoMapa[] = [];
    materiais.forEach((m) => {
      if (m.mapaMental?.topicos && m.mapaMental.topicos.length > 0) {
        topicosConsolidados.push({
          titulo: m.titulo,
          subtopicos: m.mapaMental.topicos.map((t) => ({
            titulo: t.titulo,
            pagina: t.pagina,
            detalhe: t.subtopicos?.map((s) => s.titulo).join(', '),
          })),
        });
      } else {
        topicosConsolidados.push({
          titulo: m.titulo,
          subtopicos: (m.resumo || []).slice(0, 5).map((r, i) => ({
            titulo: r.replace(/\[p\.\s*\d+\]/gi, '').trim(),
            pagina: i + 1,
          })),
        });
      }
    });

    return {
      temaCentral: disciplina.nome,
      topicos: topicosConsolidados,
    };
  }, [materiais, disciplina.nome]);

  // =========================================================================
  // 1. ABA MATERIAIS: UPLOAD & PROCESSAMENTO COM GEMINI FLASH
  // =========================================================================
  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.size > 20 * 1024 * 1024) {
        setLeitorError('O arquivo selecionado excede o limite máximo de 20 MB.');
        return;
      }
      setUploadFile(file);
      if (!uploadTitulo.trim()) {
        const nomeSemExt = file.name.replace(/\.[^/.]+$/, '');
        setUploadTitulo(nomeSemExt);
      }
    }
  };

  const handleSelectFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 20 * 1024 * 1024) {
        setLeitorError('O arquivo selecionado excede o limite máximo de 20 MB.');
        return;
      }
      setUploadFile(file);
      if (!uploadTitulo.trim()) {
        const nomeSemExt = file.name.replace(/\.[^/.]+$/, '');
        setUploadTitulo(nomeSemExt);
      }
    }
  };

  const handleProcessarMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !uploadTitulo.trim()) return;

    if (!uploadFile && !uploadTextoManual.trim()) {
      setLeitorError('Por favor, selecione um arquivo PDF de até 20 MB ou digite o texto do material.');
      return;
    }

    try {
      setProcessandoLeitor(true);
      setLeitorError(null);
      setUploadProgress(10);
      setLeitorStatusMsg('Preparando arquivo...');

      let pdfBase64: string | undefined = undefined;
      let storagePath = '';
      let downloadUrl = '';

      // Upload do arquivo para o Firebase Storage
      if (uploadFile) {
        if (uploadFile.size > 20 * 1024 * 1024) {
          throw new Error('O arquivo excede o limite máximo de 20 MB.');
        }

        setLeitorStatusMsg('Enviando PDF para o Storage...');
        const uniqueFileName = `${Date.now()}_${uploadFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        storagePath = `users/${user.uid}/disciplinas/${disciplina.id}/materiais/${uniqueFileName}`;
        const storageRef = ref(storage, storagePath);

        // Upload com acompanhamento de progresso
        await new Promise<void>((resolve) => {
          const uploadTask = uploadBytesResumable(storageRef, uploadFile);
          uploadTask.on(
            'state_changed',
            (snapshot) => {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 60);
              setUploadProgress(10 + pct);
              setLeitorStatusMsg(`Enviando PDF para o Storage (${pct}%)...`);
            },
            (error) => {
              console.warn('Aviso no upload do Storage, prosseguindo com processamento:', error);
              resolve();
            },
            async () => {
              try {
                downloadUrl = await getDownloadURL(storageRef);
              } catch (uErr) {
                console.warn('Erro ao obter downloadURL:', uErr);
              }
              resolve();
            }
          );
        });

        // Codificar em base64 para envio ao servidor Gemini
        setUploadProgress(75);
        setLeitorStatusMsg('Codificando PDF para análise do Gemini Flash...');
        const buffer = await uploadFile.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        pdfBase64 = btoa(binary);
      }

      setUploadProgress(85);
      setLeitorStatusMsg('O Gemini Flash está analisando páginas, extraindo resumos, glossário e conceitos...');

      // Chama endpoint /api/leitor
      const response = await fetch('/api/leitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: uploadTitulo.trim(),
          disciplinaNome: disciplina.nome,
          tipo: uploadFile ? 'pdf' : 'texto',
          texto: uploadTextoManual.trim(),
          pdfBase64,
        }),
      });

      setUploadProgress(95);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Falha ao processar material.');
      }

      const leitorOutput = await response.json();

      // Verifica se houve erro de texto digitalizado / ilegível
      const isErro = leitorOutput.status === 'Erro' || leitorOutput.temTextoLegivel === false;
      const statusFinal: Material['status'] = isErro ? 'Erro' : 'Pronto';
      const mensagemErroFinal = isErro
        ? leitorOutput.mensagemErro || 'Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável.'
        : '';

      const mapaMentalGerado: MapaMentalNode = leitorOutput.mapaMental || {
        temaCentral: uploadTitulo.trim(),
        topicos: (leitorOutput.resumo || []).slice(0, 6).map((r: string, idx: number) => ({
          titulo: r.replace(/\[p\.\s*\d+\]/gi, '').trim(),
          pagina: idx + 1,
          subtopicos: [],
        })),
      };

      const novoMaterialData: Omit<Material, 'id'> = {
        disciplinaId: disciplina.id,
        titulo: uploadTitulo.trim(),
        caminhoArquivo: storagePath,
        urlDownload: downloadUrl,
        status: statusFinal,
        mensagemErro: mensagemErroFinal,
        paginas: leitorOutput.paginas || [],
        resumo: leitorOutput.resumo || [],
        glossario: leitorOutput.glossario || [],
        conceitosPrincipais: leitorOutput.conceitosPrincipais || leitorOutput.conceitos || [],
        conceitos: leitorOutput.conceitosPrincipais || leitorOutput.conceitos || [],
        mapaMental: mapaMentalGerado,
        criadoEm: new Date().toISOString(),
        tipo: uploadFile ? 'pdf' : 'texto',
        textoExtraido: leitorOutput.textoExtraido || uploadTextoManual.trim(),
        data: new Date().toISOString(),
      };

      const docRef = await addDoc(
        collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'materiais'),
        novoMaterialData
      );

      const novoMaterial: Material = {
        id: docRef.id,
        ...novoMaterialData,
      };

      // 7.2 Gerar automaticamente 10 flashcards já na repetição espaçada na mesma chamada
      if (leitorOutput.flashcards && Array.isArray(leitorOutput.flashcards) && leitorOutput.flashcards.length > 0) {
        const novosCards: Flashcard[] = [];
        for (const fc of leitorOutput.flashcards) {
          const cardData: Omit<Flashcard, 'id'> = {
            disciplinaId: disciplina.id,
            disciplina: disciplina.nome,
            pergunta: fc.pergunta || 'Conceito importante',
            resposta: fc.resposta || 'Explicação do conceito',
            topico: fc.topico || disciplina.nome,
            origem: novoMaterialData.titulo,
            faseRevisao: 0,
            proximaRevisao: new Date().toISOString(),
            intervalo: 1,
            repeticoes: 0,
            facilidade: 2.5,
            acertosSeguidos: 0,
            criadoEm: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          try {
            const cRef = await addDoc(
              collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'cards'),
              cardData
            );
            novosCards.push({ id: cRef.id, ...cardData });
          } catch (cErr) {
            console.warn('Erro ao salvar flashcard automático:', cErr);
          }
        }
        if (novosCards.length > 0) {
          setCardsDisciplina((prev) => [...novosCards, ...prev]);
          setCardsParaRevisarHoje((prev) => [...novosCards, ...prev]);
        }
      }

      setMateriais((prev) => [novoMaterial, ...prev]);
      setSelectedMaterial(novoMaterial);
      if (!materialTreinoId && statusFinal === 'Pronto') {
        setMaterialTreinoId(novoMaterial.id);
      }

      setUploadProgress(100);

      // Fecha modal e limpa
      setShowUploadModal(false);
      setUploadTitulo('');
      setUploadFile(null);
      setUploadTextoManual('');
    } catch (err: any) {
      console.error(err);
      setLeitorError(err.message || 'Erro inesperado no processamento do material.');
    } finally {
      setProcessandoLeitor(false);
      setLeitorStatusMsg('');
      setUploadProgress(0);
    }
  };

  // Reprocessar material (Tentar de novo)
  const handleTentarDeNovo = async (mat: Material) => {
    if (!user) return;
    try {
      setLeitorStatusMsg(`Reprocessando "${mat.titulo}" com Gemini Flash...`);
      const response = await fetch('/api/leitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: mat.titulo,
          disciplinaNome: disciplina.nome,
          tipo: mat.tipo || 'pdf',
          texto: mat.textoExtraido,
        }),
      });

      if (!response.ok) {
        throw new Error('Falha ao tentar de novo.');
      }

      const leitorOutput = await response.json();
      const isErro = leitorOutput.status === 'Erro' || leitorOutput.temTextoLegivel === false;
      const statusFinal: Material['status'] = isErro ? 'Erro' : 'Pronto';
      const mensagemErroFinal = isErro
        ? leitorOutput.mensagemErro || 'Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável.'
        : '';

      const mapaMentalGerado: MapaMentalNode = leitorOutput.mapaMental || {
        temaCentral: mat.titulo,
        topicos: (leitorOutput.resumo || []).slice(0, 6).map((r: string, idx: number) => ({
          titulo: r.replace(/\[p\.\s*\d+\]/gi, '').trim(),
          pagina: idx + 1,
          subtopicos: [],
        })),
      };

      const updateData = {
        status: statusFinal,
        mensagemErro: mensagemErroFinal,
        paginas: leitorOutput.paginas || [],
        resumo: leitorOutput.resumo || [],
        glossario: leitorOutput.glossario || [],
        conceitosPrincipais: leitorOutput.conceitosPrincipais || [],
        conceitos: leitorOutput.conceitosPrincipais || [],
        mapaMental: mapaMentalGerado,
      };

      await updateDoc(
        doc(db, 'users', user.uid, 'disciplinas', disciplina.id, 'materiais', mat.id),
        updateData
      );

      // Salva 10 flashcards automáticos se retornados
      if (leitorOutput.flashcards && Array.isArray(leitorOutput.flashcards) && leitorOutput.flashcards.length > 0) {
        const novosCards: Flashcard[] = [];
        for (const fc of leitorOutput.flashcards) {
          const cardData: Omit<Flashcard, 'id'> = {
            disciplinaId: disciplina.id,
            disciplina: disciplina.nome,
            pergunta: fc.pergunta || 'Conceito importante',
            resposta: fc.resposta || 'Explicação do conceito',
            topico: fc.topico || disciplina.nome,
            origem: mat.titulo,
            faseRevisao: 0,
            proximaRevisao: new Date().toISOString(),
            intervalo: 1,
            repeticoes: 0,
            facilidade: 2.5,
            acertosSeguidos: 0,
            criadoEm: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          };
          try {
            const cRef = await addDoc(
              collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'cards'),
              cardData
            );
            novosCards.push({ id: cRef.id, ...cardData });
          } catch (cErr) {
            console.warn('Erro ao salvar flashcard automático:', cErr);
          }
        }
        if (novosCards.length > 0) {
          setCardsDisciplina((prev) => [...novosCards, ...prev]);
          setCardsParaRevisarHoje((prev) => [...novosCards, ...prev]);
        }
      }

      const matAtualizado: Material = {
        ...mat,
        ...updateData,
      };

      setMateriais((prev) => prev.map((m) => (m.id === mat.id ? matAtualizado : m)));
      if (selectedMaterial?.id === mat.id) {
        setSelectedMaterial(matAtualizado);
      }
    } catch (err: any) {
      alert(err?.message || 'Erro ao reprocessar material.');
    } finally {
      setLeitorStatusMsg('');
    }
  };

  // Excluir material (7.1: Mover para a Lixeira com recuperação e Desfazer por 10s)
  const handleExcluirMaterial = async (matId: string) => {
    if (!user) return;
    const mat = materiais.find((m) => m.id === matId);
    if (!mat) return;
    try {
      await moverParaLixeira('material', mat.id, mat.titulo, `Disciplina: ${disciplina.nome}`, disciplina.id);
      const updated = materiais.filter((m) => m.id !== matId);
      setMateriais(updated);
      if (selectedMaterial?.id === matId) {
        setSelectedMaterial(updated[0] || null);
      }
      if (materialTreinoId === matId) {
        setMaterialTreinoId(updated[0]?.id || '');
      }
    } catch (err) {
      console.error('Erro ao mover material para a lixeira:', err);
    }
  };

  // Excluir flashcard (7.1: Mover para a Lixeira)
  const handleExcluirFlashcard = async (cardId: string, pergunta: string) => {
    if (!user) return;
    try {
      await moverParaLixeira('flashcard', cardId, pergunta, `Disciplina: ${disciplina.nome}`, disciplina.id);
      setCardsDisciplina((prev) => prev.filter((c) => c.id !== cardId));
      setCardsParaRevisarHoje((prev) => prev.filter((c) => c.id !== cardId));
    } catch (err) {
      console.error('Erro ao mover flashcard para a lixeira:', err);
    }
  };

  // =========================================================================
  // 2. ABA TUTOR: CHAT COM HISTÓRICO NO FIRESTORE & CITAÇÕES CLICÁVEIS
  // =========================================================================
  const handleEnviarTutor = async (textoCustom?: string) => {
    const textoParaEnviar = textoCustom || inputMensagem;
    if (!user || !textoParaEnviar.trim() || enviandoTutor) return;

    // Verificar limite mensal
    const allowed = await incrementarUsoTutor();
    if (!allowed) {
      alert('Você atingiu o limite mensal de 100 mensagens ao tutor. O limite será renovado no início do próximo mês!');
      return;
    }

    const agora = Date.now();
    const novaMensagemUsuario: TutorMessage = {
      id: 'msg-' + agora,
      sender: 'user',
      text: textoParaEnviar.trim(),
      timestamp: agora,
    };

    setMensagens((prev) => [...prev, novaMensagemUsuario]);
    if (!textoCustom) setInputMensagem('');
    setEnviandoTutor(true);

    // Salva mensagem do usuário no Firestore
    try {
      await addDoc(
        collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'conversas'),
        novaMensagemUsuario
      );
    } catch (cErr) {
      console.warn('Erro ao salvar mensagem no Firestore:', cErr);
    }

    try {
      // Prepara materiais com páginas para o orquestrador
      const contextoMateriais = materiais
        .filter((m) => m.status === 'Pronto')
        .map((m) => ({
          titulo: m.titulo,
          paginas: m.paginas || [],
          resumo: m.resumo || [],
          conceitos: m.conceitosPrincipais || m.conceitos || [],
          textoExtraido: m.textoExtraido,
        }));

      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disciplinaNome: disciplina.nome,
          professor: disciplina.professor,
          materiaisContexto: contextoMateriais,
          historico: mensagens.slice(-10).map((m) => ({ sender: m.sender, text: m.text })),
          mensagem: textoParaEnviar.trim(),
          modoAprofundado,
        }),
      });

      if (!res.ok) {
        throw new Error('Falha na resposta do Tutor.');
      }

      const data = await res.json();
      const respostaIA: TutorMessage = {
        id: 'msg-ia-' + Date.now(),
        sender: 'assistant',
        text: data.text,
        timestamp: Date.now(),
      };

      setMensagens((prev) => [...prev, respostaIA]);

      // Salva resposta da IA no Firestore
      try {
        await addDoc(
          collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'conversas'),
          respostaIA
        );
      } catch (iaSaveErr) {
        console.warn('Erro ao salvar resposta no Firestore:', iaSaveErr);
      }
    } catch (err: any) {
      console.error(err);
      setMensagens((prev) => [
        ...prev,
        {
          id: 'msg-err-' + Date.now(),
          sender: 'assistant',
          text: 'Tive uma instabilidade temporária ao consultar os materiais. Por favor, tente enviar novamente.',
          timestamp: Date.now(),
          isWarning: true,
        },
      ]);
    } finally {
      setEnviandoTutor(false);
    }
  };

  // Helper para abrir citação clicável [Material, p. X]
  const handleClicarCitacao = (citacaoTexto: string) => {
    // Regex para pegar [Nome, p. X] ou [p. X]
    const match = citacaoTexto.match(/\[(?:([^,\]]+),\s*)?p\.\s*(\d+)\]/i);
    const numPagina = match ? parseInt(match[2], 10) : 1;
    const nomeMaterialCitado = match && match[1] ? match[1].trim() : '';

    // Procura o material correspondente
    let matEncontrado = materiais.find((m) =>
      nomeMaterialCitado && m.titulo.toLowerCase().includes(nomeMaterialCitado.toLowerCase())
    );
    if (!matEncontrado && materiais.length > 0) {
      matEncontrado = selectedMaterial || materiais[0];
    }

    if (matEncontrado) {
      const paginaObj = matEncontrado.paginas?.find((p) => p.pagina === numPagina);
      setCitacaoModal({
        titulo: matEncontrado.titulo,
        pagina: numPagina,
        texto: paginaObj?.texto || 'Trecho correspondente da página citado pelo Tutor Socrático.',
      });
    }
  };

  // Renderiza texto com citações clicáveis [..., p. X]
  const renderTextoComCitacoes = (texto: string) => {
    const regex = /\[(?:[^,\]]+,\s*)?p\.\s*\d+\]/gi;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(texto)) !== null) {
      if (match.index > lastIndex) {
        parts.push(texto.substring(lastIndex, match.index));
      }
      const citacaoStr = match[0];
      parts.push(
        <button
          key={match.index}
          onClick={() => handleClicarCitacao(citacaoStr)}
          className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold text-xs hover:bg-indigo-200 dark:hover:bg-indigo-900 transition-colors border border-indigo-200 dark:border-indigo-800 cursor-pointer"
          title="Clique para inspecionar esta página no material"
        >
          <Eye className="w-3 h-3 inline" />
          <span>{citacaoStr}</span>
        </button>
      );
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < texto.length) {
      parts.push(texto.substring(lastIndex));
    }

    return parts;
  };

  // =========================================================================
  // 3. ABA TREINO: QUESTÕES DE MÚLTIPLA ESCOLHA & FLASHCARDS
  // =========================================================================
  const handleGerarQuestoesTreino = async () => {
    if (!materialTreinoId) {
      alert('Por favor, selecione um material para gerar as questões.');
      return;
    }

    const materialEscolhido = materiais.find((m) => m.id === materialTreinoId);
    if (!materialEscolhido) {
      alert('Material selecionado não encontrado.');
      return;
    }

    try {
      setGerandoQuestoes(true);
      const res = await fetch('/api/treino/questoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          disciplinaNome: disciplina.nome,
          materiaisContexto: [
            {
              titulo: materialEscolhido.titulo,
              paginas: materialEscolhido.paginas || [],
              resumo: materialEscolhido.resumo || [],
              conceitos: materialEscolhido.conceitosPrincipais || materialEscolhido.conceitos || [],
              textoExtraido: materialEscolhido.textoExtraido,
            },
          ],
          quantidade: 5,
        }),
      });

      if (!res.ok) {
        throw new Error('Falha ao gerar questões no servidor.');
      }

      const data = await res.json();
      if (data.questoes && Array.isArray(data.questoes)) {
        setQuestoes(data.questoes);
        setRespostasUsuario({});
        setRespostasVerificadas({});
      }
    } catch (err: any) {
      console.error(err);
      alert('Erro ao gerar questões de treino. Tente novamente.');
    } finally {
      setGerandoQuestoes(false);
    }
  };

  // Aluno responde questão no Treino
  const handleResponderQuestao = async (q: Question, respostaEscolhida: string) => {
    if (!user || respostasVerificadas[q.id]) return;

    setRespostasUsuario((prev) => ({ ...prev, [q.id]: respostaEscolhida }));
    setRespostasVerificadas((prev) => ({ ...prev, [q.id]: true }));

    // Verifica acerto
    const acertou = respostaEscolhida.trim().startsWith(q.respostaCorreta[0]);

    // 1. Salvar resposta em users/{uid}/disciplinas/{id}/respostas
    try {
      const respData: RespostaTreino = {
        topico: q.topico || 'Geral',
        acertou,
        questaoId: q.id,
        disciplinaId: disciplina.id,
        materialId: materialTreinoId,
        criadaEm: new Date().toISOString(),
      };

      await addDoc(
        collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'respostas'),
        respData
      );
    } catch (rErr) {
      console.warn('Erro ao salvar resposta no Firestore:', rErr);
    }

    // 2. Se errou: vira automaticamente um flashcard em users/{uid}/disciplinas/{id}/cards!
    if (!acertou) {
      await registrarTopicoErro(q.topico || 'Geral');

      try {
        const hojeStr = new Date().toISOString().split('T')[0];
        const novoCardData: Omit<Flashcard, 'id'> = {
          disciplinaId: disciplina.id,
          disciplina: disciplina.nome,
          pergunta: q.enunciado,
          resposta: `${q.respostaCorreta}\n\nExplicação: ${q.explicacao} (Fonte: ${q.fonte || 'Material'})`,
          topico: q.topico || 'Geral',
          origem: q.fonte || materialTreinoId || 'Simulado da Disciplina',
          faseRevisao: 0, // 0 = mesmo dia
          proximaRevisao: hojeStr,
          intervalo: 0,
          repeticoes: 0,
          facilidade: 2.5,
          criadoEm: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };

        const cardDocRef = await addDoc(
          collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'cards'),
          novoCardData
        );

        const cardCompleto: Flashcard = {
          id: cardDocRef.id,
          ...novoCardData,
        };

        setCardsDisciplina((prev) => [cardCompleto, ...prev]);
        setCardsParaRevisarHoje((prev) => [cardCompleto, ...prev]);
      } catch (cErr) {
        console.warn('Erro ao salvar flashcard de erro:', cErr);
      }
    } else {
      await registrarTopicoDominado(q.topico || 'Geral');
      await adicionarXpEstudo(15, 'Acerto em questão de treino', true);
    }
  };

  // Iniciar sessão de revisão espaçada simples
  const handleIniciarRevisao = () => {
    if (cardsParaRevisarHoje.length === 0 && cardsDisciplina.length > 0) {
      setCardsParaRevisarHoje(cardsDisciplina);
    }
    setCardRevisaoIdx(0);
    setRevisaoCardVirado(false);
    setRevisaoModalAberta(true);
  };

  // Avaliação na revisão espaçada com XP e níveis: Errei (1 dia, zera), Difícil (3 dias, dobra) e Fácil (7 dias, dobra)
  const handleAvaliarCardRevisao = async (dificuldade: 'errei' | 'dificil' | 'facil') => {
    if (!user || cardsParaRevisarHoje.length === 0) return;
    const cardAtual = cardsParaRevisarHoje[cardRevisaoIdx];
    if (!cardAtual) return;

    const agora = new Date();
    let diasAdicionar = 1;
    let novosAcertosSeguidos = 0;
    let qualidade = 1;

    if (dificuldade === 'errei') {
      // 1 dia (Errei, zera os acertos seguidos)
      novosAcertosSeguidos = 0;
      diasAdicionar = 1;
      qualidade = 1;
    } else if (dificuldade === 'dificil') {
      // 3 dias (Difícil), dobrando o intervalo a cada acerto seguido
      const acertos = (cardAtual.acertosSeguidos || 0) + 1;
      novosAcertosSeguidos = acertos;
      diasAdicionar = Math.max(3, 3 * Math.pow(2, acertos - 1));
      qualidade = 3;
    } else if (dificuldade === 'facil') {
      // 7 dias (Fácil), dobrando o intervalo a cada acerto seguido
      const acertos = (cardAtual.acertosSeguidos || 0) + 1;
      novosAcertosSeguidos = acertos;
      diasAdicionar = Math.max(7, 7 * Math.pow(2, acertos - 1));
      qualidade = 5;
    }

    const proximaData = new Date(agora.getTime() + diasAdicionar * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const cardAtualizado: Flashcard = {
      ...cardAtual,
      intervalo: diasAdicionar,
      acertosSeguidos: novosAcertosSeguidos,
      proximaRevisao: proximaData,
      repeticoes: (cardAtual.repeticoes || 0) + 1,
    };

    // Atualiza no Firestore
    try {
      await updateDoc(
        doc(db, 'users', user.uid, 'disciplinas', disciplina.id, 'cards', cardAtual.id),
        {
          intervalo: diasAdicionar,
          acertosSeguidos: novosAcertosSeguidos,
          proximaRevisao: proximaData,
          repeticoes: cardAtualizado.repeticoes,
        }
      );
    } catch (err) {
      console.warn('Erro ao atualizar card no Firestore:', err);
    }

    setCardsDisciplina((prev) =>
      prev.map((c) => (c.id === cardAtual.id ? cardAtualizado : c))
    );

    // Sistema de XP e Níveis: atualiza PerfilStats no Firestore e Contexto
    try {
      const res = await registrarRevisaoCard(qualidade, cardAtual.topico || 'Geral');
      setUltimoXpGanho(`+${res.xpGanha} XP`);
      if (res.subiuNivel) {
        setAvisoNivelSubiu(`Parabéns! Você alcançou o Nível ${res.novoNivel}! 🎉`);
      }
    } catch (gamErr) {
      console.warn('Erro ao registrar XP de revisão:', gamErr);
      await adicionarXpEstudo(15, 'Flashcard revisado', true);
    }

    // Avança para o próximo card ou finaliza
    if (cardRevisaoIdx + 1 < cardsParaRevisarHoje.length) {
      setCardRevisaoIdx((prev) => prev + 1);
      setRevisaoCardVirado(false);
    } else {
      setRevisaoModalAberta(false);
      // Recalcula pendentes de hoje
      const hojeStr = new Date().toISOString().split('T')[0];
      setCardsParaRevisarHoje((prev) =>
        prev.filter((c) => c.id !== cardAtual.id && (c.proximaRevisao || '') <= hojeStr)
      );
    }
  };

  // =========================================================================
  // 4. ABA PROVAS
  // =========================================================================
  const handleSalvarProva = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !novaProvaTitulo.trim() || !novaProvaData) return;

    try {
      setSalvandoProva(true);
      const topicosArray = novaProvaTopicos
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const docRef = await addDoc(
        collection(db, 'users', user.uid, 'disciplinas', disciplina.id, 'provas'),
        {
          titulo: novaProvaTitulo.trim(),
          data: novaProvaData,
          topicos: topicosArray,
          createdAt: new Date().toISOString(),
        }
      );

      const novaProva: Prova = {
        id: docRef.id,
        disciplinaId: disciplina.id,
        disciplinaNome: disciplina.nome,
        disciplinaCor: disciplina.cor,
        titulo: novaProvaTitulo.trim(),
        data: novaProvaData,
        topicos: topicosArray,
        createdAt: new Date().toISOString(),
      };

      setProvas((prev) => [...prev, novaProva].sort((a, b) => (a.data > b.data ? 1 : -1)));
      setShowNovaProvaModal(false);
      setNovaProvaTitulo('');
      setNovaProvaData('');
      setNovaProvaTopicos('');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `users/${user.uid}/disciplinas/${disciplina.id}/provas`
      );
    } finally {
      setSalvandoProva(false);
    }
  };

  const handleExcluirProva = async (provaId: string) => {
    if (!user || !confirm('Excluir esta data de avaliação?')) return;
    try {
      await deleteDoc(
        doc(db, 'users', user.uid, 'disciplinas', disciplina.id, 'provas', provaId)
      );
      setProvas((prev) => prev.filter((p) => p.id !== provaId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `users/${user.uid}/disciplinas/${disciplina.id}/provas/${provaId}`
      );
    }
  };

  // Gerar Plano de Revisão Semanal até a Prova usando Gemini
  const handleGerarPlanoRevisao = async (provaAlvo?: Prova) => {
    if (!user) return;
    try {
      setGerandoPlano(true);
      const res = await fetch('/api/organizador', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          aluno: {
            nome: user.displayName || 'Estudante',
            curso: profile?.curso || '',
            semestre: profile?.semestre || '',
          },
          disciplinas: [
            {
              nome: disciplina.nome,
              professor: disciplina.professor,
              materiaisCount: materiais.length,
              cardsPendentesCount: cardsParaRevisarHoje.length,
              provas: provaAlvo ? [provaAlvo] : provas,
            },
          ],
          historicoFlashcards: {
            totalCards: cardsDisciplina.length,
            cardsPendentesHoje: cardsParaRevisarHoje.length,
            cardsCriticos: cardsDisciplina.filter((c) => (c.faseRevisao ?? 0) === 0),
          },
          topicosComErro: stats?.topicosComErro || [],
          topicosDominados: stats?.topicosDominados || [],
        }),
      });

      if (!res.ok) {
        throw new Error('Falha ao gerar plano de revisão.');
      }

      const data = await res.json();
      setPlanoEstudo(data);
    } catch (err: any) {
      console.error(err);
      alert('Não foi possível gerar o plano de revisão com a IA no momento. Tente novamente.');
    } finally {
      setGerandoPlano(false);
    }
  };

  // =========================================================================
  // RENDERIZAÇÃO PRINCIPAL
  // =========================================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header com botão voltar e 4 abas */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Voltar ao Painel"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-3.5 h-3.5 rounded-full inline-block shadow-xs"
                style={{ backgroundColor: disciplina.cor || '#4f46e5' }}
              />
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {disciplina.nome}
              </h1>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {disciplina.periodo && <span>{disciplina.periodo} •</span>}
              <span>{disciplina.professor ? `Prof. ${disciplina.professor}` : 'Sem professor informado'}</span>
            </div>
          </div>
        </div>

        {/* 4 Abas principais */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('materiais')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'materiais'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Materiais ({materiais.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('tutor')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'tutor'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>Tutor Socrático</span>
          </button>

          <button
            onClick={() => setActiveTab('treino')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'treino'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Treino & Cards ({cardsDisciplina.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('provas')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'provas'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Provas ({provas.length})</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: MATERIAIS */}
      {/* ========================================================================= */}
      {activeTab === 'materiais' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Materiais da Disciplina
              </h2>
              <p className="text-xs text-slate-500">
                Faça upload de PDFs de até 20 MB. O Gemini Flash extrai tópicos, resumo, glossário, conceitos, mapa mental e 10 flashcards automáticos.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {materiais.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowMapaDisciplinaModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-bold text-xs hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-all cursor-pointer"
                  title="Junta os mapas mentais de todos os materiais em uma visão unificada"
                >
                  <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                  <span>Mapa mental da disciplina</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Subir Novo Material (PDF até 20MB)</span>
              </button>
            </div>
          </div>

          {loadingMateriais ? (
            <div className="h-64 rounded-3xl bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />
          ) : materiais.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                <FileUp className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Nenhum material adicionado ainda
                </h3>
                <p className="text-xs text-slate-500">
                  Arraste e solte o PDF da sua aula ou apostila. O Leitor com Gemini Flash processa o texto página a página.
                </p>
              </div>
              <button
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Adicionar Primeiro Material</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Lista lateral de materiais */}
              <div className="lg:col-span-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                  Selecione para Visualizar
                </div>
                <div className="space-y-2.5">
                  {materiais.map((mat) => {
                    const isSelected = selectedMaterial?.id === mat.id;
                    const isErro = mat.status === 'Erro';

                    return (
                      <div
                        key={mat.id}
                        onClick={() => setSelectedMaterial(mat)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                          isSelected
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-800 shadow-xs'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                {mat.titulo}
                              </h4>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {/* Status badge */}
                                {mat.status === 'Pronto' && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                    <Check className="w-2.5 h-2.5" /> Pronto
                                  </span>
                                )}
                                {mat.status === 'Erro' && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex items-center gap-1">
                                    <AlertTriangle className="w-2.5 h-2.5" /> Erro
                                  </span>
                                )}
                                {(mat.status === 'Enviando' || mat.status === 'Processando') && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                    <div className="w-2 h-2 rounded-full border border-amber-600 border-t-transparent animate-spin" />
                                    {mat.status}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400">
                                  {mat.paginas?.length || 0} pág.
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {mat.urlDownload && (
                              <a
                                href={mat.urlDownload}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
                                title="Abrir PDF original em nova aba"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExcluirMaterial(mat.id);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                              title="Excluir material"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Banner se PDF teve erro de digitalização */}
                        {isErro && (
                          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[11px] text-rose-700 dark:text-rose-300 space-y-1.5">
                            <p className="leading-tight font-medium">
                              {mat.mensagemErro || 'Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável.'}
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTentarDeNovo(mat);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] hover:bg-rose-700 transition-colors"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Tentar de novo</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Visualizador detalhado do material selecionado */}
              <div className="lg:col-span-8">
                {selectedMaterial ? (
                  <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                            {selectedMaterial.tipo || 'pdf'}
                          </span>
                          <span className="text-xs text-slate-400">
                            {selectedMaterial.paginas?.length || 0} páginas processadas
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                          {selectedMaterial.titulo}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedMaterial.urlDownload && (
                          <a
                            href={selectedMaterial.urlDownload}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Abrir PDF Original</span>
                          </a>
                        )}

                        {selectedMaterial.status === 'Erro' && (
                          <button
                            onClick={() => handleTentarDeNovo(selectedMaterial)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Tentar de novo</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Aviso de erro se houver */}
                    {selectedMaterial.status === 'Erro' && (
                      <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2">
                        <div className="flex items-center gap-2 font-bold text-rose-900 dark:text-rose-100">
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                          <span>Aviso de Leitura</span>
                        </div>
                        <p className="leading-relaxed">
                          {selectedMaterial.mensagemErro ||
                            'Não conseguimos ler o texto deste PDF. Ele parece ser digitalizado. Tente uma versão com texto selecionável.'}
                        </p>
                      </div>
                    )}

                    {/* Sub-abas do material: Resumo / Glossário / Conceitos / Páginas */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs overflow-x-auto">
                      <button
                        onClick={() => setMaterialTab('resumo')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          materialTab === 'resumo'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Resumo em Tópicos ({selectedMaterial.resumo?.length || 0})
                      </button>
                      <button
                        onClick={() => setMaterialTab('glossario')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          materialTab === 'glossario'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Glossário ({selectedMaterial.glossario?.length || 0})
                      </button>
                      <button
                        onClick={() => setMaterialTab('conceitos')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          materialTab === 'conceitos'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Conceitos-Chave ({selectedMaterial.conceitosPrincipais?.length || selectedMaterial.conceitos?.length || 0})
                      </button>
                      <button
                        onClick={() => setMaterialTab('paginas')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          materialTab === 'paginas'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        Páginas Extraídas ({selectedMaterial.paginas?.length || 0})
                      </button>
                      <button
                        onClick={() => setMaterialTab('mapa_mental')}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                          materialTab === 'mapa_mental'
                            ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Mapa Mental</span>
                      </button>
                    </div>

                    {/* Conteúdo: Resumo */}
                    {materialTab === 'resumo' && (
                      <div className="space-y-3">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Resumo tópico por tópico com página de origem
                        </span>
                        {selectedMaterial.resumo && selectedMaterial.resumo.length > 0 ? (
                          <div className="space-y-2.5">
                            {selectedMaterial.resumo.map((topico, idx) => (
                              <div
                                key={idx}
                                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed flex items-start gap-3"
                              >
                                <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <div>{renderTextoComCitacoes(topico)}</div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">Nenhum resumo gerado ainda.</p>
                        )}
                      </div>
                    )}

                    {/* Conteúdo: Glossário */}
                    {materialTab === 'glossario' && (
                      <div className="space-y-3">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Termos Técnicos e Definições Extraídas
                        </span>
                        {selectedMaterial.glossario && selectedMaterial.glossario.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {selectedMaterial.glossario.map((g, idx) => (
                              <div
                                key={idx}
                                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <h5 className="font-bold text-xs text-indigo-600 dark:text-indigo-400">
                                    {g.termo}
                                  </h5>
                                  {g.fonte && (
                                    <span className="text-[10px] text-slate-400">{g.fonte}</span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {g.definicao}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">Nenhum termo no glossário ainda.</p>
                        )}
                      </div>
                    )}

                    {/* Conteúdo: Conceitos */}
                    {materialTab === 'conceitos' && (
                      <div className="space-y-3">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Conceitos Fundamentais
                        </span>
                        {(selectedMaterial.conceitosPrincipais || selectedMaterial.conceitos)?.length ? (
                          <div className="space-y-3">
                            {(selectedMaterial.conceitosPrincipais || selectedMaterial.conceitos).map((c, idx) => (
                              <div
                                key={idx}
                                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-1"
                              >
                                <div className="flex items-center justify-between">
                                  <h5 className="font-bold text-xs text-slate-900 dark:text-white">
                                    {c.conceito}
                                  </h5>
                                  {c.fonte && (
                                    <span className="text-[10px] text-slate-400">{c.fonte}</span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {c.explicacao}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic">Nenhum conceito principal listado ainda.</p>
                        )}
                      </div>
                    )}

                    {/* Conteúdo: Páginas Extraídas */}
                    {materialTab === 'paginas' && (
                      <div className="space-y-4">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Texto Reconhecido por Página
                        </span>
                        {selectedMaterial.paginas && selectedMaterial.paginas.length > 0 ? (
                          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                            {selectedMaterial.paginas.map((pag) => (
                              <div
                                key={pag.pagina}
                                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2"
                              >
                                <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                  <span>Página {pag.pagina}</span>
                                </div>
                                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed font-mono">
                                  {pag.texto || '(Sem texto legível nesta página)'}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center text-xs text-slate-400">
                            Sem páginas separadas cadastradas.
                          </div>
                        )}
                      </div>
                    )}

                    {/* Conteúdo: Mapa Mental (7.2) */}
                    {materialTab === 'mapa_mental' && (
                      <div className="space-y-3">
                        <MindMapViewer
                          mapa={
                            selectedMaterial.mapaMental && selectedMaterial.mapaMental.topicos?.length > 0
                              ? selectedMaterial.mapaMental
                              : {
                                  temaCentral: selectedMaterial.titulo,
                                  topicos: (selectedMaterial.resumo || []).slice(0, 6).map((r, i) => ({
                                    titulo: r.replace(/\[p\.\s*\d+\]/gi, '').trim(),
                                    pagina: i + 1,
                                    subtopicos: [],
                                  })),
                                }
                          }
                          titulo={selectedMaterial.titulo}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-10 rounded-3xl bg-slate-50 dark:bg-slate-900 text-center text-xs text-slate-400">
                    Selecione um material ao lado para abrir os detalhes.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: TUTOR SOCRÁTICO COM HISTÓRICO & CITAÇÕES CLICÁVEIS */}
      {/* ========================================================================= */}
      {activeTab === 'tutor' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/60">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-indigo-600" />
                <span>Tutor Socrático Dedicado: {disciplina.nome}</span>
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Responde <strong>estritamente</strong> com base nos materiais cadastrados e guia seu raciocínio passo a passo.
              </p>
            </div>

            {/* Toggle de modelo: Gemini Flash vs Gemini Pro */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setModoAprofundado(!modoAprofundado)}
                className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                  modoAprofundado
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-600/30'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                }`}
                title="Ativar raciocínio mais profundo com Gemini Pro"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{modoAprofundado ? 'Explicação mais detalhada (Pro)' : 'Modo Rápido (Flash)'}</span>
              </button>
            </div>
          </div>

          {/* Histórico do Chat */}
          <div className="h-[480px] overflow-y-auto p-4 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-4">
            {mensagens.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] p-4 rounded-3xl text-xs sm:text-sm leading-relaxed space-y-2 ${
                    msg.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-xs shadow-md'
                      : 'bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white rounded-bl-xs shadow-xs'
                  }`}
                >
                  <div className="whitespace-pre-wrap">
                    {msg.sender === 'assistant'
                      ? renderTextoComCitacoes(msg.text)
                      : msg.text}
                  </div>
                  <div
                    className={`text-[10px] text-right ${
                      msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'
                    }`}
                  >
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {enviandoTutor && (
              <div className="flex justify-start">
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl rounded-bl-xs p-4 flex items-center gap-2 text-xs text-slate-500 shadow-xs">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                  <span>
                    {modoAprofundado
                      ? 'Gemini Pro formulando explicação profunda com fontes...'
                      : 'Gemini Flash consultando páginas dos materiais...'}
                  </span>
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Atalhos Rápidos */}
          <div className="flex items-center gap-2 overflow-x-auto py-1 text-xs">
            <button
              onClick={() => handleEnviarTutor('Quais são os conceitos centrais que constam nos materiais?')}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap transition-colors cursor-pointer"
            >
              🎯 Conceitos centrais dos materiais
            </button>
            <button
              onClick={() => handleEnviarTutor('Faça uma pergunta sobre o conteúdo para testar meu raciocínio.')}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap transition-colors cursor-pointer"
            >
              ❓ Me teste com uma pergunta
            </button>
            <button
              onClick={() => handleEnviarTutor('Pode me guiar passo a passo para entender a aplicação prática desses conceitos?')}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap transition-colors cursor-pointer"
            >
              💡 Como isso se aplica na prática?
            </button>
          </div>

          {/* Barra de Envio */}
          <div className="flex items-center gap-2 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <input
              type="text"
              placeholder="Pergunte sobre os materiais cadastrados ou peça orientação em um exercício..."
              value={inputMensagem}
              onChange={(e) => setInputMensagem(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEnviarTutor()}
              disabled={enviandoTutor}
              className="flex-1 px-4 py-2 bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none"
            />
            <button
              onClick={() => handleEnviarTutor()}
              disabled={enviandoTutor || !inputMensagem.trim()}
              className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-all cursor-pointer shadow-sm shadow-indigo-600/30"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: TREINO & FLASHCARDS ESPAÇADOS (7.3 SIMULADOS) */}
      {/* ========================================================================= */}
      {activeTab === 'treino' && (
        <div className="space-y-6">
          {/* 7.3 Banner de Criação de Simulado Completo */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Simulado Personalizado (7.3)</span>
              </div>
              <h3 className="text-xl font-black tracking-tight">
                Criar Simulado com IA
              </h3>
              <p className="text-xs sm:text-sm text-purple-200 max-w-xl">
                Escolha os materiais ou todos, 10 a 30 questões objetivas e discursivas, tempo cronometrado e pesos pedagógicos nos tópicos em que você mais erra.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowSimuladoModal(true)}
              disabled={materiais.length === 0}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-white hover:bg-purple-50 text-purple-900 font-extrabold text-xs sm:text-sm shadow-lg shadow-purple-900/40 hover:scale-[1.02] transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Flame className="w-4 h-4 text-purple-600 fill-purple-600" />
              <span>Criar simulado</span>
            </button>
          </div>

          {/* Seletor de Material para Gerar Questões */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-indigo-600" />
                  <span>Simulado de Treino com IA</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Escolha um material para gerar 5 questões de múltipla escolha com 4 alternativas e gabarito comentado.
                </p>
              </div>

              {/* Botão de revisão espaçada simples */}
              {cardsDisciplina.length > 0 && (
                <button
                  onClick={handleIniciarRevisao}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Revisar Flashcards ({cardsParaRevisarHoje.length} pendentes hoje)</span>
                </button>
              )}
            </div>

            {/* Seleção do material e botão gerar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <div className="flex-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Selecione o Material Base:
                </label>
                <select
                  value={materialTreinoId}
                  onChange={(e) => setMaterialTreinoId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {materiais.length === 0 ? (
                    <option value="">Nenhum material disponível</option>
                  ) : (
                    materiais.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.titulo} {m.status !== 'Pronto' ? `(${m.status})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <button
                onClick={handleGerarQuestoesTreino}
                disabled={gerandoQuestoes || !materialTreinoId || materiais.length === 0}
                className="mt-5 sm:mt-5 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{gerandoQuestoes ? 'Gerando 5 Questões...' : 'Gerar 5 Questões'}</span>
              </button>
            </div>
          </div>

          {/* Lista de Questões Geradas */}
          {questoes.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Simulado da Disciplina (5 Questões)
                </h4>
                <span className="text-xs text-slate-500">
                  Respostas salvas no seu histórico. Questões incorretas viram flashcards automáticos!
                </span>
              </div>

              <div className="space-y-4">
                {questoes.map((q, idx) => {
                  const respondida = !!respostasVerificadas[q.id];
                  const respostaEscolhida = respostasUsuario[q.id];
                  const acertou = respostaEscolhida && respostaEscolhida.trim().startsWith(q.respostaCorreta[0]);

                  return (
                    <div
                      key={q.id}
                      className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          Questão {idx + 1} • {q.topico || 'Geral'}
                        </span>
                        {q.fonte && (
                          <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                            {q.fonte}
                          </span>
                        )}
                      </div>

                      <h5 className="font-bold text-sm text-slate-900 dark:text-white leading-relaxed">
                        {q.enunciado}
                      </h5>

                      {/* 4 Alternativas */}
                      <div className="grid grid-cols-1 gap-2 pt-1">
                        {q.alternativas?.map((alt, aIdx) => {
                          const isSelected = respostaEscolhida === alt;
                          const isGabarito = alt.startsWith(q.respostaCorreta[0]);

                          let btnClasses =
                            'p-3.5 rounded-2xl border text-xs sm:text-sm text-left transition-all flex items-center justify-between gap-3 cursor-pointer ';

                          if (!respondida) {
                            btnClasses +=
                              'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
                          } else if (isGabarito) {
                            btnClasses +=
                              'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-200 font-semibold';
                          } else if (isSelected && !acertou) {
                            btnClasses +=
                              'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-950 dark:text-rose-200';
                          } else {
                            btnClasses +=
                              'opacity-40 bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500';
                          }

                          return (
                            <button
                              key={aIdx}
                              disabled={respondida}
                              onClick={() => handleResponderQuestao(q, alt)}
                              className={btnClasses}
                            >
                              <span>{alt}</span>
                              {respondida && isGabarito && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                              {respondida && isSelected && !acertou && (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Comentário do Gabarito & Explicação */}
                      {respondida && (
                        <div
                          className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                            acertou
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
                              : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold">
                            {acertou ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                <span>Correto! Tópico dominado com sucesso.</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-4 h-4 text-rose-600" />
                                <span>Incorreto. Adicionado automaticamente aos Flashcards para você reforçar!</span>
                              </>
                            )}
                          </div>
                          <p className="leading-relaxed">
                            <strong>Gabarito:</strong> {q.respostaCorreta}
                          </p>
                          <p className="leading-relaxed">
                            <strong>Explicação:</strong> {q.explicacao} {q.fonte && `(${q.fonte})`}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Seção Flashcards para Revisar */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Flashcards para Revisar ({cardsDisciplina.length} no deck)</span>
                </h4>
                <p className="text-xs text-slate-500">
                  Repetição espaçada simples (Acertei / Errei): Errou, volta hoje. Acertou, volta em 3 dias, depois em 7 dias!
                </p>
              </div>

              {cardsDisciplina.length > 0 && (
                <button
                  onClick={handleIniciarRevisao}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <Flame className="w-4 h-4" />
                  <span>Revisar agora ({cardsParaRevisarHoje.length} para hoje)</span>
                </button>
              )}
            </div>

            {cardsDisciplina.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  Nenhum card criado ainda. Quando você errar uma questão no treino acima, ela virará um flashcard automático!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {cardsDisciplina.slice(0, 6).map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2 relative group"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
                      <span className="truncate max-w-[120px]">{c.topico}</span>
                      <div className="flex items-center gap-1.5">
                        <span>Fase {c.faseRevisao ?? 0}</span>
                        <button
                          type="button"
                          onClick={() => handleExcluirFlashcard(c.id, c.pergunta)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Mover flashcard para a lixeira"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-2">
                      {c.pergunta}
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 border-t border-slate-100 dark:border-slate-800 pt-1.5">
                      {c.resposta}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7.3 Histórico de Simulados da Disciplina */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  <span>Histórico de Simulados ({simuladosHistorico.length})</span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Consulte notas, tempo gasto, acertos por tópico e correções comentadas pelo Gemini.
                </p>
              </div>

              {simuladosHistorico.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSimuladoModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-bold text-xs hover:bg-purple-100 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo simulado</span>
                </button>
              )}
            </div>

            {loadingSimulados ? (
              <div className="h-24 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
            ) : simuladosHistorico.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  Nenhum simulado realizado ainda nesta disciplina. Clique em <strong>Criar simulado</strong> para testar seus conhecimentos!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {simuladosHistorico.map((sim) => {
                  const dataFormatada = new Date(sim.criadoEm || sim.data).toLocaleDateString('pt-BR');
                  const minutosGastos = Math.floor(sim.tempoGastoSegundos / 60);
                  const segundosGastos = sim.tempoGastoSegundos % 60;
                  const corNota =
                    sim.nota >= 7
                      ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                      : sim.nota >= 5
                      ? 'text-amber-700 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800'
                      : 'text-rose-700 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800';

                  return (
                    <div
                      key={sim.id}
                      className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`px-3 py-1.5 rounded-xl border text-sm font-black ${corNota}`}>
                            {sim.nota.toFixed(1)} / 10
                          </div>
                          <div>
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white block">
                              Simulado com {sim.quantidadeQuestoes} questões
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Realizado em {dataFormatada} • Tempo: {minutosGastos}m {segundosGastos}s
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSimuladoSelecionadoDetalhes(sim)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-colors cursor-pointer self-start sm:self-auto"
                        >
                          <FileText className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                          <span>Ver correção e gabarito</span>
                        </button>
                      </div>

                      {/* Acertos por Tópico */}
                      {sim.acertosPorTopico && Object.keys(sim.acertosPorTopico).length > 0 && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                          {Object.entries(sim.acertosPorTopico).map(([top, info]) => (
                            <div
                              key={top}
                              className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                            >
                              <span className="text-slate-600 dark:text-slate-400 truncate max-w-[150px]" title={top}>
                                {top}
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white text-[11px]">
                                {info.acertos}/{info.total} ({info.porcentagem}%)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: PROVAS */}
      {/* ========================================================================= */}
      {activeTab === 'provas' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Provas & Avaliações da Disciplina
              </h2>
              <p className="text-xs text-slate-500">
                Cadastre datas de provas e integre ao calendário acadêmico.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleGerarPlanoRevisao()}
                disabled={gerandoPlano}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer disabled:opacity-50"
                title="Usar o Gemini para montar um plano semanal até a prova a partir dos materiais e flashcards"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{gerandoPlano ? 'Montando plano semanal...' : 'Plano de revisão'}</span>
              </button>
              <button
                onClick={() => setShowNovaProvaModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Adicionar Prova</span>
              </button>
              {provas.length > 0 && (
                <button
                  onClick={() => setShowCalendarExportModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Google Calendar</span>
                </button>
              )}
            </div>
          </div>

          {provas.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400 flex items-center justify-center mx-auto">
                <Calendar className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Nenhuma data de avaliação agendada
                </h3>
                <p className="text-xs text-slate-500">
                  Cadastre as datas das avaliações (P1, P2, Exame) para não perder nenhum prazo.
                </p>
              </div>
              <button
                onClick={() => setShowNovaProvaModal(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Cadastrar Prova</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {provas.map((prova) => {
                const hoje = new Date();
                hoje.setHours(0, 0, 0, 0);
                const dataAlvo = new Date(prova.data + 'T00:00:00');
                const dias = Math.ceil((dataAlvo.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));

                return (
                  <div
                    key={prova.id}
                    className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 relative flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Data: {new Date(prova.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                        </span>
                        <button
                          onClick={() => handleExcluirProva(prova.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Excluir prova"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <h4 className="font-bold text-base text-slate-900 dark:text-white">
                        {prova.titulo}
                      </h4>

                      {prova.topicos && prova.topicos.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {prova.topicos.map((top, tIdx) => (
                            <span
                              key={tIdx}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400"
                            >
                              {top}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        {dias === 0
                          ? 'Prova hoje!'
                          : dias > 0
                          ? `Faltam ${dias} dias`
                          : `Ocorreu há ${Math.abs(dias)} dias`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: UPLOAD DE MATERIAL (PDF ATÉ 20 MB, DRAG & DROP, PROGRESSO) */}
      {/* ========================================================================= */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Subir Material da Disciplina
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    PDF de até 20 MB processado com Gemini Flash
                  </p>
                </div>
              </div>
              <button
                onClick={() => !processandoLeitor && setShowUploadModal(false)}
                disabled={processandoLeitor}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleProcessarMaterial} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Título do Material *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aula 01 - Introdução e Fundamentos"
                  value={uploadTitulo}
                  onChange={(e) => setUploadTitulo(e.target.value)}
                  disabled={processandoLeitor}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Drag and Drop Zone para PDF até 20 MB */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Arquivo PDF (máximo 20 MB)
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDropFile}
                  className={`p-6 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                    isDragging
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40'
                      : uploadFile
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-800/40'
                  }`}
                >
                  <input
                    type="file"
                    id="file-upload-input"
                    accept="application/pdf"
                    onChange={handleSelectFileInput}
                    disabled={processandoLeitor}
                    className="hidden"
                  />
                  <label htmlFor="file-upload-input" className="cursor-pointer space-y-2 block">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                      {uploadFile ? <FileCheck className="w-6 h-6 text-emerald-600" /> : <FileUp className="w-6 h-6" />}
                    </div>
                    {uploadFile ? (
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-xs mx-auto">
                          {uploadFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB • Clique para trocar
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Arraste e solte seu PDF aqui ou clique para selecionar
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Arquivos em formato PDF de até 20 MB
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Barra de Progresso durante upload/processamento */}
              {processandoLeitor && (
                <div className="space-y-2 p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    <span>{leitorStatusMsg || 'Processando com Gemini Flash...'}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-indigo-200 dark:bg-indigo-900 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Erro */}
              {leitorError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{leitorError}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  disabled={processandoLeitor}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processandoLeitor || !uploadTitulo.trim() || (!uploadFile && !uploadTextoManual.trim())}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                >
                  {processandoLeitor ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>{processandoLeitor ? 'Processando...' : 'Processar Material'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: INSPEÇÃO DE CITAÇÃO [Material, p. X] NO TUTOR */}
      {/* ========================================================================= */}
      {citacaoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {citacaoModal.titulo} • Página {citacaoModal.pagina}
                </h4>
              </div>
              <button
                onClick={() => setCitacaoModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed font-mono">
              {citacaoModal.texto}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setCitacaoModal(null)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
              >
                Fechar Inspeção
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: REVISÃO ESPAÇADA SIMPLES (ACERTEI / ERREI) */}
      {/* ========================================================================= */}
      {revisaoModalAberta && cardsParaRevisarHoje.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
                  <Flame className="w-4 h-4 fill-amber-500" />
                  <span>Card {cardRevisaoIdx + 1} de {cardsParaRevisarHoje.length}</span>
                </span>
                <span className="text-xs font-black text-purple-600 dark:text-purple-400 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800">
                  <Zap className="w-3.5 h-3.5 fill-purple-600 dark:fill-purple-400" />
                  <span>{stats?.xp || 0} XP</span>
                </span>
                {ultimoXpGanho && (
                  <span className="text-xs font-black text-emerald-500 dark:text-emerald-400 animate-bounce">
                    {ultimoXpGanho}
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setRevisaoModalAberta(false);
                  setAvisoNivelSubiu(null);
                  setUltimoXpGanho(null);
                }}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Aviso de Evolução de Nível */}
            {avisoNivelSubiu && (
              <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-2 animate-in zoom-in-95">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{avisoNivelSubiu}</span>
              </div>
            )}

            {/* Cartão com Frente e Verso */}
            <div
              onClick={() => setRevisaoCardVirado(!revisaoCardVirado)}
              className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 min-h-[200px] flex flex-col justify-between cursor-pointer transition-all hover:border-purple-400"
            >
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">
                  {cardsParaRevisarHoje[cardRevisaoIdx]?.topico || 'Tópico'} • {revisaoCardVirado ? 'Verso (Resposta)' : 'Frente (Pergunta)'}
                </span>
                <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                  {cardsParaRevisarHoje[cardRevisaoIdx]?.pergunta}
                </p>
              </div>

              {revisaoCardVirado ? (
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1 text-xs sm:text-sm text-purple-700 dark:text-purple-300 leading-relaxed whitespace-pre-wrap">
                  <div>{cardsParaRevisarHoje[cardRevisaoIdx]?.resposta}</div>
                  {cardsParaRevisarHoje[cardRevisaoIdx]?.explicacao && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                      💡 {cardsParaRevisarHoje[cardRevisaoIdx]?.explicacao}
                    </div>
                  )}
                  {cardsParaRevisarHoje[cardRevisaoIdx]?.origem && (
                    <div className="text-[10px] text-slate-400 pt-0.5">
                      📖 Fonte: {cardsParaRevisarHoje[cardRevisaoIdx]?.origem}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 text-[11px] text-slate-400 text-center italic">
                  Clique no card para virar e ver a resposta
                </div>
              )}
            </div>

            {/* Botões Errei / Difícil / Fácil com XP */}
            {revisaoCardVirado ? (
              <div className="space-y-2">
                <div className="text-center text-[11px] text-slate-500 font-medium">
                  Como foi a sua recordação? Avalie para avançar no SM-2 e ganhar XP:
                </div>
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    onClick={() => handleAvaliarCardRevisao('errei')}
                    className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-all text-center cursor-pointer flex flex-col items-center justify-center"
                  >
                    <div className="font-extrabold text-xs">Errei</div>
                    <div className="text-[10px] text-rose-500 mt-0.5 font-semibold">1 dia • +15 XP</div>
                  </button>

                  <button
                    onClick={() => handleAvaliarCardRevisao('dificil')}
                    className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-all text-center cursor-pointer flex flex-col items-center justify-center"
                  >
                    <div className="font-extrabold text-xs">Difícil</div>
                    <div className="text-[10px] text-amber-500 mt-0.5 font-semibold">3 dias • +25 XP</div>
                  </button>

                  <button
                    onClick={() => handleAvaliarCardRevisao('facil')}
                    className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-all text-center cursor-pointer flex flex-col items-center justify-center"
                  >
                    <div className="font-extrabold text-xs">Fácil</div>
                    <div className="text-[10px] text-emerald-500 mt-0.5 font-semibold">7 dias • +25 XP</div>
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setRevisaoCardVirado(true)}
                className="w-full py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition-all cursor-pointer"
              >
                Virar Card e Ver Resposta
              </button>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: NOVA PROVA */}
      {/* ========================================================================= */}
      {showNovaProvaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Cadastrar Data de Prova
              </h3>
              <button
                onClick={() => setShowNovaProvaModal(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarProva} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Título da Prova *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: P1 - Primeira Avaliação"
                  value={novaProvaTitulo}
                  onChange={(e) => setNovaProvaTitulo(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Data da Avaliação *
                </label>
                <input
                  type="date"
                  required
                  value={novaProvaData}
                  onChange={(e) => setNovaProvaData(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tópicos Cobrados (separados por vírgula)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Derivadas, Integrais, Teorema Fundamental"
                  value={novaProvaTopicos}
                  onChange={(e) => setNovaProvaTopicos(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowNovaProvaModal(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvandoProva}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  {salvandoProva ? 'Salvando...' : 'Salvar Prova'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: GOOGLE CALENDAR EXPORT */}
      {/* ========================================================================= */}
      {showCalendarExportModal && (
        <ExportGoogleCalendarModal
          provas={provas}
          onClose={() => setShowCalendarExportModal(false)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: PLANO DE REVISÃO SEMANAL ATÉ A PROVA (GEMINI) */}
      {/* ========================================================================= */}
      {planoEstudo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 font-bold text-xs border border-purple-200 dark:border-purple-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Plano de Revisão Semanal com Gemini</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white pt-1">
                  {planoEstudo.titulo || `Plano Semanal: ${disciplina.nome}`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
                  {planoEstudo.resumo}
                </p>
              </div>

              <button
                onClick={() => setPlanoEstudo(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Metas e Estimativa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 text-xs">
              <div>
                <span className="font-bold text-purple-900 dark:text-purple-200 block mb-0.5">
                  Meta Central da Semana
                </span>
                <p className="text-purple-800 dark:text-purple-300">
                  {planoEstudo.metaSemanal || 'Cobrir os tópicos centrais e revisar todos os flashcards pendentes.'}
                </p>
              </div>
              <div>
                <span className="font-bold text-purple-900 dark:text-purple-200 block mb-0.5">
                  Carga Horária Estimada
                </span>
                <p className="text-purple-800 dark:text-purple-300">
                  {planoEstudo.totalHorasEstimadas || 'Aproximadamente 1h por dia com pausas ativas'}
                </p>
              </div>
            </div>

            {/* Distribuição por Dia da Semana */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-600" />
                <span>Cronograma Dia a Dia até a Prova</span>
              </h4>

              <div className="space-y-3">
                {planoEstudo.semana?.map((diaItem, dIdx) => (
                  <div
                    key={dIdx}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950">
                          {diaItem.dia}
                        </span>
                        {diaItem.focoPrincipal && (
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            • {diaItem.focoPrincipal}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {diaItem.tarefas?.length || 0} tarefas
                      </span>
                    </div>

                    {diaItem.tarefas && diaItem.tarefas.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {diaItem.tarefas.map((tar, tIdx) => (
                          <div
                            key={tIdx}
                            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="space-y-0.5">
                              <span className="font-semibold text-slate-900 dark:text-white block">
                                {tar.acao}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Tópico: {tar.topico}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                                {tar.duracaoEstimada}
                              </span>
                              {tar.prioridade === 'alta' && (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">
                                  Prioritária
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Dicas Pedagógicas */}
            {planoEstudo.dicas && planoEstudo.dicas.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs space-y-2">
                <span className="font-bold text-amber-900 dark:text-amber-200 block">
                  💡 Recomendações Pedagógicas do Gemini
                </span>
                <ul className="space-y-1 list-disc list-inside text-amber-800 dark:text-amber-300 leading-relaxed">
                  {planoEstudo.dicas.map((dica, idx) => (
                    <li key={idx}>{dica}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setPlanoEstudo(null)}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                Concluir e Salvar Plano
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7.2 MODAL: MAPA MENTAL DA DISCIPLINA UNIFICADO */}
      {showMapaDisciplinaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    Mapa Mental da Disciplina: {disciplina.nome}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Visão unificada conectando os mapas mentais e tópicos de todos os materiais
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMapaDisciplinaModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <MindMapViewer
                mapa={mapaMentalDisciplinaCompleto}
                titulo={`Disciplina_${disciplina.nome}`}
              />
            </div>
          </div>
        </div>
      )}

      {/* 7.3 MODAL: CRIAR E EXECUTAR SIMULADO */}
      {showSimuladoModal && (
        <SimuladoModal
          disciplina={disciplina}
          materiais={materiais}
          onClose={() => setShowSimuladoModal(false)}
          onSimuladoConcluido={() => {
            carregarSimulados();
          }}
        />
      )}

      {/* 7.3 MODAL: DETALHES E CORREÇÃO DO SIMULADO HISTÓRICO */}
      {simuladoSelecionadoDetalhes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                    Correção de Simulado
                  </span>
                  <span className="text-xs text-slate-400">• {new Date(simuladoSelecionadoDetalhes.criadoEm || simuladoSelecionadoDetalhes.data).toLocaleDateString('pt-BR')}</span>
                </div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white mt-0.5">
                  Nota {simuladoSelecionadoDetalhes.nota.toFixed(1)} / 10 • {simuladoSelecionadoDetalhes.quantidadeQuestoes} questões
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSimuladoSelecionadoDetalhes(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {simuladoSelecionadoDetalhes.questoes?.map((q, qIdx) => (
                <div
                  key={q.id || qIdx}
                  className={`p-5 rounded-2xl border space-y-3 ${
                    q.acertou
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 dark:text-slate-300">
                      Questão {qIdx + 1} • {q.topico || 'Geral'} {q.paginaOrigem ? `[p. ${q.paginaOrigem}]` : ''}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                      q.acertou ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300' : 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300'
                    }`}>
                      {q.tipo === 'discursiva' ? `Nota: ${(q.notaDiscursiva ?? 0)}/10` : q.acertou ? 'Correto' : 'Incorreto'}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                    {q.enunciado}
                  </p>

                  <div className="text-xs space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                    <p className="text-slate-600 dark:text-slate-400">
                      <strong>Sua resposta:</strong> {q.respostaAluno || '(Em branco)'}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>Gabarito / Resposta esperada:</strong> {q.respostaCorreta}
                    </p>
                    {q.explicacao && (
                      <p className="text-slate-600 dark:text-slate-400 italic pt-1">
                        💡 <strong>Explicação:</strong> {q.explicacao}
                      </p>
                    )}
                    {q.feedbackDiscursiva && (
                      <p className="text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 p-2.5 rounded-xl border border-purple-200 dark:border-purple-800 text-xs mt-2">
                        🤖 <strong>Comentário pedagógico do Gemini:</strong> {q.feedbackDiscursiva}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
