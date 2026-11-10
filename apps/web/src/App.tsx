import { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  GraduationCap, 
  Layers, 
  Plus, 
  Sparkles, 
  ChevronRight, 
  ChevronLeft,
  Trash2, 
  X,
  ArrowLeft,
  BookMarked,
  Code,
  FileText,
  Table as TableIcon,
  LayoutGrid,
  Filter,
  CheckCircle2,
  CalendarDays,
  FolderOpen,
  FolderArchive,
  Download,
  Edit3,
  Check,
  Flame,
  Award,
  AlertCircle,
  Pencil,
  Paperclip,
  Brain,
  RotateCw,
  CheckCircle,
  HelpCircle,
  Play
} from 'lucide-react';

interface KnowledgeSource {
  id: string;
  name: string;
  type: 'degree' | 'course' | 'workshop';
  providerOrPlatform?: string | null;
  code?: string | null;
  status: 'active' | 'completed' | 'paused' | 'planned';
  currentPeriod?: string | null;
  totalCredits?: number | null;
  completedCredits?: number | null;
  estimatedHours?: number | null;
  completedHours?: number | null;
}

interface Subject {
  id: string;
  sourceId: string;
  name: string;
  code?: string | null;
  instructor?: string | null;
  credits?: number | null;
  period?: string | null;
  status: 'active' | 'completed' | 'failed' | 'planned';
  colorToken?: string | null;
  currentGrade?: number | null;
  minPassingGrade?: number;
}

interface Deliverable {
  id: string;
  subjectId: string;
  title: string;
  type: 'assignment' | 'project' | 'exam_midterm' | 'exam_final' | 'workshop_lab';
  weightPercentage: number;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'submitted' | 'graded';
  maxGrade: number;
  obtainedGrade?: number | null;
}

interface ClassSession {
  id: string;
  subjectId: string;
  sessionNumber: number;
  title: string;
  date: string;
  summary?: string | null;
  notesMarkdown?: string;
}

interface ClassResource {
  id: string;
  name: string;
  url: string;
  type: 'pdf' | 'zip' | 'link' | 'code' | 'doc';
  size?: string;
}

interface Flashcard {
  id: string;
  classId: string;
  question: string;
  answer: string;
  masteryLevel: number;
  lastReviewedAt?: string | null;
}

export function App() {
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  
  // Vistas de navegación principales
  // 'hub' | 'carrera-dashboard' | 'materia-dashboard' | 'zen-editor' | 'calendario' | 'estudio'
  const [currentView, setCurrentView] = useState<'hub' | 'carrera-dashboard' | 'materia-dashboard' | 'zen-editor' | 'calendario' | 'estudio'>('hub');
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);

  // Estados de Flashcards Globales y Modo Estudio
  const [allFlashcards, setAllFlashcards] = useState<Flashcard[]>([]);
  const [allClasses, setAllClasses] = useState<ClassSession[]>([]);
  const [studyFilterType, setStudyFilterType] = useState<'all' | 'degree' | 'course' | 'workshop'>('all');
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [activeDeckTitle, setActiveDeckTitle] = useState('');
  const [activeDeckSubject, setActiveDeckSubject] = useState('');
  const [activeDeckCards, setActiveDeckCards] = useState<Flashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Estados de datos contextuales
  const [calSourceFilter, setCalSourceFilter] = useState<'all' | 'degree' | 'course' | 'workshop'>('all');
  const [subjectClasses, setSubjectClasses] = useState<ClassSession[]>([]);
  const [subjectDeliverables, setSubjectDeliverables] = useState<Deliverable[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassSession | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeDrawerClass, setActiveDrawerClass] = useState<ClassSession | null>(null);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [zenNotes, setZenNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Filtros
  const [typeFilter, setTypeFilter] = useState<'all' | 'degree' | 'course' | 'workshop'>('all');
  const [cuatriFilter, setCuatriFilter] = useState<number | 'all'>(2); // Por defecto el cuatrimestre activo (Cuatri 2)
  const [mallaDisplayMode, setMallaDisplayMode] = useState<'table' | 'gallery'>('table');
  const [showAllMateriasModal, setShowAllMateriasModal] = useState(false);
  const [_loading, setLoading] = useState(true);

  // Modales
  const [showNewSourceModal, setShowNewSourceModal] = useState(false);
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceType, setNewSourceType] = useState<'degree' | 'course' | 'workshop'>('course');
  const [newSourceProvider, setNewSourceProvider] = useState('');
  const [newSourceCredits, setNewSourceCredits] = useState<number | ''>(120);
  const [newSourceHours, setNewSourceHours] = useState<number | ''>(30);

  // Modal / Form para Crear Nueva Flashcard
  const [showNewFlashcardModal, setShowNewFlashcardModal] = useState(false);
  const [newFcQuestion, setNewFcQuestion] = useState('');
  const [newFcAnswer, setNewFcAnswer] = useState('');
  const [creatingFlashcard, setCreatingFlashcard] = useState(false);

  // Modal / Form para Agendar Nuevo Entregable (Carrera & Calendario)
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleSubjectId, setScheduleSubjectId] = useState('');
  const [scheduleTitle, setScheduleTitle] = useState('');
  const [scheduleType, setScheduleType] = useState<'project' | 'exam_midterm' | 'exam_final' | 'assignment'>('project');
  const [scheduleDate, setScheduleDate] = useState('2026-11-20');
  const [scheduleTime, setScheduleTime] = useState('23:59');
  const [scheduleWeight, setScheduleWeight] = useState<number>(10);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [schedulingDeliverable, setSchedulingDeliverable] = useState(false);

  // Modal / Form para Crear / Editar Materia
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjInstructor, setSubjInstructor] = useState('');
  const [subjCredits, setSubjCredits] = useState<number>(3);
  const [subjPeriod, setSubjPeriod] = useState('Cuatrimestre 2');
  const [subjStatus, setSubjStatus] = useState<'active' | 'completed' | 'planned' | 'failed'>('active');
  const [subjGrade, setSubjGrade] = useState<number | ''>('');
  const [savingSubject, setSavingSubject] = useState(false);

  // Modal / Form para Crear / Editar Clase (con gestión de recursos)
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassSession | null>(null);
  const [classTitle, setClassTitle] = useState('');
  const [classDate, setClassDate] = useState('2026-11-15');
  const [classSummary, setClassSummary] = useState('');
  const [classResources, setClassResources] = useState<ClassResource[]>([]);
  const [newResName, setNewResName] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [newResType, setNewResType] = useState<'pdf' | 'zip' | 'link' | 'code' | 'doc'>('pdf');
  const [newResSize, setNewResSize] = useState('');
  const [savingClass, setSavingClass] = useState(false);

  // Modal / Form para Editar Entregable
  const [editingDeliverable, setEditingDeliverable] = useState<Deliverable | null>(null);

  // Modal / Form para Agregar Recurso a la Materia / Clase Directo
  const [showAddResourceModal, setShowAddResourceModal] = useState(false);
  const [targetResourceClass, setTargetResourceClass] = useState<ClassSession | null>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setLoading(true);
    try {
      const [srcRes, subRes, delRes, fcRes, clsRes] = await Promise.all([
        fetch('/api/v1/sources').then(r => r.ok ? r.json() : []),
        fetch('/api/v1/subjects').then(r => r.ok ? r.json() : []),
        fetch('/api/v1/deliverables').then(r => r.ok ? r.json() : []),
        fetch('/api/v1/flashcards').then(r => r.ok ? r.json() : []),
        fetch('/api/v1/classes').then(r => r.ok ? r.json() : []),
      ]);
      setSources(Array.isArray(srcRes) ? srcRes : []);
      setSubjects(Array.isArray(subRes) ? subRes : []);
      setDeliverables(Array.isArray(delRes) ? delRes : []);
      setAllFlashcards(Array.isArray(fcRes) ? fcRes : []);
      setAllClasses(Array.isArray(clsRes) ? clsRes : []);
    } catch (err) {
      console.error('Error cargando datos de la API:', err);
      setSources([]);
      setSubjects([]);
      setDeliverables([]);
      setAllFlashcards([]);
      setAllClasses([]);
    } finally {
      setLoading(false);
    }
  }

  const activeDegree = sources.find(s => s.type === 'degree');
  const filteredSources = typeFilter === 'all' ? sources : sources.filter(s => s.type === typeFilter);

  // Navegar al Dashboard de la Carrera
  function openDegreeDashboard() {
    setCurrentView('carrera-dashboard');
    setSelectedSubject(null);
  }

  // Navegar al Dashboard de cualquier Fuente (Carrera, Curso o Taller)
  async function openSourceDashboard(source: KnowledgeSource) {
    if (source.type === 'degree') {
      openDegreeDashboard();
      return;
    }

    // Para Cursos y Talleres: Buscar sus módulos/temas
    const sourceSubs = subjects.filter(s => s.sourceId === source.id);
    if (sourceSubs.length > 0) {
      openSubjectDashboard(sourceSubs[0]);
    } else {
      alert(`El curso/taller "${source.name}" está activo y listo.`);
    }
  }

  // Navegar al Dashboard de Materia Individual
  async function openSubjectDashboard(subject: Subject) {
    setSelectedSubject(subject);
    setCurrentView('materia-dashboard');
    try {
      const [clsRes, delRes] = await Promise.all([
        fetch(`/api/v1/classes?subjectId=${subject.id}`).then(r => r.ok ? r.json() : []),
        fetch(`/api/v1/deliverables?subjectId=${subject.id}`).then(r => r.ok ? r.json() : []),
      ]);
      setSubjectClasses(Array.isArray(clsRes) ? clsRes : []);
      setSubjectDeliverables(Array.isArray(delRes) ? delRes : []);
    } catch (err) {
      console.error('Error cargando datos de la materia:', err);
    }
  }

  // Abrir Drawer lateral de Clase
  function openClassDrawer(cls: ClassSession) {
    setActiveDrawerClass(cls);
    setDrawerOpen(true);
  }

  // Cerrar Drawer lateral
  function closeClassDrawer() {
    setDrawerOpen(false);
  }

  // Abrir Pantalla Completa de Editor Zen de Notas (Stitch e8e98fb147cc4fcb8083efb3666243eb)
  async function openZenEditor(cls: ClassSession) {
    setSelectedClass(cls);
    setActiveDrawerClass(cls);
    setZenNotes(cls.notesMarkdown || '');
    setCurrentView('zen-editor');
    try {
      const fcRes = await fetch(`/api/v1/flashcards?classId=${cls.id}`).then(r => r.ok ? r.json() : []);
      setFlashcards(Array.isArray(fcRes) ? fcRes : []);
    } catch (err) {
      console.error('Error cargando flashcards:', err);
    }
  }

  // Guardar apuntes Zen
  async function saveZenNotes() {
    if (!selectedClass) return;
    setSavingNotes(true);
    try {
      await fetch(`/api/v1/classes/${selectedClass.id}/notes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notesMarkdown: zenNotes }),
      });
      setSelectedClass(prev => prev ? { ...prev, notesMarkdown: zenNotes } : null);
    } finally {
      setSavingNotes(false);
    }
  }

  // Crear Nueva Flashcard
  async function handleCreateFlashcard(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass || !newFcQuestion.trim() || !newFcAnswer.trim()) return;

    setCreatingFlashcard(true);
    try {
      const res = await fetch('/api/v1/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClass.id,
          question: newFcQuestion.trim(),
          answer: newFcAnswer.trim(),
        }),
      });

      if (res.ok) {
        const created = await res.json();
        setFlashcards(prev => [created, ...prev]);
        setAllFlashcards(prev => [created, ...prev]);
        setNewFcQuestion('');
        setNewFcAnswer('');
        setShowNewFlashcardModal(false);
      }
    } catch (err) {
      console.error('Error creando flashcard:', err);
    } finally {
      setCreatingFlashcard(false);
    }
  }

  // Abrir Modal de Estudio Interactivo para un Mazo
  function startDeckStudy(deckTitle: string, subjectName: string, cards: Flashcard[]) {
    if (!cards || cards.length === 0) return;
    setActiveDeckTitle(deckTitle);
    setActiveDeckSubject(subjectName);
    setActiveDeckCards(cards);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setStudyModalOpen(true);
  }

  // Calificar tarjeta y avanzar
  async function handleGradeCard(masteryLevel: number) {
    const currentCard = activeDeckCards[currentCardIndex];
    if (!currentCard) return;

    try {
      await fetch(`/api/v1/flashcards/${currentCard.id}/mastery`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masteryLevel }),
      });

      // Actualizar estado local
      const updatedCard = { ...currentCard, masteryLevel, lastReviewedAt: new Date().toISOString().split('T')[0] };
      setActiveDeckCards(prev => prev.map((c, i) => i === currentCardIndex ? updatedCard : c));
      setAllFlashcards(prev => prev.map(c => c.id === currentCard.id ? updatedCard : c));
      setFlashcards(prev => prev.map(c => c.id === currentCard.id ? updatedCard : c));
    } catch (err) {
      console.error('Error actualizando maestría de la flashcard:', err);
    }

    // Siguiente tarjeta
    if (currentCardIndex + 1 < activeDeckCards.length) {
      setCurrentCardIndex(prev => prev + 1);
      setIsFlipped(false);
    } else {
      setIsFlipped(false);
    }
  }

  // Abrir Modal de Agendar Entregable
  function openScheduleDeliverableModal(defaultSubjectId?: string) {
    const careerSubjects = subjects.filter(s => !activeDegree || s.sourceId === activeDegree.id);
    const initialSubject = defaultSubjectId || (careerSubjects.length > 0 ? careerSubjects[0].id : '');
    setEditingDeliverable(null);
    setScheduleSubjectId(initialSubject);
    setScheduleTitle('');
    setScheduleType('project');
    setScheduleDate('2026-11-20');
    setScheduleTime('23:59');
    setScheduleWeight(10);
    setScheduleError(null);
    setShowScheduleModal(true);
  }

  // Agendar / Editar Entregable (POST / PUT /api/v1/deliverables)
  async function handleScheduleDeliverable(e: React.FormEvent) {
    e.preventDefault();
    if (!scheduleSubjectId || !scheduleTitle.trim() || !scheduleDate) {
      setScheduleError('Por favor completa todos los campos requeridos.');
      return;
    }

    setSchedulingDeliverable(true);
    setScheduleError(null);
    try {
      const fullDueDate = `${scheduleDate} ${scheduleTime || '23:59'}`;
      const payload: any = {
        subjectId: scheduleSubjectId,
        title: scheduleTitle.trim(),
        type: scheduleType,
        weightPercentage: Number(scheduleWeight) || 0,
        dueDate: fullDueDate,
      };

      let res: Response;
      if (editingDeliverable) {
        res = await fetch(`/api/v1/deliverables/${editingDeliverable.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/v1/deliverables', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            status: 'pending',
            maxGrade: 100,
          }),
        });
      }

      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.detail || errJson?.title || 'No se pudo guardar el entregable.');
      }

      setShowScheduleModal(false);
      setEditingDeliverable(null);
      await loadAllData();
      if (selectedSubject) {
        const delRes = await fetch(`/api/v1/deliverables?subjectId=${selectedSubject.id}`).then(r => r.ok ? r.json() : []);
        setSubjectDeliverables(Array.isArray(delRes) ? delRes : []);
      }
    } catch (err: any) {
      console.error('Error agendando entregable:', err);
      setScheduleError(err.message || 'Error al agendar el entregable.');
    } finally {
      setSchedulingDeliverable(false);
    }
  }

  // Funciones de apertura de modal para Materia (Crear / Editar)
  function openCreateSubjectModal() {
    setEditingSubject(null);
    setSubjName('');
    setSubjCode('');
    setSubjInstructor('');
    setSubjCredits(3);
    setSubjPeriod(`Cuatrimestre ${cuatriFilter === 'all' ? 2 : cuatriFilter}`);
    setSubjStatus('active');
    setSubjGrade('');
    setShowSubjectModal(true);
  }

  function openEditSubjectModal(sub: Subject, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setEditingSubject(sub);
    setSubjName(sub.name);
    setSubjCode(sub.code || '');
    setSubjInstructor(sub.instructor || '');
    setSubjCredits(sub.credits || 3);
    setSubjPeriod(sub.period || 'Cuatrimestre 2');
    setSubjStatus(sub.status);
    setSubjGrade(sub.currentGrade != null ? sub.currentGrade : '');
    setShowSubjectModal(true);
  }

  async function handleSaveSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!subjName.trim()) return;

    setSavingSubject(true);
    try {
      const payload: any = {
        name: subjName.trim(),
        code: subjCode.trim() || null,
        instructor: subjInstructor.trim() || null,
        credits: Number(subjCredits) || 3,
        period: subjPeriod.trim() || 'Cuatrimestre 2',
        status: subjStatus,
        currentGrade: subjGrade !== '' ? Number(subjGrade) : null,
      };

      if (editingSubject) {
        await fetch(`/api/v1/subjects/${editingSubject.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (selectedSubject?.id === editingSubject.id) {
          setSelectedSubject(prev => prev ? { ...prev, ...payload } : null);
        }
      } else {
        const sourceId = activeDegree?.id || 'deg-software-eng';
        await fetch('/api/v1/subjects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, sourceId }),
        });
      }

      setShowSubjectModal(false);
      await loadAllData();
    } catch (err) {
      console.error('Error guardando materia:', err);
    } finally {
      setSavingSubject(false);
    }
  }

  async function handleDeleteSubject(subId: string, subName: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    if (!confirm(`¿Seguro que deseas eliminar la materia "${subName}" y todos sus recursos, clases y entregables asociados?`)) return;

    try {
      await fetch(`/api/v1/subjects/${subId}`, { method: 'DELETE' });
      await loadAllData();
      if (selectedSubject?.id === subId) {
        openDegreeDashboard();
      }
    } catch (err) {
      console.error('Error eliminando materia:', err);
    }
  }

  // Funciones de apertura de modal para Clases (Crear / Editar / Recursos)
  function parseResources(summary?: string | null): ClassResource[] {
    if (!summary) return [];
    try {
      if (summary.startsWith('RESOURCES_JSON:')) {
        const afterPrefix = summary.substring('RESOURCES_JSON:'.length);
        const jsonPart = afterPrefix.split(' || NOTE:')[0];
        return JSON.parse(jsonPart);
      }
    } catch {
      // Ignorar error de parsing
    }
    return [];
  }

  function serializeResources(resources: ClassResource[], customNote?: string): string {
    const jsonStr = JSON.stringify(resources);
    if (customNote) {
      return `RESOURCES_JSON:${jsonStr} || NOTE:${customNote}`;
    }
    return `RESOURCES_JSON:${jsonStr}`;
  }

  function openCreateClassModal() {
    setEditingClass(null);
    setClassTitle('');
    setClassDate(new Date().toISOString().split('T')[0]);
    setClassSummary('');
    setClassResources([]);
    setNewResName('');
    setNewResUrl('');
    setNewResType('pdf');
    setNewResSize('');
    setShowClassModal(true);
  }

  function openEditClassModal(cls: ClassSession, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setEditingClass(cls);
    setClassTitle(cls.title);
    setClassDate(cls.date || new Date().toISOString().split('T')[0]);
    setClassSummary(cls.summary || '');
    setClassResources(parseResources(cls.summary));
    setNewResName('');
    setNewResUrl('');
    setNewResType('pdf');
    setNewResSize('');
    setShowClassModal(true);
  }

  async function handleSaveClass(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSubject || !classTitle.trim()) return;

    setSavingClass(true);
    try {
      const summaryWithResources = serializeResources(classResources, classSummary.split('|| NOTE:')[1]?.trim() || classSummary);
      const payload: any = {
        title: classTitle.trim(),
        date: classDate,
        summary: summaryWithResources,
      };

      if (editingClass) {
        await fetch(`/api/v1/classes/${editingClass.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch('/api/v1/classes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            subjectId: selectedSubject.id,
            notesMarkdown: `# ${classTitle.trim()}\n\n## Resumen de la Sesión\nNotas y puntos clave de la clase.\n`,
          }),
        });
      }

      setShowClassModal(false);
      // Recargar clases de la materia activa
      const clsRes = await fetch(`/api/v1/classes?subjectId=${selectedSubject.id}`).then(r => r.ok ? r.json() : []);
      const updatedClasses: ClassSession[] = Array.isArray(clsRes) ? clsRes : [];
      setSubjectClasses(updatedClasses);
      if (activeDrawerClass) {
        const found = updatedClasses.find(c => c.id === activeDrawerClass.id);
        if (found) setActiveDrawerClass(found);
      }
    } catch (err) {
      console.error('Error guardando clase:', err);
    } finally {
      setSavingClass(false);
    }
  }

  async function handleDeleteClass(clsId: string, clsTitle: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    if (!selectedSubject) return;
    if (!confirm(`¿Seguro que deseas eliminar la clase "${clsTitle}"?`)) return;

    try {
      await fetch(`/api/v1/classes/${clsId}`, { method: 'DELETE' });
      if (activeDrawerClass?.id === clsId) {
        closeClassDrawer();
      }
      const clsRes = await fetch(`/api/v1/classes?subjectId=${selectedSubject.id}`).then(r => r.ok ? r.json() : []);
      setSubjectClasses(Array.isArray(clsRes) ? clsRes : []);
    } catch (err) {
      console.error('Error eliminando clase:', err);
    }
  }

  // Funciones de Gestión de Entregables (Editar / Eliminar)
  function openEditDeliverableModal(del: Deliverable, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    setEditingDeliverable(del);
    setScheduleSubjectId(del.subjectId);
    setScheduleTitle(del.title);
    setScheduleType(del.type as any);
    const [datePart, timePart] = del.dueDate.split(' ');
    setScheduleDate(datePart || '2026-11-20');
    setScheduleTime(timePart || '23:59');
    setScheduleWeight(del.weightPercentage || 0);
    setScheduleError(null);
    setShowScheduleModal(true);
  }

  async function handleDeleteDeliverable(delId: string, delTitle: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    if (!confirm(`¿Seguro que deseas eliminar el entregable "${delTitle}"?`)) return;

    try {
      await fetch(`/api/v1/deliverables/${delId}`, { method: 'DELETE' });
      await loadAllData();
      if (selectedSubject) {
        const delRes = await fetch(`/api/v1/deliverables?subjectId=${selectedSubject.id}`).then(r => r.ok ? r.json() : []);
        setSubjectDeliverables(Array.isArray(delRes) ? delRes : []);
      }
    } catch (err) {
      console.error('Error eliminando entregable:', err);
    }
  }

  // Funciones de Recursos (Agregar rápido a una clase)
  function handleAddResourceItem() {
    if (!newResName.trim()) return;
    const newRes: ClassResource = {
      id: `res-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newResName.trim(),
      url: newResUrl.trim() || '#',
      type: newResType,
      size: newResSize.trim() || (newResType === 'pdf' ? '1.8 MB' : newResType === 'zip' ? '350 KB' : 'Enlace web'),
    };
    setClassResources(prev => [...prev, newRes]);
    setNewResName('');
    setNewResUrl('');
    setNewResSize('');
  }

  function handleRemoveResourceItem(resId: string) {
    setClassResources(prev => prev.filter(r => r.id !== resId));
  }

  // Modal rápido para agregar recursos a una clase desde el Drawer
  function openAddResourceToClassModal(cls: ClassSession) {
    setTargetResourceClass(cls);
    setClassResources(parseResources(cls.summary));
    setNewResName('');
    setNewResUrl('');
    setNewResType('pdf');
    setNewResSize('');
    setShowAddResourceModal(true);
  }

  async function handleSaveQuickResources(e: React.FormEvent) {
    e.preventDefault();
    if (!targetResourceClass || !selectedSubject) return;

    try {
      const summaryWithResources = serializeResources(classResources, targetResourceClass.summary?.split('|| NOTE:')[1]?.trim() || targetResourceClass.summary || '');
      await fetch(`/api/v1/classes/${targetResourceClass.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summary: summaryWithResources }),
      });
      setShowAddResourceModal(false);
      const clsRes = await fetch(`/api/v1/classes?subjectId=${selectedSubject.id}`).then(r => r.ok ? r.json() : []);
      const updatedClasses: ClassSession[] = Array.isArray(clsRes) ? clsRes : [];
      setSubjectClasses(updatedClasses);
      const found = updatedClasses.find(c => c.id === targetResourceClass.id);
      if (found) setActiveDrawerClass(found);
    } catch (err) {
      console.error('Error actualizando recursos:', err);
    }
  }

  // Crear Fuente (CRUD)
  async function handleCreateSource(e: React.FormEvent) {
    e.preventDefault();
    if (!newSourceName.trim()) return;

    const payload: any = {
      name: newSourceName.trim(),
      type: newSourceType,
      providerOrPlatform: newSourceProvider.trim() || null,
    };

    if (newSourceType === 'degree') {
      payload.totalCredits = Number(newSourceCredits) || 120;
      payload.completedCredits = 0;
      payload.currentPeriod = 'Semestre I // Activo';
    } else {
      payload.estimatedHours = Number(newSourceHours) || 20;
      payload.completedHours = 0;
    }

    try {
      const res = await fetch('/api/v1/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setShowNewSourceModal(false);
        setNewSourceName('');
        setNewSourceProvider('');
        await loadAllData();
      }
    } catch (err) {
      console.error('Error creando fuente:', err);
    }
  }

  // Eliminar Fuente (CRUD)
  async function handleDeleteSource(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!confirm('¿Seguro que deseas eliminar esta fuente de conocimiento?')) return;
    await fetch(`/api/v1/sources/${id}`, { method: 'DELETE' });
    await loadAllData();
  }

  return (
    <div className="flex min-h-screen bg-[#131313] text-[#e5e2e1] font-sans antialiased">
      {/* SIDEBAR NAVEGACIÓN FIJA (260px) */}
      <aside className="fixed left-0 top-0 h-full w-[260px] bg-[#1c1b1b] border-r border-[#2a2a2a] flex flex-col justify-between py-6 px-4 select-none z-30">
        <div className="flex flex-col gap-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 cursor-pointer" onClick={() => setCurrentView('hub')}>
            <div className="w-9 h-9 rounded-md bg-[#4eba86]/20 flex items-center justify-center shrink-0">
              <span className="font-mono text-xs text-[#70dba4] font-semibold">CC</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-sm tracking-tight truncate">KnowledgeCore</span>
              <span className="font-mono text-[11px] text-[#bdcabf] truncate">@cristianchipman</span>
            </div>
          </div>

          {/* Menú de Rutas */}
          <nav className="flex flex-col gap-1">
            <button
              onClick={() => setCurrentView('hub')}
              className={`flex items-center gap-3 px-3 py-2 rounded text-xs font-medium transition-colors ${
                currentView === 'hub' ? 'bg-[#353535] text-[#70dba4]' : 'text-[#bdcabf] hover:bg-[#2a2a2a] hover:text-[#e5e2e1]'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Hub Central</span>
            </button>
            <button
              onClick={openDegreeDashboard}
              className={`flex items-center gap-3 px-3 py-2 rounded text-xs font-medium transition-colors ${
                currentView === 'carrera-dashboard' ? 'bg-[#353535] text-[#70dba4]' : 'text-[#bdcabf] hover:bg-[#2a2a2a] hover:text-[#e5e2e1]'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Dashboard de la Carrera</span>
            </button>
            <button
              onClick={() => setCurrentView('calendario')}
              className={`flex items-center gap-3 px-3 py-2 rounded text-xs font-medium transition-colors ${
                currentView === 'calendario' ? 'bg-[#353535] text-[#70dba4]' : 'text-[#bdcabf] hover:bg-[#2a2a2a] hover:text-[#e5e2e1]'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Calendario Unificado</span>
            </button>
            <button
              onClick={() => setCurrentView('estudio')}
              className={`flex items-center gap-3 px-3 py-2 rounded text-xs font-medium transition-colors ${
                currentView === 'estudio' ? 'bg-[#353535] text-[#70dba4]' : 'text-[#bdcabf] hover:bg-[#2a2a2a] hover:text-[#e5e2e1]'
              }`}
            >
              <Brain className="w-4 h-4" />
              <span>Estudio (Flashcards)</span>
            </button>
          </nav>
        </div>

        {/* Status Chip */}
        <div className="px-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#2a2a2a]">
            <span className="w-2 h-2 rounded-full bg-[#70dba4] animate-pulse"></span>
            <span className="font-mono text-[11px] text-[#bdcabf] truncate">Local SQLite / API OK</span>
          </div>
        </div>
      </aside>

      {/* CONTENEDOR PRINCIPAL */}
      <div className="pl-[260px] flex-1 flex flex-col min-w-0">
        {/* TOPBAR */}
        <header className="sticky top-0 h-[54px] bg-[#1c1b1b] border-b border-[#2a2a2a] px-8 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 font-mono text-xs text-[#bdcabf]">
            <span className="cursor-pointer hover:text-white" onClick={() => setCurrentView('hub')}>KnowledgeCore</span>
            <span>/</span>
            {currentView === 'hub' && <span className="text-[#e5e2e1] font-medium">Hub Central</span>}
            {currentView === 'carrera-dashboard' && (
              <span className="text-[#e5e2e1] font-medium">Lic. en Desarrollo de Software</span>
            )}
            {currentView === 'materia-dashboard' && (
              <>
                <span className="cursor-pointer hover:text-white" onClick={openDegreeDashboard}>Carrera</span>
                <span>/</span>
                <span className="text-[#e5e2e1] font-medium">{selectedSubject?.name}</span>
              </>
            )}
            {currentView === 'zen-editor' && (
              <>
                <span className="cursor-pointer hover:text-white" onClick={openDegreeDashboard}>Carrera</span>
                <span>/</span>
                <span className="cursor-pointer hover:text-white" onClick={() => setCurrentView('materia-dashboard')}>{selectedSubject?.code || 'POO'}</span>
                <span>/</span>
                <span className="text-[#e5e2e1] font-medium">Clase {selectedClass ? (selectedClass.sessionNumber < 10 ? `0${selectedClass.sessionNumber}` : selectedClass.sessionNumber) : ''} / Notas</span>
              </>
            )}
            {currentView === 'calendario' && <span className="text-[#e5e2e1] font-medium">Calendario Unificado</span>}
            {currentView === 'estudio' && <span className="text-[#e5e2e1] font-medium">Estudio y Mazos de Flashcards</span>}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowNewSourceModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#4eba86] hover:bg-[#5ecc95] text-[#0e0e0e] text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Fuente</span>
            </button>
          </div>
        </header>

        {/* CONTENIDO PRINCIPAL SEGÚN VISTA */}
        <main className="p-8 max-w-7xl w-full mx-auto">
          
          {/* ========================================================================= */}
          {/* VISTA 1: HUB CENTRAL DE FUENTES DE CONOCIMIENTO                           */}
          {/* ========================================================================= */}
          {currentView === 'hub' && (
            <div className="flex flex-col gap-8">
              {/* 1. Header con Estadísticas Globales de Estudio y Racha */}
              <div className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#f1f5f9]">Knowledge Vault & Centro de Estudio</h1>
                    <p className="text-xs text-[#bdcabf] mt-1">
                      Control holístico de trayectorias académicas, certificaciones cloud y laboratorios prácticos de ingeniería.
                    </p>
                  </div>
                  <div className="inline-flex p-0.5 rounded bg-[#201f1f] border border-[#2a2a2a] self-start sm:self-auto">
                    {(['all', 'degree', 'course', 'workshop'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setTypeFilter(tab)}
                        className={`h-7 px-3 rounded text-xs font-mono font-medium transition-colors capitalize ${
                          typeFilter === tab ? 'bg-[#2a2a2a] text-[#70dba4]' : 'text-[#bdcabf] hover:text-[#e5e2e1]'
                        }`}
                      >
                        {tab === 'all' ? 'Todos' : tab === 'degree' ? 'Grado' : tab === 'course' ? 'Cursos' : 'Talleres'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* KPI Metrics: Horas Totales, Días de Estudio y Racha de Estudio */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* KPI 1: Horas Totales de Estudio */}
                  <div className="bg-[#1c1b1b] rounded-lg p-4 border border-[#2a2a2a] flex items-center justify-between shadow-sm">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#bdcabf]">Horas Dedicadas</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-xl font-bold text-white font-mono">142</span>
                        <span className="text-xs text-[#bdcabf] font-mono">/ 220 hrs</span>
                      </div>
                      <span className="text-[10px] text-[#70dba4] font-mono mt-0.5">64.5% plan acumulado</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#70dba4]/15 flex items-center justify-center text-[#70dba4]">
                      <Clock className="w-5 h-5" />
                    </div>
                  </div>

                  {/* KPI 2: Días Estudiados */}
                  <div className="bg-[#1c1b1b] rounded-lg p-4 border border-[#2a2a2a] flex items-center justify-between shadow-sm">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#bdcabf]">Días Activos</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-xl font-bold text-[#87ceff] font-mono">24</span>
                        <span className="text-xs text-[#bdcabf] font-mono">días este mes</span>
                      </div>
                      <span className="text-[10px] text-[#87ceff] font-mono mt-0.5">80% consistencia mensual</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#87ceff]/15 flex items-center justify-center text-[#87ceff]">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                  </div>

                  {/* KPI 3: Racha de Estudio */}
                  <div className="bg-[#1c1b1b] rounded-lg p-4 border border-[#2a2a2a] flex items-center justify-between shadow-sm">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#bdcabf]">Racha Imparable</span>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-xl font-bold text-[#ffb4ab] font-mono">12</span>
                        <span className="text-xs text-[#ffb4ab] font-mono uppercase font-semibold">Días seguidos</span>
                      </div>
                      <span className="text-[10px] text-[#bdcabf] font-mono mt-0.5">Récord personal: 19 días</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#ffb4ab]/15 flex items-center justify-center text-[#ffb4ab]">
                      <Flame className="w-5 h-5" />
                    </div>
                  </div>

                  {/* KPI 4: Fuentes Activas */}
                  <div className="bg-[#1c1b1b] rounded-lg p-4 border border-[#2a2a2a] flex items-center justify-between shadow-sm">
                    <div className="flex flex-col">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-[#bdcabf]">Fuentes en Curso</span>
                      <div className="flex items-baseline gap-1 mt-1">
                        <span className="text-xl font-bold text-[#d7baff] font-mono">{sources.length}</span>
                        <span className="text-xs text-[#bdcabf] font-mono">programas</span>
                      </div>
                      <span className="text-[10px] text-[#d7baff] font-mono mt-0.5">1 Grado + 1 Curso + 1 Taller</span>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[#d7baff]/15 flex items-center justify-center text-[#d7baff]">
                      <Award className="w-5 h-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Sección: Fuentes de Conocimiento (Carreras, Cursos y Talleres en Modo Tabla Completa) */}
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-[#f1f5f9] flex items-center gap-2">
                      <Layers className="w-5 h-5 text-[#70dba4]" />
                      Fuentes de Conocimiento Registradas
                    </h2>
                    <span className="h-5 px-2 rounded-full bg-[#201f1f] text-[#70dba4] font-mono text-xs font-semibold flex items-center border border-[#2a2a2a]">
                      {filteredSources.length} Fuentes
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#87948a] hidden sm:inline">
                    Haz clic en cualquier programa para acceder a su temario y clases
                  </span>
                </div>

                {/* Notion Table Container */}
                <div className="bg-[#201f1f] rounded-lg overflow-hidden border border-[#2a2a2a] shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#141414] text-[#87948a] font-mono text-[11px] uppercase tracking-wider border-b border-[#2a2a2a]">
                          <th className="py-3 px-4 font-medium w-[120px]">Categoría</th>
                          <th className="py-3 px-4 font-medium">Programa / Nombre</th>
                          <th className="py-3 px-4 font-medium">Plataforma / Entidad</th>
                          <th className="py-3 px-4 font-medium">Carga / Créditos</th>
                          <th className="py-3 px-4 font-medium">Avance</th>
                          <th className="py-3 px-4 font-medium w-[100px]">Estado</th>
                          <th className="py-3 px-4 font-medium text-right w-[110px]">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-xs font-mono">
                        {filteredSources.map(src => {
                          const isDegree = src.type === 'degree';
                          const isCourse = src.type === 'course';
                          const progressPct = isDegree 
                            ? Math.round(((src.completedCredits || 0) / (src.totalCredits || 1)) * 100)
                            : Math.round(((src.completedHours || 0) / (src.estimatedHours || 1)) * 100);

                          return (
                            <tr 
                              key={src.id}
                              onClick={() => openSourceDashboard(src)}
                              className="hover:bg-[#262626] transition-colors cursor-pointer group"
                            >
                              <td className="py-3.5 px-4">
                                <span className={`h-[22px] px-2 rounded font-mono text-[10px] font-semibold uppercase inline-flex items-center ${
                                  isDegree 
                                    ? 'bg-[#70dba4]/15 text-[#70dba4]' 
                                    : isCourse 
                                      ? 'bg-[#87ceff]/15 text-[#87ceff]' 
                                      : 'bg-[#d7baff]/15 text-[#d7baff]'
                                }`}>
                                  {isDegree ? 'Grado' : isCourse ? 'Curso' : 'Taller'}
                                </span>
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-sm text-white group-hover:text-[#70dba4] transition-colors">
                                      {src.name}
                                    </span>
                                    {src.code && (
                                      <span className="text-[10px] text-[#87948a] font-mono px-1 rounded bg-[#2a2a2a]">
                                        {src.code}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-xs text-[#87948a] font-sans mt-0.5">
                                    {isDegree ? `${src.currentPeriod || 'Semestre Activo'} • 39 Materias` : isCourse ? 'Certificación Profesional DevOps' : 'Entrenamiento Práctico en IA'}
                                  </span>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-[#bdcabf]">
                                {src.providerOrPlatform || 'Autónomo'}
                              </td>

                              <td className="py-3.5 px-4">
                                {isDegree ? (
                                  <span className="text-[#e5e2e1] font-bold">{src.completedCredits} / {src.totalCredits} UC</span>
                                ) : (
                                  <span className="text-[#e5e2e1] font-bold">{src.completedHours || 0} / {src.estimatedHours || 0} hrs</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4">
                                <div className="w-32 flex flex-col gap-1">
                                  <div className="flex justify-between text-[11px] text-[#bdcabf]">
                                    <span>{progressPct}%</span>
                                    <span className="text-[#87948a]">{isDegree ? 'curricular' : 'horas'}</span>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-[#0e0e0e] overflow-hidden">
                                    <div 
                                      className={`h-full rounded-full ${isDegree ? 'bg-[#70dba4]' : isCourse ? 'bg-[#87ceff]' : 'bg-[#d7baff]'}`}
                                      style={{ width: `${progressPct}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-4">
                                <span className="h-[20px] px-2.5 rounded-full bg-[rgba(78,186,134,0.12)] text-[#70dba4] text-[11px] uppercase tracking-wide inline-flex items-center gap-1 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4]" />
                                  Activo
                                </span>
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={() => openSourceDashboard(src)}
                                    className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-semibold transition-colors"
                                  >
                                    Ver
                                  </button>
                                  <button
                                    onClick={(e) => handleDeleteSource(src.id, e)}
                                    className="p-1.5 text-[#87948a] hover:text-[#ffb4ab] transition-colors"
                                    title="Eliminar"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              {/* 3. Sección: Calendario de Actividades de Todo el Vault (Todas las Fuentes) + Próximos Entregables */}
              <section className="flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-[#f1f5f9] flex items-center gap-2">
                      <CalendarDays className="w-5 h-5 text-[#70dba4]" />
                      Calendario Integral de Actividades (Todas las Fuentes)
                    </h2>
                    {/* Selector de Mes */}
                    <div className="flex items-center bg-[#1c1b1b] rounded-md p-0.5 border border-[#2a2a2a]">
                      <button aria-label="Mes anterior" className="w-7 h-7 flex items-center justify-center text-[#87948a] hover:text-[#f1f5f9] transition-colors">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-3 font-mono text-xs font-semibold text-[#f1f5f9]">Noviembre 2026</span>
                      <button aria-label="Mes siguiente" className="w-7 h-7 flex items-center justify-center text-[#87948a] hover:text-[#f1f5f9] transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Leyenda Multifuente */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-3 bg-[#201f1f] px-3.5 py-1 rounded-full border border-[#2a2a2a]">
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#70dba4] shrink-0" />
                        Grado ING-DS
                      </div>
                      <span className="text-[#353535]">•</span>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#87ceff] shrink-0" />
                        Cursos Cloud
                      </div>
                      <span className="text-[#353535]">•</span>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#d7baff] shrink-0" />
                        Talleres IA & MCP
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grid Dual: Calendario Unificado (8 cols) + Próximos Entregables Críticos (4 cols) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Calendario de 7 Columnas */}
                  <div className="lg:col-span-8 bg-[#1c1b1b] rounded-lg p-4 flex flex-col gap-2 border border-[#2a2a2a] shadow-sm">
                    <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs text-[#87948a] py-1 border-b border-[#2a2a2a]/60">
                      <span>LUN</span>
                      <span>MAR</span>
                      <span>MIÉ</span>
                      <span>JUE</span>
                      <span>VIE</span>
                      <span>SÁB</span>
                      <span>DOM</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {/* Días pasados con indicador de horas estudiadas */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>27</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>28</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>29</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>30</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>31</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono">
                        <span>01</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">3h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono">
                        <span>02</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">4h</span>
                      </div>

                      {/* Semana 2 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>03</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">2h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>04</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">3.5h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>05</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">4h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>06</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">2h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>07</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">5h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono">
                        <span>08</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">4h</span>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono">
                        <span>09</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">3h</span>
                      </div>

                      {/* Semana 3 con Hoy y Actividades Multifuente */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono">
                        <span>10</span>
                        <span className="text-[9px] text-[#70dba4] self-end font-mono">2.5h</span>
                      </div>
                      {/* Hoy */}
                      <div className="h-16 p-1.5 bg-[#201f1f] rounded flex flex-col justify-between border border-[#70dba4]/50 font-mono text-xs">
                        <div className="flex items-center justify-between">
                          <span className="w-5 h-5 rounded bg-[#70dba4] text-[#003822] text-[11px] font-bold flex items-center justify-center">11</span>
                          <span className="text-[9px] uppercase tracking-wider text-[#70dba4] font-semibold">Hoy</span>
                        </div>
                        <div className="flex items-center gap-1 self-end">
                          <span className="text-[9px] text-[#70dba4] font-mono">3h</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4]" />
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>12</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>13</span></div>
                      {/* Día 14: Proyecto Carrera */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">14</span>
                        <div className="h-[20px] px-1 rounded bg-[#70dba4]/20 text-[#70dba4] text-[9px] leading-tight truncate flex items-center font-medium">
                          ING-DS: POO
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>15</span></div>
                      {/* Día 16: Taller MCP */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">16</span>
                        <div className="h-[20px] px-1 rounded bg-[#d7baff]/20 text-[#d7baff] text-[9px] leading-tight truncate flex items-center font-medium">
                          WKS: MCP Lab
                        </div>
                      </div>

                      {/* Semana 4 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>17</span></div>
                      {/* Día 18: Examen Carrera */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">18</span>
                        <div className="h-[20px] px-1 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] text-[9px] leading-tight truncate flex items-center font-medium">
                          EXAM: Algoritmos
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>19</span></div>
                      {/* Día 20: Tarea SQL */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">20</span>
                        <div className="h-[20px] px-1 rounded bg-[#70dba4]/20 text-[#70dba4] text-[9px] leading-tight truncate flex items-center font-medium">
                          ING-DS: SQL
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>21</span></div>
                      {/* Día 22: Curso Cloud */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">22</span>
                        <div className="h-[20px] px-1 rounded bg-[#87ceff]/20 text-[#87ceff] text-[9px] leading-tight truncate flex items-center font-medium">
                          AWS: Terraform
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>23</span></div>

                      {/* Semana 5 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>24</span></div>
                      {/* Día 25: Examen POO Final */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-white font-medium">25</span>
                        <div className="h-[20px] px-1 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] text-[9px] leading-tight truncate flex items-center font-medium">
                          EXAM: POO Final
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>26</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>27</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>28</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>29</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>30</span></div>
                    </div>
                  </div>

                  {/* Right: Próximos Entregables Críticos de Todo el Ecosistema */}
                  <div className="lg:col-span-4 bg-[#201f1f] rounded-lg p-4 flex flex-col justify-between gap-4 border border-[#2a2a2a] shadow-sm">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#70dba4]" />
                          <h3 className="text-sm font-bold text-[#f1f5f9]">Próximas Entregas Globales</h3>
                        </div>
                        <span className="font-mono text-xs text-[#87948a]">
                          {deliverables.length} pendientes
                        </span>
                      </div>

                      <div className="flex flex-col gap-2.5 mt-3">
                        {/* Entrega 1: Grado */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#70dba4]/20 text-[#70dba4] font-mono text-[10px] uppercase font-semibold">
                                Carrera
                              </span>
                              <span className="font-mono text-xs text-[#70dba4] font-medium">en 3 días</span>
                            </div>
                            <span className="text-xs font-medium text-white truncate">Proyecto Integrador POO</span>
                            <span className="font-mono text-[11px] text-[#87948a]">14 Nov • 23:59 hrs</span>
                          </div>
                          <button 
                            onClick={openDegreeDashboard}
                            className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors"
                          >
                            Ver
                          </button>
                        </div>

                        {/* Entrega 2: Taller MCP */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#d7baff]/20 text-[#d7baff] font-mono text-[10px] uppercase font-semibold">
                                Taller IA
                              </span>
                              <span className="font-mono text-xs text-[#d7baff] font-medium">en 5 días</span>
                            </div>
                            <span className="text-xs font-medium text-white truncate">Taller: Servidor MCP en Prod</span>
                            <span className="font-mono text-[11px] text-[#87948a]">16 Nov • 18:00 hrs</span>
                          </div>
                          <button 
                            onClick={() => {
                              const s = sources.find(x => x.type === 'workshop');
                              if (s) openSourceDashboard(s);
                            }}
                            className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#d7baff] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors"
                          >
                            Ver
                          </button>
                        </div>

                        {/* Entrega 3: Examen Carrera */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] font-mono text-[10px] uppercase font-semibold">
                                Examen
                              </span>
                              <span className="font-mono text-xs text-[#ffb4ab] font-medium">en 7 días</span>
                            </div>
                            <span className="text-xs font-medium text-white truncate">Examen Parcial Algoritmos</span>
                            <span className="font-mono text-[11px] text-[#87948a]">18 Nov • Aula Virtual</span>
                          </div>
                          <button 
                            onClick={openDegreeDashboard}
                            className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors"
                          >
                            Ver
                          </button>
                        </div>

                        {/* Entrega 4: Curso Cloud AWS */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#87ceff]/20 text-[#87ceff] font-mono text-[10px] uppercase font-semibold">
                                Curso AWS
                              </span>
                              <span className="font-mono text-xs text-[#87ceff] font-medium">en 11 días</span>
                            </div>
                            <span className="text-xs font-medium text-white truncate">Proyecto Terraform & ECS</span>
                            <span className="font-mono text-[11px] text-[#87948a]">22 Nov • Repositorio</span>
                          </div>
                          <button 
                            onClick={() => {
                              const s = sources.find(x => x.type === 'course');
                              if (s) openSourceDashboard(s);
                            }}
                            className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#87ceff] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors"
                          >
                            Ver
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sync Widget */}
                    <div className="bg-[#0e0e0e]/80 p-2.5 rounded-md flex items-center justify-between font-mono text-xs border border-[#2a2a2a]/50">
                      <div className="flex items-center gap-1.5 text-[#87948a]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#70dba4]" />
                        <span>Sincronización Local SQLite</span>
                      </div>
                      <span className="text-[#70dba4] font-medium">OK 11:42</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VISTA 2: DASHBOARD DE LA CARRERA (BASE DE DATOS DE MATERIAS & CALENDARIO)  */}
          {/* Pantalla Stitch: ccc409a809414c4cb947b1199c8f82f3                        */}
          {/* ========================================================================= */}
          {currentView === 'carrera-dashboard' && (
            <div className="flex flex-col gap-8">
              {/* Executive Header Card */}
              <section className="bg-[#222222] rounded-lg p-6 flex flex-col gap-6 border border-[#2a2a2a]">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <button 
                        onClick={() => setCurrentView('hub')}
                        className="flex items-center gap-1 text-xs text-[#70dba4] hover:underline font-mono"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver al Hub</span>
                      </button>
                      <span className="text-[#353535]">/</span>
                      <span className="h-[20px] px-2 rounded bg-[#9d77d4]/15 text-[#9d77d4] font-mono text-[11px] font-semibold flex items-center">
                        LICENCIATURA OFICIAL
                      </span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-[#f1f5f9]">
                      {activeDegree?.name || 'Licenciatura en Desarrollo de Software'}
                    </h1>
                    <p className="text-xs text-[#bdcabf] mt-1">
                      Plan Académico Oficial DS-2024-R3 • Modalidad Presencial / Sincronización Local SQLite
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="h-6 px-3 rounded-full bg-[#1c1b1b] border border-[#2a2a2a] text-[#70dba4] font-mono text-xs flex items-center">
                      Semestre 2026-II Activo
                    </span>
                  </div>
                </div>

                {/* Barra de Progreso Global */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-[#2a2a2a]">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#e5e2e1] font-medium">Progreso Curricular de la Carrera</span>
                    <span className="text-[#70dba4] font-semibold">
                      {activeDegree?.totalCredits ? ((activeDegree.completedCredits || 0) / activeDegree.totalCredits * 100).toFixed(1) : 0}% COMPLETADO ({activeDegree?.completedCredits} DE {activeDegree?.totalCredits} UC)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#131313] overflow-hidden">
                    <div 
                      className="h-full bg-[#70dba4] transition-all duration-700 rounded-full" 
                      style={{ width: `${activeDegree?.totalCredits ? ((activeDegree.completedCredits || 0) / activeDegree.totalCredits * 100) : 0}%` }}
                    />
                  </div>
                </div>

                {/* 3 KPIs Horizontales */}
                {(() => {
                  const carreraSubs = subjects.filter(s => !activeDegree || s.sourceId === activeDegree.id);
                  const gradedSubs = carreraSubs.filter(s => s.currentGrade != null);
                  const avgGrade = gradedSubs.length > 0 
                    ? (gradedSubs.reduce((acc, s) => acc + (s.currentGrade || 0), 0) / gradedSubs.length).toFixed(1)
                    : '9.1';
                  const activeSubs = carreraSubs.filter(s => s.status === 'active');
                  const pendingCredits = activeDegree ? (activeDegree.totalCredits || 117) - (activeDegree.completedCredits || 0) : 105;

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-[#1c1b1b] rounded-md p-4 border border-[#2a2a2a] flex flex-col justify-between">
                        <span className="font-mono text-[11px] text-[#bdcabf] uppercase">Período Actual</span>
                        <div className="text-lg font-bold text-[#f1f5f9] mt-1">Cuatrimestre II</div>
                        <span className="font-mono text-[10px] text-[#70dba4] mt-0.5">{activeSubs.length} materias en curso activo</span>
                      </div>
                      <div className="bg-[#1c1b1b] rounded-md p-4 border border-[#2a2a2a] flex flex-col justify-between">
                        <span className="font-mono text-[11px] text-[#bdcabf] uppercase">Promedio General</span>
                        <div className="text-lg font-bold text-[#70dba4] mt-1">{avgGrade} / 10 pts</div>
                        <span className="font-mono text-[10px] text-[#bdcabf] mt-0.5">Escala Oficial ING-DS (Aprobatoria: 7.0)</span>
                      </div>
                      <div className="bg-[#1c1b1b] rounded-md p-4 border border-[#2a2a2a] flex flex-col justify-between">
                        <span className="font-mono text-[11px] text-[#bdcabf] uppercase">Créditos Pendientes</span>
                        <div className="text-lg font-bold text-[#f1f5f9] mt-1">
                          {pendingCredits} UC
                        </div>
                        <span className="font-mono text-[10px] text-[#bdcabf] mt-0.5">35 de 39 materias por completar</span>
                      </div>
                    </div>
                  );
                })()}
              </section>

              {/* 2. SECTION: BASE DE DATOS DE MATERIAS DEL PERIODO (Tabla / Galería a Ancho Completo) */}
              <section className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-[#f1f5f9] flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-[#70dba4]" />
                      Materias del Periodo
                    </h2>
                    <span className="h-5 px-2 rounded-full bg-[#2a2a2a] text-[#70dba4] font-mono text-xs font-semibold flex items-center">
                      {subjects.filter(s => (!activeDegree || s.sourceId === activeDegree.id) && (cuatriFilter === 'all' || s.period === `Cuatrimestre ${cuatriFilter}`)).length} Asignaturas {cuatriFilter === 'all' ? 'Totales' : `(C${cuatriFilter})`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap self-end sm:self-auto">
                    {/* Selector de Cuatrimestre Rápido */}
                    <div className="flex items-center bg-[#1c1b1b] rounded-md p-0.5 border border-[#2a2a2a]">
                      <button
                        onClick={() => setCuatriFilter(2)}
                        className={`h-7 px-2.5 rounded font-mono text-xs transition-colors ${
                          cuatriFilter === 2 ? 'bg-[#2a2a2a] text-[#70dba4] font-semibold' : 'text-[#bdcabf] hover:text-[#f1f5f9]'
                        }`}
                      >
                        C2 (Actual)
                      </button>
                      <button
                        onClick={() => setCuatriFilter(1)}
                        className={`h-7 px-2.5 rounded font-mono text-xs transition-colors ${
                          cuatriFilter === 1 ? 'bg-[#2a2a2a] text-[#70dba4] font-semibold' : 'text-[#bdcabf] hover:text-[#f1f5f9]'
                        }`}
                      >
                        C1
                      </button>
                      <button
                        onClick={() => setCuatriFilter(3)}
                        className={`h-7 px-2.5 rounded font-mono text-xs transition-colors ${
                          cuatriFilter === 3 ? 'bg-[#2a2a2a] text-[#70dba4] font-semibold' : 'text-[#bdcabf] hover:text-[#f1f5f9]'
                        }`}
                      >
                        C3
                      </button>
                      <button
                        onClick={() => setShowAllMateriasModal(true)}
                        className="h-7 px-2.5 rounded text-[#bdcabf] hover:text-[#70dba4] font-mono text-xs transition-colors flex items-center gap-1 border-l border-[#2a2a2a] ml-1"
                        title="Ver todas las 39 materias de los 10 cuatrimestres"
                      >
                        <span>Ver todas (10 C)</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Selector de Modo: Tabla vs Galería */}
                    <div className="h-8 bg-[#1c1b1b] rounded-md p-0.5 border border-[#2a2a2a] flex items-center">
                      <button
                        onClick={() => setMallaDisplayMode('table')}
                        className={`h-7 px-2.5 rounded font-mono text-xs flex items-center gap-1.5 transition-colors ${
                          mallaDisplayMode === 'table'
                            ? 'bg-[#2a2a2a] text-[#f1f5f9] font-medium'
                            : 'text-[#bdcabf] hover:text-[#f1f5f9]'
                        }`}
                      >
                        <TableIcon className="w-3.5 h-3.5" />
                        <span>Tabla</span>
                      </button>
                      <button
                        onClick={() => setMallaDisplayMode('gallery')}
                        className={`h-7 px-2.5 rounded font-mono text-xs flex items-center gap-1.5 transition-colors ${
                          mallaDisplayMode === 'gallery'
                            ? 'bg-[#2a2a2a] text-[#f1f5f9] font-medium'
                            : 'text-[#bdcabf] hover:text-[#f1f5f9]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span>Galería</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setShowAllMateriasModal(true)}
                      className="h-8 px-3 rounded bg-[#201f1f] hover:bg-[#2a2a2a] text-xs font-mono text-[#f1f5f9] flex items-center gap-1.5 border border-[#2a2a2a] transition-colors"
                    >
                      <Filter className="w-3.5 h-3.5 text-[#bdcabf]" />
                      <span>Filtrar</span>
                    </button>

                    <button
                      type="button"
                      onClick={openCreateSubjectModal}
                      className="h-8 px-3.5 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-semibold flex items-center gap-1 transition-colors shadow-sm cursor-pointer active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5 font-bold" />
                      <span>Materia</span>
                    </button>
                  </div>
                </div>

                {/* CONTENIDO DE MATERIAS: VISTA TABLA NOTION-STYLE */}
                {mallaDisplayMode === 'table' ? (
                  <div className="bg-[#201f1f] rounded-lg overflow-hidden border border-[#2a2a2a] shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#141414] text-[#87948a] font-mono text-[11px] uppercase tracking-wider border-b border-[#2a2a2a]">
                            <th className="py-3 px-4 font-medium">Asignatura</th>
                            <th className="py-3 px-4 font-medium">Clases Vistas</th>
                            <th className="py-3 px-4 font-medium">Nota Actual</th>
                            <th className="py-3 px-4 font-medium">Estado</th>
                            <th className="py-3 px-4 font-medium text-right">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04] text-xs font-mono">
                          {subjects
                            .filter(s => !activeDegree || s.sourceId === activeDegree.id)
                            .filter(s => cuatriFilter === 'all' || s.period === `Cuatrimestre ${cuatriFilter}`)
                            .map(sub => {
                              const isCompleted = sub.status === 'completed';
                              const isActive = sub.status === 'active';
                              const pctClases = isCompleted ? 100 : isActive ? 75 : 0;
                              const clasesVistas = isCompleted ? '4 / 4' : isActive ? '3 / 4' : '0 / 4';

                              return (
                                <tr key={sub.id} className="hover:bg-[#2a2a2a]/60 transition-colors">
                                  <td className="py-3.5 px-4">
                                    <div className="flex flex-col">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-sm text-[#f1f5f9]">{sub.name}</span>
                                        <span className="text-[10px] text-[#70dba4] font-mono px-1 rounded bg-[#70dba4]/10">{sub.code}</span>
                                      </div>
                                      <span className="text-xs text-[#87948a] font-sans mt-0.5">{sub.instructor || 'Profesor de Cátedra'}</span>
                                    </div>
                                  </td>

                                  <td className="py-3.5 px-4">
                                    <div className="w-36 flex flex-col gap-1">
                                      <div className="flex justify-between text-[11px] text-[#bdcabf]">
                                        <span>{clasesVistas}</span>
                                        <span className={`font-semibold ${isCompleted || isActive ? 'text-[#70dba4]' : 'text-[#888]'}`}>
                                          {pctClases}%
                                        </span>
                                      </div>
                                      <div className="w-full h-1.5 rounded-full bg-[#0e0e0e] overflow-hidden">
                                        <div 
                                          className={`h-full rounded-full ${isCompleted ? 'bg-[#70dba4]' : isActive ? 'bg-[#87ceff]' : 'bg-[#333]'}`} 
                                          style={{ width: `${pctClases}%` }}
                                        />
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-3.5 px-4">
                                    <span className={`text-sm font-bold ${
                                      sub.currentGrade != null ? 'text-[#70dba4]' : 'text-[#87948a]'
                                    }`}>
                                      {sub.currentGrade != null ? `${sub.currentGrade} / 10` : '—'}
                                    </span>
                                  </td>

                                  <td className="py-3.5 px-4">
                                    <span className={`h-5 px-2.5 rounded-full text-[11px] inline-flex items-center gap-1.5 font-medium ${
                                      isCompleted 
                                        ? 'bg-[#4eba86]/20 text-[#70dba4]' 
                                        : isActive 
                                          ? 'bg-[#70dba4]/20 text-[#70dba4]' 
                                          : 'bg-[#353535] text-[#87948a]'
                                    }`}>
                                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4] animate-pulse" />}
                                      {isCompleted ? 'Aprobada' : isActive ? 'Cursando' : 'Disponible'}
                                    </span>
                                  </td>

                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button 
                                        type="button"
                                        onClick={(e) => openEditSubjectModal(sub, e)}
                                        title="Editar materia"
                                        className="h-7 w-7 rounded bg-[#2a2a2a] hover:bg-[#353535] text-[#bdcabf] hover:text-[#70dba4] transition-colors flex items-center justify-center cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        type="button"
                                        onClick={(e) => handleDeleteSubject(sub.id, sub.name, e)}
                                        title="Eliminar materia"
                                        className="h-7 w-7 rounded bg-[#2a2a2a] hover:bg-[#ffb4ab]/20 text-[#bdcabf] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button 
                                        onClick={() => openSubjectDashboard(sub)}
                                        className="h-7 px-3 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-semibold transition-colors ml-1"
                                      >
                                        Ingresar
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>

                    <div className="bg-[#1c1b1b] px-4 py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-mono text-[#87948a] border-t border-[#2a2a2a]">
                      <div className="flex items-center gap-3">
                        <span>Materias visibles: {subjects.filter(s => (!activeDegree || s.sourceId === activeDegree.id) && (cuatriFilter === 'all' || s.period === `Cuatrimestre ${cuatriFilter}`)).length}</span>
                        <span>•</span>
                        <span>Régimen Regular Aprobatorio (Mín: 7.0 / 10)</span>
                      </div>
                      <button 
                        onClick={() => setShowAllMateriasModal(true)}
                        className="text-[#70dba4] hover:underline flex items-center gap-1"
                      >
                        Ver las 39 materias completas
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* CONTENIDO DE MATERIAS: VISTA GALERÍA (CARDS) */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {subjects
                      .filter(s => !activeDegree || s.sourceId === activeDegree.id)
                      .filter(s => cuatriFilter === 'all' || s.period === `Cuatrimestre ${cuatriFilter}`)
                      .map(sub => {
                        const isCompleted = sub.status === 'completed';
                        const isActive = sub.status === 'active';

                        return (
                          <div 
                            key={sub.id}
                            onClick={() => openSubjectDashboard(sub)}
                            className={`bg-[#201f1f] rounded-lg p-5 border transition-all cursor-pointer flex flex-col justify-between h-[210px] group ${
                              isActive 
                                ? 'border-[#70dba4]/50 hover:border-[#70dba4] shadow-sm shadow-[#70dba4]/10' 
                                : isCompleted 
                                  ? 'border-[#2a2a2a] hover:border-[#4eba86]' 
                                  : 'border-[#2a2a2a] opacity-80 hover:opacity-100 hover:border-[#444]'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[11px] text-[#70dba4] font-semibold">{sub.code || 'ING-DS'}</span>
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                                    isCompleted ? 'bg-[#4eba86]/20 text-[#70dba4]' : isActive ? 'bg-[#87ceff]/20 text-[#87ceff]' : 'bg-[#333] text-[#888]'
                                  }`}>
                                    {isCompleted ? 'Aprobada' : isActive ? 'Cursando' : 'Disponible'}
                                  </span>
                                  <span className="font-mono text-[11px] text-[#bdcabf]">{sub.credits} UC</span>
                                </div>
                              </div>
                              <h3 className="text-sm font-semibold text-[#f1f5f9] mt-2 group-hover:text-[#70dba4] transition-colors line-clamp-2">
                                {sub.name}
                              </h3>
                              <p className="text-xs text-[#bdcabf] mt-1 truncate">{sub.instructor || 'Profesor de Cátedra'}</p>
                            </div>

                            <div className="pt-3 border-t border-[#2a2a2a] flex items-center justify-between">
                              <span className="font-mono text-xs text-[#bdcabf]">{sub.period}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => openEditSubjectModal(sub, e)}
                                  className="p-1 rounded bg-[#2a2a2a] hover:bg-[#353535] text-[#bdcabf] hover:text-[#70dba4] transition-colors"
                                  title="Editar materia"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteSubject(sub.id, sub.name, e)}
                                  className="p-1 rounded bg-[#2a2a2a] hover:bg-[#ffb4ab]/20 text-[#bdcabf] hover:text-[#ffb4ab] transition-colors"
                                  title="Eliminar materia"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                                <div className="flex items-center gap-1 font-mono text-xs text-[#70dba4] font-bold ml-1">
                                  <span>{sub.currentGrade != null ? `${sub.currentGrade} / 10` : isActive ? 'Cursando' : 'Disponible'}</span>
                                  <ChevronRight className="w-4 h-4 text-[#bdcabf] group-hover:translate-x-0.5 transition-transform" />
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>

              {/* 3. SECTION: CALENDARIO MENSUAL DE ENTREGABLES & PRÓXIMOS CRÍTICOS (Fiel a Stitch ccc409a8) */}
              <section className="flex flex-col gap-4">
                {/* Header with Selector and Legend */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-[#f1f5f9] flex items-center gap-2">
                      <CalendarDays className="w-5 h-5 text-[#70dba4]" />
                      Calendario Mensual de Entregables
                    </h2>
                    {/* Month Selector */}
                    <div className="flex items-center bg-[#1c1b1b] rounded-md p-0.5 border border-[#2a2a2a]">
                      <button aria-label="Mes anterior" className="w-7 h-7 flex items-center justify-center text-[#87948a] hover:text-[#f1f5f9] transition-colors" type="button">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-3 font-mono text-xs font-semibold text-[#f1f5f9]">Noviembre 2026</span>
                      <button aria-label="Mes siguiente" className="w-7 h-7 flex items-center justify-center text-[#87948a] hover:text-[#f1f5f9] transition-colors" type="button">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Legend & Action */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-3 bg-[#201f1f] px-3.5 py-1 rounded-full border border-[#2a2a2a]">
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#70dba4] shrink-0" />
                        Proyectos
                      </div>
                      <span className="text-[#353535]">•</span>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#ffb4ab] shrink-0" />
                        Exámenes
                      </div>
                      <span className="text-[#353535]">•</span>
                      <div className="flex items-center gap-1.5 font-mono text-xs text-[#87948a]">
                        <span className="w-2 h-2 rounded-full bg-[#87ceff] shrink-0" />
                        Tareas
                      </div>
                    </div>

                    <button 
                      type="button"
                      onClick={() => openScheduleDeliverableModal()}
                      className="h-8 px-3.5 rounded bg-[#70dba4] text-[#003822] text-xs font-mono font-semibold flex items-center gap-1 hover:bg-[#8cf8bf] transition-colors cursor-pointer shadow-sm active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agendar</span>
                    </button>
                  </div>
                </div>

                {/* Dual Column: Grid de Calendario (8 cols) + Próximos Críticos (4 cols) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Left: Comprehensive 7-Column Month Grid (8 cols) */}
                  <div className="lg:col-span-8 bg-[#1c1b1b] rounded-lg p-4 flex flex-col gap-2 border border-[#2a2a2a] shadow-sm">
                    {/* Day Names */}
                    <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs text-[#87948a] py-1 border-b border-[#2a2a2a]/60">
                      <span>LUN</span>
                      <span>MAR</span>
                      <span>MIÉ</span>
                      <span>JUE</span>
                      <span>VIE</span>
                      <span>SÁB</span>
                      <span>DOM</span>
                    </div>

                    {/* Days Grid */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {/* Week 1: Oct 27 - Nov 2 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>27</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>28</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>29</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>30</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e]/40 rounded flex flex-col justify-between opacity-30 text-xs font-mono"><span>31</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>01</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>02</span></div>

                      {/* Week 2: Nov 3 - Nov 9 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>03</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>04</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>05</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>06</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>07</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>08</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>09</span></div>

                      {/* Week 3: Nov 10 - Nov 16 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>10</span></div>
                      {/* Day 11: CURRENT DAY */}
                      <div className="h-16 p-1.5 bg-[#201f1f] rounded flex flex-col justify-between border border-[#70dba4]/40 font-mono text-xs">
                        <div className="flex items-center justify-between">
                          <span className="w-5 h-5 rounded bg-[#70dba4] text-[#003822] text-[11px] font-bold flex items-center justify-center">11</span>
                          <span className="text-[9px] uppercase tracking-wider text-[#70dba4] font-semibold">Hoy</span>
                        </div>
                        <div className="w-1.5 h-1.5 rounded-full bg-[#70dba4] self-end" />
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>12</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>13</span></div>
                      {/* Day 14: Project Chip */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-[#f1f5f9] font-medium">14</span>
                        <div className="h-[20px] px-1 rounded bg-[#70dba4]/20 text-[#70dba4] text-[9px] leading-tight truncate flex items-center font-medium" title="PRJ: Patrón Factory & POO">
                          PRJ: Patrón Factory
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>15</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>16</span></div>

                      {/* Week 4: Nov 17 - Nov 23 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>17</span></div>
                      {/* Day 18: Exam Chip */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-[#f1f5f9] font-medium">18</span>
                        <div className="h-[20px] px-1 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] text-[9px] leading-tight truncate flex items-center font-medium" title="EXAM: Estructuras">
                          EXAM: Algoritmos
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>19</span></div>
                      {/* Day 20: Task Chip */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-[#f1f5f9] font-medium">20</span>
                        <div className="h-[20px] px-1 rounded bg-[#87ceff]/20 text-[#87ceff] text-[9px] leading-tight truncate flex items-center font-medium" title="TAR: Script SQL">
                          TAR: Script SQL
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>21</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>22</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>23</span></div>

                      {/* Week 5: Nov 24 - Nov 30 */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>24</span></div>
                      {/* Day 25: Exam Final */}
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between font-mono text-xs">
                        <span className="text-[#f1f5f9] font-medium">25</span>
                        <div className="h-[20px] px-1 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] text-[9px] leading-tight truncate flex items-center font-medium" title="EXAM: POO Final">
                          EXAM: POO Final
                        </div>
                      </div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>26</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>27</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#bdcabf] text-xs font-mono"><span>28</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>29</span></div>
                      <div className="h-16 p-1.5 bg-[#0e0e0e] rounded flex flex-col justify-between text-[#87948a] text-xs font-mono"><span>30</span></div>
                    </div>
                  </div>

                  {/* Right: Dedicated "Próximos Entregables Críticos" Card List (4 cols) */}
                  <div className="lg:col-span-4 bg-[#201f1f] rounded-lg p-4 flex flex-col justify-between gap-4 border border-[#2a2a2a] shadow-sm">
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#70dba4]" />
                          <h3 className="text-sm font-bold text-[#f1f5f9]">Próximos Críticos</h3>
                        </div>
                        <span className="font-mono text-xs text-[#87948a]">
                          {deliverables.filter(d => d.status !== 'graded').length || 4} pendientes
                        </span>
                      </div>

                      <div className="flex flex-col gap-2.5 mt-3">
                        {/* Item 1 */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#70dba4]/20 text-[#70dba4] font-mono text-[10px] uppercase font-semibold">
                                Proyecto
                              </span>
                              <span className="font-mono text-xs text-[#70dba4] font-medium">en 3 días</span>
                            </div>
                            <span className="text-xs font-medium text-[#f1f5f9] truncate">Proyecto Integrador POO</span>
                            <span className="font-mono text-[11px] text-[#87948a]">14 Nov • 23:59 hrs</span>
                          </div>
                          <button className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors">
                            Ver
                          </button>
                        </div>

                        {/* Item 2 */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] font-mono text-[10px] uppercase font-semibold">
                                Examen
                              </span>
                              <span className="font-mono text-xs text-[#ffb4ab] font-medium">en 7 días</span>
                            </div>
                            <span className="text-xs font-medium text-[#f1f5f9] truncate">Examen Parcial Algoritmos</span>
                            <span className="font-mono text-[11px] text-[#87948a]">18 Nov • Aula Virtual</span>
                          </div>
                          <button className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors">
                            Ver
                          </button>
                        </div>

                        {/* Item 3 */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#87ceff]/20 text-[#87ceff] font-mono text-[10px] uppercase font-semibold">
                                Tarea
                              </span>
                              <span className="font-mono text-xs text-[#87ceff] font-medium">en 9 días</span>
                            </div>
                            <span className="text-xs font-medium text-[#f1f5f9] truncate">Tarea Script SQL & B-Tree</span>
                            <span className="font-mono text-[11px] text-[#87948a]">20 Nov • Repositorio Git</span>
                          </div>
                          <button className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors">
                            Ver
                          </button>
                        </div>

                        {/* Item 4 */}
                        <div className="bg-[#1c1b1b] rounded-md p-2.5 flex items-center justify-between gap-2 hover:bg-[#2a2a2a] transition-colors border border-[#2a2a2a]/40">
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-[#ffb4ab]/20 text-[#ffb4ab] font-mono text-[10px] uppercase font-semibold">
                                Examen
                              </span>
                              <span className="font-mono text-xs text-[#87948a]">en 14 días</span>
                            </div>
                            <span className="text-xs font-medium text-[#f1f5f9] truncate">Examen Final Cuatrimestral</span>
                            <span className="font-mono text-[11px] text-[#87948a]">25 Nov • Aula Magna</span>
                          </div>
                          <button className="h-7 px-2.5 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-[#f1f5f9] text-xs font-mono shrink-0 transition-colors">
                            Ver
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sync metadata widget */}
                    <div className="bg-[#0e0e0e]/80 p-2.5 rounded-md flex items-center justify-between font-mono text-xs border border-[#2a2a2a]/50">
                      <div className="flex items-center gap-1.5 text-[#87948a]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#70dba4]" />
                        <span>Sincronización Local SQLite</span>
                      </div>
                      <span className="text-[#70dba4] font-medium">OK 11:42</span>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VISTA 3: DASHBOARD DE MATERIA INDIVIDUAL (CON TABLAS Y DRAWER LATERAL)   */}
          {/* Pantallas Stitch: 3ff8b0e3b23f453381d4b5f5f52f4f5e y 5910269128311647536  */}
          {/* ========================================================================= */}
          {currentView === 'materia-dashboard' && selectedSubject && (
            <div className="flex flex-col xl:flex-row gap-6 items-start relative">
              {/* Contenido Principal (Canvas Izquierdo) */}
              <div className="flex-1 w-full flex flex-col gap-6 min-w-0">
                {/* 1. Header & Subject Summary Banner */}
                <section className="bg-[#222222] rounded-lg p-5 flex flex-col gap-4 border border-[#2a2a2a]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={openDegreeDashboard}
                        className="flex items-center gap-1 text-xs text-[#70dba4] hover:underline font-mono"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver a la Carrera</span>
                      </button>
                      <span className="text-[#353535]">/</span>
                      <span className="h-[22px] px-2 rounded bg-[rgba(78,186,134,0.14)] text-[#70dba4] font-mono text-xs font-semibold flex items-center">
                        [ASIGNATURA]
                      </span>
                      <span className="h-[20px] px-2.5 rounded-full bg-[#242424] text-[#bdcabf] font-mono text-xs uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4]" />
                        {selectedSubject.status === 'completed' ? 'Aprobada' : selectedSubject.status === 'active' ? 'En Progreso' : 'Disponible'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-xs font-mono text-[#e2e8f0] transition-colors flex items-center gap-1.5">
                        <BookMarked className="w-3.5 h-3.5 text-[#bdcabf]" />
                        <span>Temario</span>
                      </button>
                      <button className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-xs font-mono text-[#e2e8f0] transition-colors flex items-center gap-1.5">
                        <Code className="w-3.5 h-3.5 text-[#bdcabf]" />
                        <span>Repositorio</span>
                      </button>
                      <button className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-xs font-mono text-[#e2e8f0] transition-colors flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#bdcabf]" />
                        <span>Syllabus</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">
                      {selectedSubject.name} ({selectedSubject.code})
                    </h1>
                    <p className="text-xs text-[#bdcabf] mt-1 max-w-3xl">
                      Cátedra impartida por {selectedSubject.instructor || 'Profesor de Cátedra'} • Modelado computacional basado en contratos, herencia estructural, polimorfismo dinámico y patrones de diseño orientados a sistemas desacoplados de alta confiabilidad.
                    </p>
                  </div>

                  {/* Barra de Avance del Curso */}
                  <div className="pt-2 flex flex-col gap-1.5 border-t border-white/[0.06]">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="text-[#bdcabf] uppercase tracking-wider">Avance del Curso</span>
                      <span className="text-white font-medium">
                        {selectedSubject.status === 'completed' ? '100% completado' : selectedSubject.status === 'active' ? '68% completado' : '0% completado'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#1a1a1a] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#70dba4] rounded-full transition-all duration-500" 
                        style={{ width: selectedSubject.status === 'completed' ? '100%' : selectedSubject.status === 'active' ? '68%' : '5%' }}
                      />
                    </div>
                  </div>
                </section>

                {/* 2. Sección: Tabla de Clases (Fiel a Stitch 3ff8b0e3) */}
                <section className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[#70dba4]" />
                        Clases
                      </h2>
                      <span className="h-[20px] px-2 rounded-full bg-[#282828] font-mono text-xs text-[#e2e8f0] flex items-center">
                        {subjectClasses.length} Clases visibles
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="h-8 w-48 bg-[#242424] rounded flex items-center px-2.5 gap-2 border border-[#2a2a2a]">
                        <span className="text-xs text-[#bdcabf]">🔍</span>
                        <input 
                          type="text" 
                          placeholder="Filtrar sesión..."
                          className="bg-transparent w-full text-white text-xs font-mono placeholder:text-[#bdcabf]/60 focus:outline-none"
                        />
                      </div>
                      <button className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-xs font-mono text-[#e2e8f0] border border-[#2a2a2a] transition-colors flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-[#bdcabf]" />
                        <span>Filtrar</span>
                      </button>
                      <button 
                        type="button"
                        onClick={openCreateClassModal}
                        className="h-8 px-3 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#141414] text-xs font-mono font-semibold transition-colors flex items-center gap-1 shadow-sm cursor-pointer active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 font-bold" />
                        <span>Clase</span>
                      </button>
                    </div>
                  </div>

                  {/* Notion-Style Classes Database Table */}
                  <div className="bg-[#222222] rounded-lg overflow-hidden border border-[#2a2a2a]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#1f1f1f] text-[#bdcabf] font-mono text-[11px] uppercase tracking-wider select-none border-b border-[#2a2a2a]">
                            <th className="py-2.5 px-4 font-medium w-[80px]"># Sesión</th>
                            <th className="py-2.5 px-4 font-medium">Título de la Clase</th>
                            <th className="py-2.5 px-4 font-medium">Recursos Didácticos</th>
                            <th className="py-2.5 px-4 font-medium w-[110px]">Estado</th>
                            <th className="py-2.5 px-4 font-medium text-right w-[100px]">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04] text-xs font-mono">
                          {subjectClasses.map((cls, idx) => {
                            const isVisto = selectedSubject.status === 'completed' || idx < 2;
                            const isActiva = !isVisto && idx === 2;
                            const isSelected = activeDrawerClass?.id === cls.id && drawerOpen;

                            return (
                              <tr 
                                key={cls.id}
                                onClick={() => openClassDrawer(cls)}
                                className={`cursor-pointer transition-colors group ${
                                  isSelected 
                                    ? 'bg-[#282828] relative' 
                                    : 'hover:bg-[#262626]'
                                }`}
                              >
                                <td className={`py-3 px-4 font-mono ${isSelected ? 'text-[#70dba4] font-semibold relative' : 'text-[#bdcabf]'}`}>
                                  {isSelected && <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#70dba4]" />}
                                  {cls.sessionNumber < 10 ? `0${cls.sessionNumber}` : cls.sessionNumber}
                                </td>
                                <td className="py-3 px-4 text-white font-medium">
                                  {cls.title}
                                </td>
                                <td className="py-3 px-4 text-[#bdcabf]">
                                  {(() => {
                                    const resList = parseResources(cls.summary);
                                    if (resList.length === 0) {
                                      return (
                                        <span className="inline-flex items-center gap-1.5 text-xs text-[#666]">
                                          <FolderOpen className="w-3.5 h-3.5 text-[#555]" />
                                          <span>Sin recursos</span>
                                        </span>
                                      );
                                    }
                                    return (
                                      <span className="inline-flex items-center gap-1.5 text-xs text-[#87ceff] font-medium">
                                        <FolderOpen className="w-3.5 h-3.5 text-[#87ceff]" />
                                        <span>{resList.length} {resList.length === 1 ? 'Recurso' : 'Recursos'}</span>
                                      </span>
                                    );
                                  })()}
                                </td>
                                <td className="py-3 px-4">
                                  {isVisto ? (
                                    <span className="h-[20px] px-2.5 rounded-full bg-[rgba(78,186,134,0.12)] text-[#70dba4] text-[11px] uppercase tracking-wide inline-flex items-center gap-1">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4]" />
                                      Visto
                                    </span>
                                  ) : isActiva ? (
                                    <span className="h-[20px] px-2.5 rounded-full bg-[rgba(82,156,202,0.18)] text-[#87ceff] text-[11px] uppercase tracking-wide inline-flex items-center gap-1 font-semibold">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#87ceff] animate-pulse" />
                                      Activa
                                    </span>
                                  ) : (
                                    <span className="h-[20px] px-2.5 rounded-full bg-[#2a2a2a] text-[#888] text-[11px] uppercase tracking-wide inline-flex items-center gap-1">
                                      Pendiente
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button 
                                      type="button"
                                      onClick={(e) => openEditClassModal(cls, e)}
                                      title="Editar clase y recursos"
                                      className="h-7 w-7 rounded bg-[#242424] hover:bg-[#353535] text-[#bdcabf] hover:text-[#70dba4] transition-colors flex items-center justify-center cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={(e) => handleDeleteClass(cls.id, cls.title, e)}
                                      title="Eliminar clase"
                                      className="h-7 w-7 rounded bg-[#242424] hover:bg-[#ffb4ab]/20 text-[#bdcabf] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openClassDrawer(cls);
                                      }}
                                      className={`h-7 px-3 rounded text-xs font-semibold transition-colors inline-flex items-center justify-center ml-1 ${
                                        isSelected 
                                          ? 'bg-[#70dba4] text-[#141414]' 
                                          : 'bg-[#242424] hover:bg-[#282828] text-[#e2e8f0]'
                                      }`}
                                    >
                                      Ver
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

                {/* 3. Sección: Entregables de la Materia en Formato Tabla (Fiel a Stitch 3ff8b0e3) */}
                <section className="flex flex-col gap-3 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#87ceff]" />
                        Entregables de la Materia
                      </h2>
                      {/* Notion View Switcher */}
                      <div className="bg-[#1f1f1f] p-0.5 rounded-md flex items-center border border-[#2a2a2a]">
                        <button className="h-[26px] px-2.5 rounded bg-[#282828] text-white font-mono text-xs font-medium flex items-center gap-1">
                          <TableIcon className="w-3.5 h-3.5" />
                          <span>Vista Lista</span>
                        </button>
                        <button className="h-[26px] px-2.5 rounded text-[#bdcabf] hover:text-white font-mono text-xs flex items-center gap-1 transition-colors">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Vista Calendario</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-xs font-mono text-[#e2e8f0] border border-[#2a2a2a] transition-colors flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-[#bdcabf]" />
                        <span>Filtrar</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => openScheduleDeliverableModal(selectedSubject?.id)}
                        className="h-8 px-3 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#141414] text-xs font-mono font-semibold transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 font-bold" />
                        <span>Entregable</span>
                      </button>
                    </div>
                  </div>

                  {/* Deliverables Database Table */}
                  <div className="bg-[#222222] rounded-lg overflow-hidden border border-[#2a2a2a]">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#1f1f1f] text-[#bdcabf] font-mono text-[11px] uppercase tracking-wider select-none border-b border-[#2a2a2a]">
                            <th className="py-2.5 px-4 font-medium w-[120px]">Tipo</th>
                            <th className="py-2.5 px-4 font-medium">Título del Entregable</th>
                            <th className="py-2.5 px-4 font-medium w-[120px]">Fecha Límite</th>
                            <th className="py-2.5 px-4 font-medium w-[130px]">Calificación</th>
                            <th className="py-2.5 px-4 font-medium w-[120px]">Estado</th>
                            <th className="py-2.5 px-4 font-medium text-right w-[90px]">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04] text-xs font-mono">
                          {subjectDeliverables.map(del => {
                            const isProject = del.type === 'project';
                            const isExam = del.type.startsWith('exam');

                            return (
                              <tr key={del.id} className="hover:bg-[#262626] transition-colors">
                                <td className="py-3 px-4">
                                  <span className={`h-[22px] px-2 rounded font-mono text-[11px] font-semibold inline-flex items-center uppercase ${
                                    isProject 
                                      ? 'bg-[rgba(157,119,212,0.16)] text-[#d7baff]' 
                                      : isExam 
                                        ? 'bg-[rgba(235,87,87,0.16)] text-[#ffb4ab]' 
                                        : 'bg-[rgba(82,156,202,0.16)] text-[#87ceff]'
                                  }`}>
                                    [{del.type === 'project' ? 'Proyecto' : del.type === 'exam_final' ? 'Examen' : 'Taller'}]
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-white font-medium">
                                  {del.title}
                                </td>
                                <td className="py-3 px-4 text-[#bdcabf]">
                                  {del.dueDate}
                                </td>
                                <td className="py-3 px-4">
                                  <span className={del.obtainedGrade != null ? 'text-[#70dba4] font-bold' : 'text-[#888]'}>
                                    {del.obtainedGrade != null ? `${del.obtainedGrade} / ${del.maxGrade}` : '--'}
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <span className={`h-[20px] px-2.5 rounded-full text-[11px] uppercase tracking-wide inline-flex items-center gap-1 font-mono ${
                                    del.status === 'graded'
                                      ? 'bg-[rgba(78,186,134,0.12)] text-[#70dba4]'
                                      : del.status === 'in_progress'
                                        ? 'bg-[rgba(82,156,202,0.18)] text-[#87ceff]'
                                        : 'bg-[rgba(245,158,11,0.14)] text-[#fcd34d]'
                                  }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                      del.status === 'graded' ? 'bg-[#70dba4]' : del.status === 'in_progress' ? 'bg-[#87ceff]' : 'bg-[#f59e0b]'
                                    }`} />
                                    {del.status === 'graded' ? 'Calificado' : del.status === 'in_progress' ? 'En Curso' : 'Pendiente'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button 
                                      type="button"
                                      onClick={(e) => openEditDeliverableModal(del, e)}
                                      title="Editar entregable"
                                      className="h-7 w-7 rounded bg-[#242424] hover:bg-[#353535] text-[#bdcabf] hover:text-[#70dba4] transition-colors flex items-center justify-center cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={(e) => handleDeleteDeliverable(del.id, del.title, e)}
                                      title="Eliminar entregable"
                                      className="h-7 w-7 rounded bg-[#242424] hover:bg-[#ffb4ab]/20 text-[#bdcabf] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>
              </div>

              {/* Panel Lateral Drawer (Fiel a Stitch 5910269128311647536) */}
              {drawerOpen && activeDrawerClass && (
                <aside className="w-full xl:w-[420px] shrink-0 bg-[#1e1e1e] border border-white/[0.08] rounded-lg flex flex-col justify-between shadow-2xl xl:sticky xl:top-[70px] overflow-hidden">
                  {/* Drawer Content Scroll Area */}
                  <div className="p-6 flex flex-col gap-6 max-h-[calc(100vh-140px)] overflow-y-auto">
                    {/* Drawer Header */}
                    <div className="flex flex-col gap-2.5 pb-4 border-b border-white/[0.06]">
                      <div className="flex items-center justify-between">
                        <span className="h-[22px] px-2 rounded bg-[rgba(82,156,202,0.16)] text-[#87ceff] font-mono text-xs font-semibold tracking-wide flex items-center">
                          [CLASE EN CURSO]
                        </span>
                        <button 
                          onClick={closeClassDrawer}
                          aria-label="Cerrar panel lateral" 
                          className="h-8 px-3 rounded bg-[#242424] hover:bg-[#282828] text-[#bdcabf] hover:text-white font-mono text-xs transition-colors flex items-center gap-1"
                        >
                          <X className="w-4 h-4" />
                          <span>Cerrar</span>
                        </button>
                      </div>

                      <h3 className="text-lg font-bold text-white mt-1 leading-snug">
                        Clase {activeDrawerClass.sessionNumber < 10 ? `0${activeDrawerClass.sessionNumber}` : activeDrawerClass.sessionNumber}: {activeDrawerClass.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#bdcabf]">
                        <span className="bg-[#242424] px-2 py-0.5 rounded flex items-center gap-1">
                          📅 {activeDrawerClass.date}
                        </span>
                        <span className="bg-[#242424] px-2 py-0.5 rounded flex items-center gap-1">
                          ⏱️ 60 min
                        </span>
                        <span className="bg-[#242424] px-2 py-0.5 rounded flex items-center gap-1 text-[#e5e2e1]">
                          {selectedSubject.instructor || 'Prof. Roberto Mendoza'}
                        </span>
                      </div>
                    </div>

                    {/* Sección 1: Recursos Didácticos de la Clase */}
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                          <FolderOpen className="w-4 h-4 text-[#87ceff]" />
                          Recursos Didácticos
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#bdcabf] bg-[#242424] px-2 py-0.5 rounded-full">
                            {parseResources(activeDrawerClass.summary).length} Recursos
                          </span>
                          <button
                            type="button"
                            onClick={() => openAddResourceToClassModal(activeDrawerClass)}
                            className="h-6 px-2 rounded bg-[#70dba4]/15 hover:bg-[#70dba4]/25 text-[#70dba4] text-[10px] font-mono font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Gestionar / Agregar recursos a esta clase"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Recurso</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        {parseResources(activeDrawerClass.summary).map(res => (
                          <div key={res.id} className="bg-[#242424] hover:bg-[#282828] transition-colors rounded p-2.5 flex items-center justify-between gap-3 border border-[#2a2a2a]">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-8 h-8 rounded flex items-center justify-center shrink-0 ${
                                res.type === 'pdf' 
                                  ? 'bg-[rgba(235,87,87,0.15)] text-[#ffb4ab]' 
                                  : res.type === 'zip' 
                                    ? 'bg-[rgba(78,186,134,0.15)] text-[#70dba4]' 
                                    : 'bg-[rgba(82,156,202,0.15)] text-[#87ceff]'
                              }`}>
                                {res.type === 'pdf' ? <FileText className="w-4 h-4" /> : res.type === 'zip' ? <FolderArchive className="w-4 h-4" /> : <Paperclip className="w-4 h-4" />}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs text-white truncate font-medium">{res.name}</span>
                                <span className="font-mono text-[10px] text-[#bdcabf]">{res.size || 'Archivo adjunto'}</span>
                              </div>
                            </div>
                            <a 
                              href={res.url || '#'} 
                              target="_blank" 
                              rel="noreferrer"
                              onClick={(e) => {
                                if (!res.url || res.url === '#') {
                                  e.preventDefault();
                                  alert(`Accediendo al recurso: ${res.name}`);
                                }
                              }}
                              className="h-7 px-2.5 shrink-0 rounded bg-[#1e1e1e] hover:bg-[#222222] text-[#e2e8f0] font-mono text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Descargar</span>
                            </a>
                          </div>
                        ))}

                        {parseResources(activeDrawerClass.summary).length === 0 && (
                          <div className="bg-[#242424]/50 border border-dashed border-[#2a2a2a] rounded-lg p-4 flex flex-col items-center justify-center text-center gap-1.5 text-xs font-mono text-[#87948a]">
                            <FolderOpen className="w-5 h-5 text-[#555]" />
                            <span>Esta clase aún no tiene recursos didácticos adjuntos.</span>
                            <button
                              type="button"
                              onClick={() => openAddResourceToClassModal(activeDrawerClass)}
                              className="mt-1 text-xs text-[#70dba4] hover:underline font-semibold"
                            >
                              + Agregar el primer recurso
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Drawer Fixed Footer Actions: BOTÓN NOTAS (Abre Modo Zen) */}
                  <div className="p-4 bg-[#1a1a1a] border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <button 
                      onClick={() => openZenEditor(activeDrawerClass)}
                      className="flex-1 h-9 px-4 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#111111] font-mono text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Notas (Modo Zen)</span>
                    </button>
                    <button 
                      onClick={closeClassDrawer}
                      className="h-9 px-4 rounded bg-[#282828] hover:bg-[#303030] text-white font-mono text-xs transition-colors flex items-center justify-center"
                    >
                      Cerrar
                    </button>
                  </div>
                </aside>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* VISTA 4: PANTALLA COMPLETA EDITOR ZEN DE NOTAS (Stitch e8e98fb147cc4fcb8)  */}
          {/* ========================================================================= */}
          {currentView === 'zen-editor' && selectedClass && selectedSubject && (
            <div className="flex flex-col gap-6">
              {/* Top Session & Workshop Meta Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#201f1f] rounded-lg px-6 py-4 border border-[#2a2a2a]">
                <div className="flex flex-wrap items-center gap-3">
                  <button 
                    onClick={() => setCurrentView('materia-dashboard')}
                    className="flex items-center gap-1.5 text-xs text-[#70dba4] hover:underline font-mono"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Volver a la Materia</span>
                  </button>
                  <span className="text-[#353535]">/</span>
                  <span className="inline-flex items-center h-[22px] px-2 rounded bg-[#70dba4]/15 text-[#70dba4] font-mono text-xs uppercase tracking-wide">
                    [CLASE {selectedClass.sessionNumber < 10 ? `0${selectedClass.sessionNumber}` : selectedClass.sessionNumber} - {selectedSubject.code}]
                  </span>
                  <div className="flex items-center gap-2 text-[#bdcabf] font-mono text-xs">
                    <span className="text-white font-medium">{selectedClass.date}</span>
                    <span>•</span>
                    <span>60 min</span>
                    <span>•</span>
                    <span className="text-white">{selectedSubject.instructor || 'Prof. Roberto Mendoza'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#bdcabf]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#70dba4] animate-pulse" />
                    <span>Sincronizado • Vault local SQLite</span>
                  </div>
                  <button 
                    onClick={saveZenNotes}
                    disabled={savingNotes}
                    className="h-8 px-4 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] font-mono text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{savingNotes ? 'Guardando...' : 'Guardar'}</span>
                  </button>
                </div>
              </div>

              {/* Main Layout Split: 70% Zen Editor / 30% Active Recall Flashcards */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Columna Izquierda: 8 cols (70%) Markdown Zen Editor */}
                <section className="lg:col-span-8 flex flex-col bg-[#201f1f] rounded-lg p-6 gap-5 border border-[#2a2a2a]">
                  {/* Minimalist Flat Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#2a2a2a] rounded px-3 py-1.5 border border-[#333]">
                    <div className="flex items-center gap-1">
                      <button className="h-7 px-2 rounded bg-[#353535] text-white font-mono text-xs font-semibold">H1</button>
                      <button className="h-7 px-2 rounded bg-transparent text-[#bdcabf] hover:text-white font-mono text-xs">H2</button>
                      <div className="w-[1px] h-4 bg-[#444] mx-1" />
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs font-bold">B</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs italic">I</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs">≡</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs">&lt;&gt;</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs">99</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs">∑</button>
                      <button className="h-7 px-2 rounded text-[#bdcabf] hover:text-white font-mono text-xs">✓</button>
                    </div>
                    <span className="font-mono text-[11px] text-[#87948a]">Markdown Activo</span>
                  </div>

                  {/* Header Info */}
                  <div className="flex flex-col gap-1 pb-3 border-b border-[#2a2a2a]">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center h-[20px] px-2 rounded bg-[#353535] text-[#bdcabf] font-mono text-[10px]">
                        SEMANA 0{selectedClass.sessionNumber} • MÓDULO 1
                      </span>
                      <span className="font-mono text-xs text-[#87948a]">{selectedSubject.name}</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white tracking-tight mt-1">{selectedClass.title}</h1>
                    <p className="text-xs text-[#bdcabf] font-mono">
                      {selectedSubject.name} • Arquitectura de Contratos Evaluativos
                    </p>
                  </div>

                  {/* Textarea Markdown Editor */}
                  <textarea
                    value={zenNotes}
                    onChange={(e) => setZenNotes(e.target.value)}
                    placeholder="Escribe tus notas de clase académicas en Markdown..."
                    rows={16}
                    className="w-full bg-[#141414] rounded-md p-4 text-[#f1f5f9] font-mono text-xs leading-relaxed border border-[#2a2a2a] outline-none focus:border-[#70dba4] resize-y"
                  />

                  {/* Principle Callout Panel */}
                  <div className="bg-[#1c2621] rounded p-3.5 flex flex-col gap-1 border border-[#70dba4]/20">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#70dba4]/20 text-[#70dba4] font-mono text-[10px] uppercase font-semibold">
                        [PRINCIPIO CLAVE]
                      </span>
                      <span className="font-mono text-xs text-[#70dba4]">DIP — Dependency Inversion Principle</span>
                    </div>
                    <p className="text-xs italic text-[#e5e2e1]">
                      "Regla de oro: Programa contra una abstracción (interfaz o clase abstracta pura), nunca contra una implementación concreta."
                    </p>
                  </div>

                  {/* Takeaways Checklist */}
                  <div className="bg-[#1c1b1b] rounded p-3.5 flex flex-col gap-2.5 border border-[#2a2a2a]">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-bold text-white">Takeaways de la Sesión</span>
                      <span className="text-[#70dba4]">2 / 3 Completados</span>
                    </div>
                    <div className="space-y-1.5 text-xs text-[#e5e2e1]">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" defaultChecked className="accent-[#70dba4]" />
                        <span>Firma estricta de métodos con Type Hints</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" defaultChecked className="accent-[#70dba4]" />
                        <span>Decorador @abstractmethod obligatorio</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="accent-[#70dba4]" />
                        <span className="text-[#888]">Implementación de casos límite en suite de pruebas</span>
                      </label>
                    </div>
                  </div>

                  {/* Bottom Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#2a2a2a] font-mono text-xs text-[#87948a]">
                    <span>Palabras: {zenNotes.split(/\s+/).filter(Boolean).length} • Lectura: ~2 min</span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={saveZenNotes}
                        disabled={savingNotes}
                        className="px-4 py-1.5 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] font-semibold transition-colors"
                      >
                        {savingNotes ? 'Guardando...' : 'Guardar Apuntes'}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Columna Derecha: 4 cols (30%) Active Recall & Flashcards */}
                <section className="lg:col-span-4 flex flex-col gap-4">
                  <div className="bg-[#201f1f] rounded-lg p-5 border border-[#2a2a2a] flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#70dba4]" />
                        <h3 className="text-sm font-bold text-white">
                          Flashcards de Repaso
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#87948a]">{flashcards.length} tarjetas</span>
                        <button
                          onClick={() => setShowNewFlashcardModal(true)}
                          className="h-7 px-2.5 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold flex items-center gap-1 transition-colors shadow-sm"
                          title="Crear nueva tarjeta de estudio"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Nueva</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      {flashcards.map(fc => (
                        <div key={fc.id} className="p-3.5 rounded bg-[#1c1b1b] border border-[#2a2a2a] flex flex-col gap-2">
                          <span className="font-semibold text-xs text-[#70dba4]">Pregunta:</span>
                          <p className="text-xs text-white">{fc.question}</p>
                          <div className="pt-2 border-t border-[#2a2a2a]">
                            <span className="font-semibold text-xs text-[#87ceff]">Respuesta:</span>
                            <p className="text-xs text-[#bdcabf] mt-0.5">{fc.answer}</p>
                          </div>
                          <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-[#87948a]">
                            <span>Maestría: {fc.masteryLevel === 2 ? 'Dominado' : 'En aprendizaje'}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#70dba4]/10 text-[#70dba4]">SR Active</span>
                          </div>
                        </div>
                      ))}

                      {flashcards.length === 0 && (
                        <div className="p-6 text-center text-xs text-[#87948a] italic bg-[#1c1b1b] rounded border border-[#2a2a2a]">
                          No hay flashcards para esta clase.
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* VISTA 5: CALENDARIO UNIFICADO (Fiel a Stitch 45de29e2ee1b445981d319f7f4c9b019) */}
          {/* ========================================================================= */}
          {currentView === 'calendario' && (() => {
            // Helper para obtener fuente de un entregable
            const getSourceForDeliverable = (del: Deliverable) => {
              const subj = subjects.find(s => s.id === del.subjectId);
              if (!subj) return { name: 'Materia Académica', type: 'degree', code: 'ASIG' };
              const src = sources.find(s => s.id === subj.sourceId);
              return {
                name: src ? src.name : subj.name,
                type: src ? src.type : 'degree',
                code: subj.code || (src ? src.code : 'ASIG'),
                subjectName: subj.name,
              };
            };

            // Filtrado de entregables según fuente seleccionada
            const filteredDeliverables = deliverables.filter(del => {
              if (calSourceFilter === 'all') return true;
              const info = getSourceForDeliverable(del);
              return info.type === calSourceFilter;
            });

            // Métricas del Mes
            const totalPending = deliverables.filter(d => d.status !== 'graded').length;
            const totalPonderacion = deliverables
              .filter(d => d.status !== 'graded')
              .reduce((acc, d) => acc + (d.weightPercentage || 0), 0);

            // Días de Noviembre 2026 (1 al 30) alineados a Domingo (0) o Lunes (1)
            // 1 Nov 2026 fue Domingo. Con columnas Lunes a Domingo, los días previos de Octubre son 26, 27, 28, 29, 30, 31 (6 días)
            const daysInMonth = Array.from({ length: 30 }, (_, i) => i + 1);
            const prevMonthDays = [26, 27, 28, 29, 30, 31];
            const nextMonthDays = [1, 2, 3, 4, 5, 6];

            return (
              <div className="flex flex-col gap-8 pb-12">
                {/* 1. Header Principal del Calendario */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-[#2a2a2a]">
                  <div className="flex items-center gap-4">
                    <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
                      <span>Noviembre</span>
                      <span className="font-mono text-xl text-[#70dba4] font-semibold">2026</span>
                    </h1>
                    
                    {/* Botones Anterior / Siguiente / Hoy */}
                    <div className="flex items-center gap-1.5 bg-[#1c1b1b] p-1 rounded-lg border border-[#2a2a2a] font-mono text-xs">
                      <button className="px-3 py-1 rounded hover:bg-[#282828] text-[#bdcabf] hover:text-white transition-colors">
                        Anterior
                      </button>
                      <button className="px-3 py-1 rounded hover:bg-[#282828] text-[#bdcabf] hover:text-white transition-colors">
                        Siguiente
                      </button>
                      <button className="px-3 py-1 rounded bg-[#2a2a2a] text-[#70dba4] font-semibold hover:bg-[#333] transition-colors">
                        Hoy
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openScheduleDeliverableModal()}
                      className="h-9 px-4 rounded-lg bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-all shadow-sm flex items-center gap-2 active:scale-95"
                    >
                      <Plus className="w-4 h-4 font-bold" />
                      <span>Agendar Entregable</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadAllData()}
                      className="h-9 px-4 rounded-lg bg-[#242424] hover:bg-[#2a2a2a] text-[#70dba4] border border-[#70dba4]/30 text-xs font-mono font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Sincronizar</span>
                    </button>
                  </div>
                </div>

                {/* 2. Métricas del Mes (Cards Stitch 45de29e2) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Carga Semanal */}
                  <div className="bg-[#1c1b1b] rounded-lg p-5 border border-[#2a2a2a] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#87948a] uppercase tracking-wider">Carga Semanal</span>
                      <span className="font-mono text-[10px] text-[#87ceff] bg-[#87ceff]/10 px-2 py-0.5 rounded">
                        [CARGA]
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-white mt-2">18.5 hrs</div>
                    <span className="text-xs text-[#bdcabf] mt-1 font-mono">
                      4 materias y 2 cursos activos
                    </span>
                  </div>

                  {/* Card 2: Ponderación en Juego */}
                  <div className="bg-[#1c1b1b] rounded-lg p-5 border border-[#2a2a2a] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#87948a] uppercase tracking-wider">Ponderación en Juego</span>
                      <span className="font-mono text-[10px] text-[#d7baff] bg-[#d7baff]/10 px-2 py-0.5 rounded">
                        [PONDERACIÓN]
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-[#70dba4] mt-2">
                      {totalPonderacion > 0 ? `${totalPonderacion}% Nota Final` : '70% Nota Final'}
                    </div>
                    <span className="text-xs text-[#bdcabf] mt-1 font-mono truncate">
                      Proyecto POO + Parcial Estructuras
                    </span>
                  </div>

                  {/* Card 3: Hitos Críticos */}
                  <div className="bg-[#1c1b1b] rounded-lg p-5 border border-[#2a2a2a] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[#87948a] uppercase tracking-wider">Hitos Críticos</span>
                      <span className="font-mono text-[10px] text-[#ffb4ab] bg-[#ffb4ab]/10 px-2 py-0.5 rounded">
                        [CRÍTICO]
                      </span>
                    </div>
                    <div className="text-2xl font-bold font-mono text-white mt-2">
                      {totalPending} Entregas Clave
                    </div>
                    <span className="text-xs text-[#bdcabf] mt-1 font-mono">
                      2 proyectos y 1 examen en &lt; 10 días
                    </span>
                  </div>
                </div>

                {/* 3. Barra de Filtros por Fuente */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-[#181818] p-3 rounded-lg border border-[#2a2a2a]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#87948a] font-mono mr-2">Filtrar por Fuente:</span>
                    <button
                      type="button"
                      onClick={() => setCalSourceFilter('all')}
                      className={`h-7 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        calSourceFilter === 'all' 
                          ? 'bg-[#70dba4] text-[#003822] font-bold' 
                          : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <span>Todos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalSourceFilter('degree')}
                      className={`h-7 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        calSourceFilter === 'degree' 
                          ? 'bg-[#d7baff] text-[#1c1b1b] font-bold' 
                          : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#d7baff]" />
                      <span>Carrera (Licenciatura)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalSourceFilter('course')}
                      className={`h-7 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        calSourceFilter === 'course' 
                          ? 'bg-[#87ceff] text-[#1c1b1b] font-bold' 
                          : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#87ceff]" />
                      <span>Cursos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalSourceFilter('workshop')}
                      className={`h-7 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        calSourceFilter === 'workshop' 
                          ? 'bg-[#e5c07b] text-[#1c1b1b] font-bold' 
                          : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#e5c07b]" />
                      <span>Talleres</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono text-[#87948a]">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-[#70dba4]" />
                      <span>Proyecto</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-[#ffb4ab]" />
                      <span>Examen</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-[#87ceff]" />
                      <span>Tarea</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded bg-[#d7baff]" />
                      <span>Taller / Lab</span>
                    </div>
                  </div>
                </div>

                {/* 4. Grid de Calendario Mensual Completo (7 Columnas: Lunes a Domingo) */}
                <div className="bg-[#181818] rounded-xl overflow-hidden border border-[#2a2a2a] shadow-2xl">
                  {/* Encabezado de Días */}
                  <div className="grid grid-cols-7 border-b border-[#2a2a2a] bg-[#141414] text-center font-mono text-xs text-[#87948a] font-medium py-3">
                    <span>Lunes</span>
                    <span>Martes</span>
                    <span>Miércoles</span>
                    <span>Jueves</span>
                    <span>Viernes</span>
                    <span>Sábado</span>
                    <span>Domingo</span>
                  </div>

                  {/* Celdas del Calendario */}
                  <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#242424] bg-[#161616]">
                    {/* Días del Mes Anterior (Octubre) */}
                    {prevMonthDays.map(day => (
                      <div key={`prev-${day}`} className="min-h-[110px] p-2 bg-[#121212]/40 text-[#444] font-mono text-xs flex flex-col justify-between">
                        <span>{day}</span>
                      </div>
                    ))}

                    {/* Días de Noviembre (1 al 30) */}
                    {daysInMonth.map(day => {
                      const dayStr = day < 10 ? `0${day}` : `${day}`;
                      const fullDate = `2026-11-${dayStr}`;
                      const isToday = day === 9; // Lunes 09 Noviembre 2026

                      // Filtrar entregables para este día
                      const dayDeliverables = filteredDeliverables.filter(del => del.dueDate.startsWith(fullDate));

                      return (
                        <div 
                          key={day} 
                          className={`min-h-[110px] p-2.5 flex flex-col justify-between transition-colors relative group ${
                            isToday ? 'bg-[#70dba4]/5 ring-1 ring-inset ring-[#70dba4]/40' : 'hover:bg-[#1f1f1f]'
                          }`}
                        >
                          {/* Número del Día y Badge Hoy */}
                          <div className="flex items-center justify-between">
                            <span className={`font-mono text-xs font-semibold ${
                              isToday ? 'text-[#70dba4] font-bold' : 'text-[#bdcabf]'
                            }`}>
                              {dayStr}
                            </span>
                            {isToday && (
                              <span className="h-4 px-1.5 rounded-full bg-[#70dba4] text-[#003822] text-[9px] font-mono font-extrabold uppercase flex items-center">
                                HOY
                              </span>
                            )}
                          </div>

                          {/* Eventos / Entregas en el Día */}
                          <div className="flex flex-col gap-1.5 my-1.5 overflow-hidden">
                            {dayDeliverables.map(del => {
                              const info = getSourceForDeliverable(del);
                              const isExam = del.type.includes('exam');
                              const isProject = del.type === 'project';
                              const isWorkshop = del.type === 'workshop_lab';

                              const badgeColor = isExam 
                                ? 'bg-[#ffb4ab]/15 text-[#ffb4ab] border-[#ffb4ab]/30' 
                                : isProject 
                                  ? 'bg-[#70dba4]/15 text-[#70dba4] border-[#70dba4]/30' 
                                  : isWorkshop 
                                    ? 'bg-[#d7baff]/15 text-[#d7baff] border-[#d7baff]/30' 
                                    : 'bg-[#87ceff]/15 text-[#87ceff] border-[#87ceff]/30';

                              return (
                                <div 
                                  key={del.id}
                                  onClick={() => openEditDeliverableModal(del)}
                                  className={`p-1.5 rounded border text-[10px] font-mono leading-tight cursor-pointer hover:scale-[1.02] transition-transform ${badgeColor}`}
                                  title={`${del.title} - ${info.name}`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold uppercase tracking-wider text-[9px]">
                                      [{del.type === 'project' ? 'PROYECTO' : isExam ? 'EXAMEN' : isWorkshop ? 'TALLER' : 'TAREA'}]
                                    </span>
                                    <span>{del.dueDate.split(' ')[1] || '23:59'}</span>
                                  </div>
                                  <div className="font-semibold truncate text-white mt-0.5">
                                    {del.title}
                                  </div>
                                  <div className="text-[9px] opacity-80 truncate">
                                    {info.code}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="h-1" />
                        </div>
                      );
                    })}

                    {/* Días del Mes Siguiente (Diciembre) */}
                    {nextMonthDays.map(day => (
                      <div key={`next-${day}`} className="min-h-[110px] p-2 bg-[#121212]/40 text-[#444] font-mono text-xs flex flex-col justify-between">
                        <span>{day < 10 ? `0${day}` : day}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. Tabla Inferior: Base de Datos de Entregables a Punto de Vencer (Fiel a Stitch 45de29e2) */}
                <div className="flex flex-col gap-3 pt-4">
                  <div className="flex items-center justify-between pb-2 border-b border-[#2a2a2a]">
                    <div className="flex flex-col">
                      <h2 className="text-base font-bold text-white tracking-tight">
                        Base de Datos: Entregables a Punto de Vencer
                      </h2>
                      <span className="text-xs text-[#87948a] font-sans">
                        Asignaciones ordenadas cronológicamente con alerta de vencimiento
                      </span>
                    </div>

                    <span className="font-mono text-xs text-[#70dba4]">
                      {filteredDeliverables.length} Registros Activos
                    </span>
                  </div>

                  {/* Tabla Database */}
                  <div className="bg-[#1c1b1b] rounded-lg overflow-hidden border border-[#2a2a2a] shadow-lg">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse font-mono text-xs">
                        <thead>
                          <tr className="bg-[#161616] text-[#87948a] uppercase text-[11px] tracking-wider select-none border-b border-[#2a2a2a]">
                            <th className="py-3 px-4 font-medium w-[140px]">Urgencia</th>
                            <th className="py-3 px-4 font-medium w-[120px]">Tipo</th>
                            <th className="py-3 px-4 font-medium">Título del Entregable</th>
                            <th className="py-3 px-4 font-medium">Fuente / Origen</th>
                            <th className="py-3 px-4 font-medium w-[150px]">Fecha Límite</th>
                            <th className="py-3 px-4 font-medium w-[110px]">Ponderación</th>
                            <th className="py-3 px-4 font-medium text-right w-[140px]">Acción</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262626]">
                          {filteredDeliverables
                            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                            .map(del => {
                              const info = getSourceForDeliverable(del);
                              const isExam = del.type.includes('exam');
                              const isProject = del.type === 'project';
                              const isWorkshop = del.type === 'workshop_lab';

                              // Cálculo de días relativos
                              const dayNum = parseInt(del.dueDate.split('-')[2]?.split(' ')[0] || '15', 10);
                              const daysDiff = dayNum - 9; // Referencia al 09 Nov
                              const urgenciaText = daysDiff <= 0 
                                ? '¡Vence Hoy!' 
                                : daysDiff === 1 
                                  ? 'Vence Mañana' 
                                  : `Vence en ${daysDiff} días`;

                              return (
                                <tr key={del.id} className="hover:bg-[#222222] transition-colors group">
                                  {/* Urgencia */}
                                  <td className="py-3.5 px-4">
                                    <span className="inline-flex items-center gap-1.5 text-[#ffb4ab] text-[11px] font-semibold">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab] animate-pulse" />
                                      {urgenciaText}
                                    </span>
                                  </td>

                                  {/* Tipo */}
                                  <td className="py-3.5 px-4">
                                    <span className={`h-5 px-2 rounded font-mono text-[10px] font-bold uppercase inline-flex items-center ${
                                      isExam 
                                        ? 'bg-[#ffb4ab]/15 text-[#ffb4ab]' 
                                        : isProject 
                                          ? 'bg-[#70dba4]/15 text-[#70dba4]' 
                                          : isWorkshop 
                                            ? 'bg-[#d7baff]/15 text-[#d7baff]' 
                                            : 'bg-[#87ceff]/15 text-[#87ceff]'
                                    }`}>
                                      {del.type === 'project' ? 'PROYECTO' : isExam ? 'EXAMEN' : isWorkshop ? 'TALLER' : 'CURSO'}
                                    </span>
                                  </td>

                                  {/* Título */}
                                  <td className="py-3.5 px-4 font-medium text-white group-hover:text-[#70dba4] transition-colors">
                                    <div className="font-semibold text-sm leading-snug">{del.title}</div>
                                  </td>

                                  {/* Fuente / Origen */}
                                  <td className="py-3.5 px-4 text-[#bdcabf]">
                                    <div className="flex flex-col">
                                      <span className="text-white text-xs">{info.name}</span>
                                      <span className="text-[10px] text-[#87948a]">{info.subjectName}</span>
                                    </div>
                                  </td>

                                  {/* Fecha Límite */}
                                  <td className="py-3.5 px-4 text-[#bdcabf] font-mono text-xs">
                                    {del.dueDate}
                                  </td>

                                  {/* Ponderación */}
                                  <td className="py-3.5 px-4 font-mono text-xs text-[#70dba4] font-semibold">
                                    {del.weightPercentage ? `${del.weightPercentage}%` : 'Aprobatorio'}
                                  </td>

                                  {/* Acción */}
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={(e) => openEditDeliverableModal(del, e)}
                                        className="h-7 px-2.5 rounded bg-[#242424] hover:bg-[#333] text-[#bdcabf] hover:text-[#70dba4] transition-colors flex items-center gap-1 font-mono text-[11px]"
                                      >
                                        <Pencil className="w-3 h-3" />
                                        <span>Editar</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDeleteDeliverable(del.id, del.title, e)}
                                        className="h-7 w-7 rounded bg-[#242424] hover:bg-[#ffb4ab]/20 text-[#bdcabf] hover:text-[#ffb4ab] transition-colors flex items-center justify-center cursor-pointer"
                                        title="Eliminar entregable"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ========================================================================= */}
          {/* VISTA 6: ESTUDIO Y MAZOS DE FLASHCARDS (Por Carrera, Curso y Materia)      */}
          {/* ========================================================================= */}
          {currentView === 'estudio' && (
            <div className="flex flex-col gap-8">
              {/* Header Hero del Módulo de Estudio */}
              <div className="bg-[#1c1b1b] rounded-lg p-6 border border-[#2a2a2a] flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="h-[22px] px-2.5 rounded bg-[#70dba4]/15 text-[#70dba4] font-mono text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                        <Brain className="w-3.5 h-3.5" />
                        <span>Espacio de Repaso Activo</span>
                      </span>
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
                      Mazos de Flashcards & Active Recall
                    </h1>
                    <p className="text-xs text-[#bdcabf] max-w-2xl">
                      Organizados sistemáticamente por Carrera, Cursos Profesionales y Talleres Prácticos. Fortalece la retención a largo plazo evaluando tu nivel de dominio en cada materia.
                    </p>
                  </div>

                  {/* KPIs Rápidos de Retención */}
                  <div className="flex items-center gap-3">
                    <div className="bg-[#242424] px-4 py-2.5 rounded border border-[#2a2a2a] flex flex-col">
                      <span className="font-mono text-[10px] text-[#87948a] uppercase">Tarjetas Totales</span>
                      <span className="text-xl font-bold font-mono text-white mt-0.5">{allFlashcards.length}</span>
                    </div>
                    <div className="bg-[#242424] px-4 py-2.5 rounded border border-[#2a2a2a] flex flex-col">
                      <span className="font-mono text-[10px] text-[#87948a] uppercase">Dominadas</span>
                      <span className="text-xl font-bold font-mono text-[#70dba4] mt-0.5">
                        {allFlashcards.filter(f => f.masteryLevel === 2).length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Filtro por Categoría / Tipo de Fuente */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#2a2a2a]">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStudyFilterType('all')}
                      className={`h-8 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        studyFilterType === 'all' ? 'bg-[#70dba4] text-[#111111] font-bold' : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <span>Todos los Mazos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyFilterType('degree')}
                      className={`h-8 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        studyFilterType === 'degree' ? 'bg-[#70dba4] text-[#111111] font-bold' : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Carrera Universitaria</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyFilterType('course')}
                      className={`h-8 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        studyFilterType === 'course' ? 'bg-[#70dba4] text-[#111111] font-bold' : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Cursos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudyFilterType('workshop')}
                      className={`h-8 px-3 rounded font-mono text-xs transition-colors flex items-center gap-1.5 ${
                        studyFilterType === 'workshop' ? 'bg-[#70dba4] text-[#111111] font-bold' : 'bg-[#242424] text-[#bdcabf] hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Talleres</span>
                    </button>
                  </div>

                  <span className="font-mono text-xs text-[#87948a]">
                    Sistema Leitner de 3 Niveles (Nuevo • En Proceso • Dominado)
                  </span>
                </div>
              </div>

              {/* ========================================================================= */}
              {/* BLOQUE 1: CARRERA UNIVERSITARIA (Agrupada con sus Materias)              */}
              {/* ========================================================================= */}
              {(studyFilterType === 'all' || studyFilterType === 'degree') && (
                sources
                  .filter(source => source.type === 'degree')
                  .map(source => {
                    const sourceSubs = subjects.filter(sub => sub.sourceId === source.id);
                    if (sourceSubs.length === 0) return null;

                    return (
                      <div key={source.id} className="flex flex-col gap-4">
                        {/* Cabecera de Carrera */}
                        <div className="flex items-center justify-between pb-2 border-b border-[#2a2a2a]">
                          <div className="flex items-center gap-2.5">
                            <span className="h-6 px-2.5 rounded font-mono text-[10px] font-bold uppercase inline-flex items-center bg-[#70dba4]/15 text-[#70dba4]">
                              Carrera
                            </span>
                            <h2 className="text-lg font-bold text-white tracking-tight">{source.name}</h2>
                            {source.code && (
                              <span className="text-xs text-[#87948a] font-mono px-2 py-0.5 rounded bg-[#242424]">
                                {source.code}
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs text-[#87948a]">
                            {sourceSubs.length} Materias Registradas
                          </span>
                        </div>

                        {/* Grid de Mazos por Materia */}
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                          {sourceSubs.map(subject => {
                            const subClasses = allClasses.filter(c => c.subjectId === subject.id);
                            const classIdSet = new Set(subClasses.map(c => c.id));
                            const subCards = allFlashcards.filter(f => classIdSet.has(f.classId));
                            
                            const total = subCards.length;
                            const mastered = subCards.filter(c => c.masteryLevel === 2).length;
                            const learning = subCards.filter(c => c.masteryLevel === 1).length;
                            const newCards = subCards.filter(c => c.masteryLevel === 0).length;
                            const pctMastered = total > 0 ? Math.round((mastered / total) * 100) : 0;

                            return (
                              <div 
                                key={subject.id}
                                className="bg-[#1c1b1b] rounded-lg p-5 border border-[#2a2a2a] hover:border-[#383838] transition-all flex flex-col justify-between gap-5 group shadow-lg"
                              >
                                <div className="flex flex-col gap-3">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex flex-col">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-[#87ceff] font-semibold">{subject.code || 'MAT'}</span>
                                        <span className="text-[10px] font-mono text-[#87948a]">• {subject.period || 'Período Activo'}</span>
                                      </div>
                                      <h3 className="text-sm font-bold text-white group-hover:text-[#70dba4] transition-colors mt-0.5 line-clamp-1">
                                        {subject.name}
                                      </h3>
                                    </div>
                                    <div className="w-8 h-8 rounded bg-[#242424] flex items-center justify-center text-[#70dba4] shrink-0">
                                      <Brain className="w-4 h-4" />
                                    </div>
                                  </div>

                                  {/* Barra de Dominio */}
                                  <div className="flex flex-col gap-1.5 pt-1">
                                    <div className="flex items-center justify-between font-mono text-[11px]">
                                      <span className="text-[#bdcabf]">Nivel de Dominio</span>
                                      <span className="text-[#70dba4] font-semibold">{pctMastered}%</span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-[#131313] overflow-hidden flex">
                                      <div style={{ width: `${total > 0 ? (mastered / total) * 100 : 0}%` }} className="bg-[#70dba4] h-full" title="Dominadas" />
                                      <div style={{ width: `${total > 0 ? (learning / total) * 100 : 0}%` }} className="bg-[#87ceff] h-full" title="En Proceso" />
                                      <div style={{ width: `${total > 0 ? (newCards / total) * 100 : 0}%` }} className="bg-[#3a3a3a] h-full" title="Nuevas" />
                                    </div>
                                  </div>

                                  {/* Desglose de Tarjetas */}
                                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#242424] font-mono text-center">
                                    <div className="bg-[#141414] p-1.5 rounded">
                                      <span className="text-[10px] text-[#87948a] block">Nuevas</span>
                                      <span className="text-xs font-bold text-white">{newCards}</span>
                                    </div>
                                    <div className="bg-[#141414] p-1.5 rounded">
                                      <span className="text-[10px] text-[#87ceff] block">Repaso</span>
                                      <span className="text-xs font-bold text-[#87ceff]">{learning}</span>
                                    </div>
                                    <div className="bg-[#141414] p-1.5 rounded">
                                      <span className="text-[10px] text-[#70dba4] block">Dominadas</span>
                                      <span className="text-xs font-bold text-[#70dba4]">{mastered}</span>
                                    </div>
                                  </div>
                                </div>

                                {/* Acciones de Mazo */}
                                <div className="flex items-center justify-between pt-3 border-t border-[#2a2a2a]">
                                  <span className="font-mono text-xs text-[#bdcabf]">
                                    {total} {total === 1 ? 'Tarjeta' : 'Tarjetas'}
                                  </span>

                                  <button
                                    type="button"
                                    disabled={total === 0}
                                    onClick={() => startDeckStudy(subject.name, source.name, subCards)}
                                    className={`h-8 px-3.5 rounded font-mono text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                                      total > 0 
                                        ? 'bg-[#70dba4] hover:bg-[#8cf8bf] text-[#111111] cursor-pointer active:scale-95' 
                                        : 'bg-[#242424] text-[#666] cursor-not-allowed'
                                    }`}
                                  >
                                    <Play className="w-3.5 h-3.5 fill-current" />
                                    <span>{total > 0 ? 'Estudiar Mazo' : 'Sin Tarjetas'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
              )}

              {/* ========================================================================= */}
              {/* BLOQUE 2: CURSOS Y TALLERES INDIVIDUALES (Tratados directamente como Mazo) */}
              {/* Sin categorías generales: Cada curso o taller es su propio mazo directo    */}
              {/* ========================================================================= */}
              {(() => {
                const independentSources = sources.filter(s => {
                  if (s.type === 'degree') return false;
                  if (studyFilterType === 'all') return true;
                  return s.type === studyFilterType;
                });

                if (independentSources.length === 0) return null;

                return (
                  <div className="flex flex-col gap-4 pt-2">
                    <div className="flex items-center justify-between pb-2 border-b border-[#2a2a2a]">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#87ceff]" />
                        <h2 className="text-lg font-bold text-white tracking-tight">
                          Cursos y Talleres
                        </h2>
                      </div>
                      <span className="font-mono text-xs text-[#87948a]">
                        {independentSources.length} {independentSources.length === 1 ? 'Mazo Independiente' : 'Mazos Independientes'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {independentSources.map(source => {
                        const sourceSubs = subjects.filter(sub => sub.sourceId === source.id);
                        const sourceSubIds = new Set(sourceSubs.map(s => s.id));
                        const sourceClasses = allClasses.filter(c => sourceSubIds.has(c.subjectId));
                        const classIdSet = new Set(sourceClasses.map(c => c.id));
                        const sourceCards = allFlashcards.filter(f => classIdSet.has(f.classId));

                        const total = sourceCards.length;
                        const mastered = sourceCards.filter(c => c.masteryLevel === 2).length;
                        const learning = sourceCards.filter(c => c.masteryLevel === 1).length;
                        const newCards = sourceCards.filter(c => c.masteryLevel === 0).length;
                        const pctMastered = total > 0 ? Math.round((mastered / total) * 100) : 0;

                        const isCourse = source.type === 'course';

                        return (
                          <div 
                            key={source.id}
                            className="bg-[#1c1b1b] rounded-lg p-5 border border-[#2a2a2a] hover:border-[#383838] transition-all flex flex-col justify-between gap-5 group shadow-lg"
                          >
                            <div className="flex flex-col gap-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-col">
                                  <div className="flex items-center gap-2">
                                    <span className={`h-5 px-2 rounded font-mono text-[10px] font-bold uppercase inline-flex items-center ${
                                      isCourse ? 'bg-[#87ceff]/15 text-[#87ceff]' : 'bg-[#d7baff]/15 text-[#d7baff]'
                                    }`}>
                                      {isCourse ? 'Curso' : 'Taller'}
                                    </span>
                                    {source.code && (
                                      <span className="text-[10px] font-mono text-[#87948a] px-1.5 py-0.5 rounded bg-[#242424]">
                                        {source.code}
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="text-sm font-bold text-white group-hover:text-[#70dba4] transition-colors mt-1.5 leading-snug">
                                    {source.name}
                                  </h3>
                                  <span className="text-[11px] text-[#87948a] font-mono mt-0.5">
                                    {source.providerOrPlatform || (isCourse ? 'Certificación Profesional' : 'Masterclass Práctica')}
                                  </span>
                                </div>
                                <div className="w-8 h-8 rounded bg-[#242424] flex items-center justify-center text-[#87ceff] shrink-0">
                                  {isCourse ? <BookOpen className="w-4 h-4" /> : <Sparkles className="w-4 h-4 text-[#d7baff]" />}
                                </div>
                              </div>

                              {/* Barra de Dominio */}
                              <div className="flex flex-col gap-1.5 pt-1">
                                <div className="flex items-center justify-between font-mono text-[11px]">
                                  <span className="text-[#bdcabf]">Nivel de Dominio</span>
                                  <span className="text-[#70dba4] font-semibold">{pctMastered}%</span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-[#131313] overflow-hidden flex">
                                  <div style={{ width: `${total > 0 ? (mastered / total) * 100 : 0}%` }} className="bg-[#70dba4] h-full" title="Dominadas" />
                                  <div style={{ width: `${total > 0 ? (learning / total) * 100 : 0}%` }} className="bg-[#87ceff] h-full" title="En Proceso" />
                                  <div style={{ width: `${total > 0 ? (newCards / total) * 100 : 0}%` }} className="bg-[#3a3a3a] h-full" title="Nuevas" />
                                </div>
                              </div>

                              {/* Desglose de Tarjetas */}
                              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#242424] font-mono text-center">
                                <div className="bg-[#141414] p-1.5 rounded">
                                  <span className="text-[10px] text-[#87948a] block">Nuevas</span>
                                  <span className="text-xs font-bold text-white">{newCards}</span>
                                </div>
                                <div className="bg-[#141414] p-1.5 rounded">
                                  <span className="text-[10px] text-[#87ceff] block">Repaso</span>
                                  <span className="text-xs font-bold text-[#87ceff]">{learning}</span>
                                </div>
                                <div className="bg-[#141414] p-1.5 rounded">
                                  <span className="text-[10px] text-[#70dba4] block">Dominadas</span>
                                  <span className="text-xs font-bold text-[#70dba4]">{mastered}</span>
                                </div>
                              </div>
                            </div>

                            {/* Acciones de Mazo */}
                            <div className="flex items-center justify-between pt-3 border-t border-[#2a2a2a]">
                              <span className="font-mono text-xs text-[#bdcabf]">
                                {total} {total === 1 ? 'Tarjeta' : 'Tarjetas'}
                              </span>

                              <button
                                type="button"
                                disabled={total === 0}
                                onClick={() => startDeckStudy(source.name, isCourse ? 'Curso' : 'Taller', sourceCards)}
                                className={`h-8 px-3.5 rounded font-mono text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                                  total > 0 
                                    ? 'bg-[#70dba4] hover:bg-[#8cf8bf] text-[#111111] cursor-pointer active:scale-95' 
                                    : 'bg-[#242424] text-[#666] cursor-not-allowed'
                                }`}
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>{total > 0 ? 'Estudiar Mazo' : 'Sin Tarjetas'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </main>
      </div>

      {/* MODAL: NUEVA FUENTE */}
      {showNewSourceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form onSubmit={handleCreateSource} className="w-full max-w-md bg-[#1c1b1b] border border-[#2a2a2a] rounded-lg p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#f1f5f9]">Crear Fuente de Conocimiento</h2>
              <button type="button" onClick={() => setShowNewSourceModal(false)} className="text-[#bdcabf] hover:text-[#e5e2e1]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1">Nombre</label>
                <input
                  type="text"
                  required
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  placeholder="Ej: Licenciatura en Software o Curso de Go"
                  className="w-full h-8 px-3 rounded bg-[#242424] border border-[#2a2a2a] text-xs text-[#e5e2e1] outline-none focus:border-[#70dba4]"
                />
              </div>

              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1">Tipo de Fuente</label>
                <select
                  value={newSourceType}
                  onChange={(e: any) => setNewSourceType(e.target.value)}
                  className="w-full h-8 px-2 rounded bg-[#242424] border border-[#2a2a2a] text-xs text-[#e5e2e1] outline-none focus:border-[#70dba4]"
                >
                  <option value="degree">Carrera / Licenciatura (Con Créditos UC)</option>
                  <option value="course">Curso Online (Coursera, Udemy, etc. - Sin UC)</option>
                  <option value="workshop">Taller / Masterclass Práctico (Sin UC)</option>
                </select>
              </div>

              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1">Institución / Plataforma</label>
                <input
                  type="text"
                  value={newSourceProvider}
                  onChange={(e) => setNewSourceProvider(e.target.value)}
                  placeholder="Ej: Universidad, Coursera, Laboratorio ITM"
                  className="w-full h-8 px-3 rounded bg-[#242424] border border-[#2a2a2a] text-xs text-[#e5e2e1] outline-none focus:border-[#70dba4]"
                />
              </div>

              {newSourceType === 'degree' ? (
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1">Total Créditos (UC)</label>
                  <input
                    type="number"
                    value={newSourceCredits}
                    onChange={(e) => setNewSourceCredits(Number(e.target.value))}
                    className="w-full h-8 px-3 rounded bg-[#242424] border border-[#2a2a2a] text-xs text-[#e5e2e1] outline-none focus:border-[#70dba4]"
                  />
                </div>
              ) : (
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1">Horas Estimadas</label>
                  <input
                    type="number"
                    value={newSourceHours}
                    onChange={(e) => setNewSourceHours(Number(e.target.value))}
                    className="w-full h-8 px-3 rounded bg-[#242424] border border-[#2a2a2a] text-xs text-[#e5e2e1] outline-none focus:border-[#70dba4]"
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => setShowNewSourceModal(false)}
                className="px-3 py-1.5 rounded bg-[#242424] text-xs text-[#bdcabf] hover:text-[#e5e2e1]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-[#4eba86] hover:bg-[#5ecc95] text-[#0e0e0e] text-xs font-semibold"
              >
                Crear Fuente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Ver Todas las Materias de la Carrera (10 Cuatrimestres Completos) */}
      {showAllMateriasModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#1c1b1b] border border-[#2a2a2a] rounded-lg max-w-5xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-[#2a2a2a] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#f1f5f9] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#70dba4]" />
                  Malla Curricular Completa (10 Cuatrimestres Oficiales)
                </h3>
                <p className="text-xs text-[#87948a] font-mono mt-0.5">
                  Plan ING-DS • 39 asignaturas oficiales registradas • Selecciona cualquier materia para ingresar a su dashboard
                </p>
              </div>
              <button 
                onClick={() => setShowAllMateriasModal(false)}
                className="p-1.5 rounded-md text-[#87948a] hover:text-[#f1f5f9] hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Tabla con scroll de las 39 materias */}
            <div className="overflow-y-auto flex-1 p-5">
              <div className="space-y-6">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(cNum => {
                  const subsInCuatri = subjects.filter(s => (!activeDegree || s.sourceId === activeDegree.id) && s.period === `Cuatrimestre ${cNum}`);
                  if (subsInCuatri.length === 0) return null;

                  return (
                    <div key={cNum} className="space-y-2">
                      <div className="flex items-center gap-2 pb-1 border-b border-[#2a2a2a]">
                        <span className="font-mono text-xs font-bold text-[#70dba4] px-2 py-0.5 rounded bg-[#70dba4]/15">
                          Cuatrimestre {cNum}
                        </span>
                        <span className="text-xs text-[#87948a] font-mono">
                          ({subsInCuatri.length} materias)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {subsInCuatri.map(sub => {
                          const isCompleted = sub.status === 'completed';
                          const isActive = sub.status === 'active';

                          return (
                            <div
                              key={sub.id}
                              onClick={() => {
                                setShowAllMateriasModal(false);
                                openSubjectDashboard(sub);
                              }}
                              className="p-3 rounded-lg bg-[#201f1f] border border-[#2a2a2a] hover:border-[#70dba4] cursor-pointer transition-all flex items-center justify-between group"
                            >
                              <div className="flex flex-col min-w-0 pr-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[10px] text-[#70dba4]">{sub.code}</span>
                                  <span className={`text-[9px] font-mono px-1 rounded ${
                                    isCompleted ? 'bg-[#4eba86]/20 text-[#70dba4]' : isActive ? 'bg-[#87ceff]/20 text-[#87ceff]' : 'bg-[#333] text-[#888]'
                                  }`}>
                                    {isCompleted ? 'Aprobada' : isActive ? 'Cursando' : 'Disponible'}
                                  </span>
                                </div>
                                <span className="text-xs font-semibold text-[#f1f5f9] group-hover:text-[#70dba4] transition-colors truncate mt-1">
                                  {sub.name}
                                </span>
                                <span className="text-[11px] text-[#87948a] font-sans truncate">{sub.instructor || 'Profesor de Cátedra'}</span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 font-mono text-xs">
                                <span className={sub.currentGrade != null ? 'text-[#70dba4] font-bold' : 'text-[#87948a]'}>
                                  {sub.currentGrade != null ? `${sub.currentGrade} / 10` : '—'}
                                </span>
                                <ChevronRight className="w-4 h-4 text-[#87948a] group-hover:translate-x-0.5 transition-transform" />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#141414] border-t border-[#2a2a2a] flex items-center justify-between text-xs font-mono text-[#87948a]">
              <span>39 de 39 asignaturas oficiales cargadas desde el archivo de malla curricular</span>
              <button
                onClick={() => setShowAllMateriasModal(false)}
                className="px-4 py-1.5 rounded bg-[#2a2a2a] hover:bg-[#353535] text-[#f1f5f9] font-medium transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREAR NUEVA FLASHCARD */}
      {showNewFlashcardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form 
            onSubmit={handleCreateFlashcard} 
            className="w-full max-w-md bg-[#1c1b1b] border border-[#2a2a2a] rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#2a2a2a] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#70dba4]" />
                <h3 className="text-base font-bold text-white">Nueva Flashcard</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowNewFlashcardModal(false)}
                className="p-1 rounded text-[#bdcabf] hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1">
                  Pregunta / Concepto Clave
                </label>
                <textarea
                  required
                  rows={3}
                  value={newFcQuestion}
                  onChange={(e) => setNewFcQuestion(e.target.value)}
                  placeholder="Ej: ¿Qué principio SOLID establece que las clases hijas deben sustituir a sus clases base sin alterar el funcionamiento?"
                  className="w-full p-2.5 rounded bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] resize-none font-mono"
                />
              </div>

              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1">
                  Respuesta / Explicación Técnica
                </label>
                <textarea
                  required
                  rows={4}
                  value={newFcAnswer}
                  onChange={(e) => setNewFcAnswer(e.target.value)}
                  placeholder="Ej: El Principio de Sustitución de Liskov (LSP). Garantiza que una subclase extienda el comportamiento sin romper las invariantes del contrato original."
                  className="w-full p-2.5 rounded bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] resize-none font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setShowNewFlashcardModal(false)}
                className="px-3 py-1.5 rounded bg-[#2a2a2a] hover:bg-[#353535] text-xs font-mono text-[#bdcabf] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creatingFlashcard}
                className="px-4 py-1.5 rounded bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-colors shadow-sm disabled:opacity-50"
              >
                {creatingFlashcard ? 'Guardando...' : 'Crear Flashcard'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: AGENDAR NUEVO ENTREGABLE (PROYECTO / EXAMEN / TAREA) */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <form 
            onSubmit={handleScheduleDeliverable} 
            className="w-full max-w-lg bg-[#1c1b1b] border border-[#2a2a2a] rounded-xl p-6 flex flex-col gap-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#70dba4]/15 text-[#70dba4] flex items-center justify-center">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Agendar Nuevo Entregable</h3>
                  <p className="text-xs text-[#87948a] font-mono">Planifica un proyecto, examen o tarea en el calendario</p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowScheduleModal(false)}
                className="p-1.5 rounded-lg text-[#bdcabf] hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Alerta de Error si la hubiere */}
            {scheduleError && (
              <div className="p-3 rounded-lg bg-[#ffb4ab]/10 border border-[#ffb4ab]/30 flex items-start gap-2.5 text-[#ffb4ab] text-xs font-mono">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{scheduleError}</span>
              </div>
            )}

            <div className="flex flex-col gap-4">
              {/* Materia / Asignatura Asignada */}
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                  Materia / Asignatura <span className="text-[#ffb4ab]">*</span>
                </label>
                <select
                  required
                  value={scheduleSubjectId}
                  onChange={(e) => setScheduleSubjectId(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono cursor-pointer"
                >
                  <option value="" disabled>Selecciona una materia...</option>
                  {subjects
                    .filter(s => !activeDegree || s.sourceId === activeDegree.id)
                    .map(sub => (
                      <option key={sub.id} value={sub.id} className="bg-[#1c1b1b] text-white">
                        {sub.code ? `[${sub.code}] ` : ''}{sub.name} ({sub.period || 'Periodo'})
                      </option>
                    ))}
                </select>
              </div>

              {/* Título del Entregable */}
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                  Título del Entregable o Actividad <span className="text-[#ffb4ab]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={scheduleTitle}
                  onChange={(e) => setScheduleTitle(e.target.value)}
                  placeholder="Ej: Proyecto Integrador: Sistema de Microservicios con Fastify"
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                />
              </div>

              {/* Tipo de Entregable */}
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                  Categoría de Evaluación <span className="text-[#ffb4ab]">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setScheduleType('project')}
                    className={`py-2 px-3 rounded-lg border text-xs font-mono font-medium transition-all text-center ${
                      scheduleType === 'project'
                        ? 'bg-[#70dba4]/20 border-[#70dba4] text-[#70dba4] font-bold shadow-sm'
                        : 'bg-[#141414] border-[#2a2a2a] text-[#bdcabf] hover:border-[#353535]'
                    }`}
                  >
                    Proyecto
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleType('exam_midterm')}
                    className={`py-2 px-3 rounded-lg border text-xs font-mono font-medium transition-all text-center ${
                      scheduleType === 'exam_midterm'
                        ? 'bg-[#ffb4ab]/20 border-[#ffb4ab] text-[#ffb4ab] font-bold shadow-sm'
                        : 'bg-[#141414] border-[#2a2a2a] text-[#bdcabf] hover:border-[#353535]'
                    }`}
                  >
                    Parcial
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleType('exam_final')}
                    className={`py-2 px-3 rounded-lg border text-xs font-mono font-medium transition-all text-center ${
                      scheduleType === 'exam_final'
                        ? 'bg-[#ffb4ab]/20 border-[#ffb4ab] text-[#ffb4ab] font-bold shadow-sm'
                        : 'bg-[#141414] border-[#2a2a2a] text-[#bdcabf] hover:border-[#353535]'
                    }`}
                  >
                    Final
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleType('assignment')}
                    className={`py-2 px-3 rounded-lg border text-xs font-mono font-medium transition-all text-center ${
                      scheduleType === 'assignment'
                        ? 'bg-[#87ceff]/20 border-[#87ceff] text-[#87ceff] font-bold shadow-sm'
                        : 'bg-[#141414] border-[#2a2a2a] text-[#bdcabf] hover:border-[#353535]'
                    }`}
                  >
                    Tarea
                  </button>
                </div>
              </div>

              {/* Fecha Límite & Hora & Ponderación */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                    Fecha de Entrega <span className="text-[#ffb4ab]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                    Hora Límite
                  </label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>

                <div className="sm:col-span-1">
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1.5 font-medium">
                    Ponderación (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={scheduleWeight}
                    onChange={(e) => setScheduleWeight(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Footer con Acciones */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="px-4 py-2 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-xs font-mono text-[#bdcabf] hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={schedulingDeliverable}
                className="px-5 py-2 rounded-lg bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5 active:scale-95"
              >
                {schedulingDeliverable ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#003822] border-t-transparent rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 font-bold" />
                    <span>{editingDeliverable ? 'Guardar Cambios' : 'Confirmar y Agendar'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR MATERIA */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <form 
            onSubmit={handleSaveSubject} 
            className="w-full max-w-lg bg-[#1c1b1b] border border-[#2a2a2a] rounded-xl p-6 flex flex-col gap-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#70dba4]/15 text-[#70dba4] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingSubject ? 'Editar Asignatura / Materia' : 'Nueva Asignatura / Materia'}
                  </h3>
                  <p className="text-xs text-[#87948a] font-mono">
                    {editingSubject ? `Modificando ${editingSubject.name}` : 'Registra una materia en la malla curricular'}
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowSubjectModal(false)}
                className="p-1.5 rounded-lg text-[#bdcabf] hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3.5">
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                  Nombre de la Materia <span className="text-[#ffb4ab]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={subjName}
                  onChange={(e) => setSubjName(e.target.value)}
                  placeholder="Ej: Arquitectura de Software & Microservicios"
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Código Oficial (ING-DS)
                  </label>
                  <input
                    type="text"
                    value={subjCode}
                    onChange={(e) => setSubjCode(e.target.value)}
                    placeholder="Ej: ING-DS-011"
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Profesor / Instructor de Cátedra
                  </label>
                  <input
                    type="text"
                    value={subjInstructor}
                    onChange={(e) => setSubjInstructor(e.target.value)}
                    placeholder="Ej: Dr. Roberto Mendoza"
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Créditos (UC)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={subjCredits}
                    onChange={(e) => setSubjCredits(Number(e.target.value))}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono"
                  />
                </div>
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Periodo / Cuatrimestre
                  </label>
                  <select
                    value={subjPeriod}
                    onChange={(e) => setSubjPeriod(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(c => (
                      <option key={c} value={`Cuatrimestre ${c}`}>Cuatrimestre {c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Estado Actual
                  </label>
                  <select
                    value={subjStatus}
                    onChange={(e) => setSubjStatus(e.target.value as any)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono cursor-pointer"
                  >
                    <option value="active">Cursando (Activa)</option>
                    <option value="completed">Aprobada</option>
                    <option value="planned">Planificada</option>
                    <option value="failed">No Aprobada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                  Calificación Acumulada (0 - 10 pts)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={subjGrade}
                  onChange={(e) => setSubjGrade(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="Ej: 9.5 (o vacío si está en curso)"
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                />
              </div>
            </div>

            {/* Footer con Acciones */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setShowSubjectModal(false)}
                className="px-4 py-2 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-xs font-mono text-[#bdcabf] hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingSubject}
                className="px-5 py-2 rounded-lg bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5 active:scale-95"
              >
                {savingSubject ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#003822] border-t-transparent rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 font-bold" />
                    <span>{editingSubject ? 'Actualizar Materia' : 'Crear Materia'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREAR / EDITAR CLASE (CON GESTIÓN DE RECURSOS) */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <form 
            onSubmit={handleSaveClass} 
            className="w-full max-w-xl bg-[#1c1b1b] border border-[#2a2a2a] rounded-xl p-6 flex flex-col gap-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto"
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#70dba4]/15 text-[#70dba4] flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingClass ? `Editar Clase ${editingClass.sessionNumber}` : 'Nueva Clase / Sesión'}
                  </h3>
                  <p className="text-xs text-[#87948a] font-mono">
                    {selectedSubject?.name || 'Materia activa'}
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowClassModal(false)}
                className="p-1.5 rounded-lg text-[#bdcabf] hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                  Título de la Clase / Sesión <span className="text-[#ffb4ab]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={classTitle}
                  onChange={(e) => setClassTitle(e.target.value)}
                  placeholder="Ej: Principios SOLID: Responsabilidad Única e Inversión de Control"
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white placeholder:text-[#666] outline-none focus:border-[#70dba4] font-mono"
                />
              </div>

              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                  Fecha de la Sesión <span className="text-[#ffb4ab]">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={classDate}
                  onChange={(e) => setClassDate(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white outline-none focus:border-[#70dba4] font-mono"
                />
              </div>

              {/* SECCIÓN DE RECURSOS DIDÁCTICOS ADJUNTOS */}
              <div className="bg-[#141414] p-3.5 rounded-lg border border-[#2a2a2a] flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#70dba4] font-semibold flex items-center gap-1.5">
                    <FolderOpen className="w-4 h-4 text-[#87ceff]" />
                    Recursos Didácticos Adjuntos ({classResources.length})
                  </span>
                  <span className="text-[10px] text-[#87948a] font-mono">Archivos, Guías y Enlaces</span>
                </div>

                {/* Formulario rápido para agregar un recurso */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-[#2a2a2a]">
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      placeholder="Nombre del recurso (ej: Guía Teórica.pdf)"
                      value={newResName}
                      onChange={(e) => setNewResName(e.target.value)}
                      className="w-full p-2 rounded bg-[#1c1b1b] border border-[#2a2a2a] text-xs text-white font-mono placeholder:text-[#666] outline-none focus:border-[#70dba4]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={newResType}
                      onChange={(e) => setNewResType(e.target.value as any)}
                      className="w-full p-2 rounded bg-[#1c1b1b] border border-[#2a2a2a] text-xs text-white font-mono outline-none focus:border-[#70dba4]"
                    >
                      <option value="pdf">Documento PDF</option>
                      <option value="zip">Archivo ZIP / Código</option>
                      <option value="link">Enlace Externo</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Tamaño (ej: 2.4 MB)"
                      value={newResSize}
                      onChange={(e) => setNewResSize(e.target.value)}
                      className="w-full p-2 rounded bg-[#1c1b1b] border border-[#2a2a2a] text-xs text-white font-mono placeholder:text-[#666] outline-none focus:border-[#70dba4]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleAddResourceItem}
                      className="w-full h-full py-2 px-3 rounded bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-white text-xs font-mono font-semibold transition-colors flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 font-bold" />
                      <span>Agregar</span>
                    </button>
                  </div>
                </div>

                {/* Lista de recursos cargados */}
                <div className="flex flex-col gap-1.5 mt-1 max-h-36 overflow-y-auto">
                  {classResources.map((res) => (
                    <div key={res.id} className="flex items-center justify-between p-2 rounded bg-[#1c1b1b] border border-[#2a2a2a] text-xs font-mono">
                      <div className="flex items-center gap-2 truncate">
                        {res.type === 'pdf' ? <FileText className="w-3.5 h-3.5 text-[#ffb4ab]" /> : res.type === 'zip' ? <FolderArchive className="w-3.5 h-3.5 text-[#70dba4]" /> : <Paperclip className="w-3.5 h-3.5 text-[#87ceff]" />}
                        <span className="text-white truncate">{res.name}</span>
                        <span className="text-[10px] text-[#87948a]">({res.size || res.type})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveResourceItem(res.id)}
                        className="text-[#bdcabf] hover:text-[#ffb4ab] p-1 transition-colors"
                        title="Eliminar recurso"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {classResources.length === 0 && (
                    <p className="text-xs text-[#87948a] font-mono text-center py-2">
                      Sin recursos adjuntos para esta clase. Agrega guías o código arriba.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Footer con Acciones */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="px-4 py-2 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-xs font-mono text-[#bdcabf] hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingClass}
                className="px-5 py-2 rounded-lg bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5 active:scale-95"
              >
                {savingClass ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#003822] border-t-transparent rounded-full animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 font-bold" />
                    <span>{editingClass ? 'Actualizar Clase' : 'Crear Clase'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: GESTIÓN RÁPIDA DE RECURSOS DESDE EL DRAWER */}
      {showAddResourceModal && targetResourceClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <form 
            onSubmit={handleSaveQuickResources} 
            className="w-full max-w-lg bg-[#1c1b1b] border border-[#2a2a2a] rounded-xl p-6 flex flex-col gap-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#87ceff]/15 text-[#87ceff] flex items-center justify-center">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Gestionar Recursos Didácticos</h3>
                  <p className="text-xs text-[#87948a] font-mono">
                    Clase: {targetResourceClass.title}
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowAddResourceModal(false)}
                className="p-1.5 rounded-lg text-[#bdcabf] hover:text-white hover:bg-[#2a2a2a] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulario para agregar nuevo recurso */}
            <div className="flex flex-col gap-3">
              <div>
                <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                  Nombre del Documento o Recurso
                </label>
                <input
                  type="text"
                  placeholder="Ej: Ejercicios_Practicos_Clase.pdf"
                  value={newResName}
                  onChange={(e) => setNewResName(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white font-mono placeholder:text-[#666] outline-none focus:border-[#70dba4]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Tipo de Recurso
                  </label>
                  <select
                    value={newResType}
                    onChange={(e) => setNewResType(e.target.value as any)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white font-mono outline-none focus:border-[#70dba4]"
                  >
                    <option value="pdf">Documento PDF</option>
                    <option value="zip">Archivo ZIP / Código</option>
                    <option value="link">Enlace Web</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-xs text-[#bdcabf] block mb-1 font-medium">
                    Tamaño / Formato
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 3.2 MB"
                    value={newResSize}
                    onChange={(e) => setNewResSize(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs text-white font-mono placeholder:text-[#666] outline-none focus:border-[#70dba4]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddResourceItem}
                className="h-9 px-4 rounded-lg bg-[#2a2a2a] hover:bg-[#70dba4] hover:text-[#003822] text-white text-xs font-mono font-semibold transition-colors flex items-center justify-center gap-1.5 self-start"
              >
                <Plus className="w-3.5 h-3.5 font-bold" />
                <span>Agregar a la lista</span>
              </button>

              {/* Lista actual de recursos */}
              <div className="mt-2 flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                <span className="font-mono text-xs text-[#87948a] font-medium">Recursos a Guardar:</span>
                {classResources.map((res) => (
                  <div key={res.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[#141414] border border-[#2a2a2a] text-xs font-mono">
                    <div className="flex items-center gap-2 truncate">
                      {res.type === 'pdf' ? <FileText className="w-4 h-4 text-[#ffb4ab]" /> : res.type === 'zip' ? <FolderArchive className="w-4 h-4 text-[#70dba4]" /> : <Paperclip className="w-4 h-4 text-[#87ceff]" />}
                      <span className="text-white truncate font-medium">{res.name}</span>
                      <span className="text-[10px] text-[#87948a]">({res.size})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveResourceItem(res.id)}
                      className="text-[#bdcabf] hover:text-[#ffb4ab] p-1 transition-colors"
                      title="Eliminar recurso"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer con Acciones */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => setShowAddResourceModal(false)}
                className="px-4 py-2 rounded-lg bg-[#2a2a2a] hover:bg-[#353535] text-xs font-mono text-[#bdcabf] hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#70dba4] hover:bg-[#8cf8bf] text-[#003822] text-xs font-mono font-bold transition-all shadow-sm flex items-center gap-1.5 active:scale-95"
              >
                <Check className="w-4 h-4 font-bold" />
                <span>Guardar Recursos</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ESTUDIO INTERACTIVO DE MAZO DE FLASHCARDS (Active Recall Flip-Card) */}
      {studyModalOpen && activeDeckCards.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#1c1b1b] border border-[#2a2a2a] rounded-xl p-6 flex flex-col gap-5 shadow-2xl">
            {/* Header del Modal de Estudio */}
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2a2a]">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase text-[#70dba4] px-2 py-0.5 rounded bg-[#70dba4]/15 font-semibold">
                    {activeDeckSubject}
                  </span>
                  <span className="font-mono text-xs text-[#87948a]">• {activeDeckTitle}</span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">
                  Sesión de Estudio Activo
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#bdcabf] bg-[#242424] px-2.5 py-1 rounded">
                  Tarjeta {currentCardIndex + 1} de {activeDeckCards.length}
                </span>
                <button
                  type="button"
                  onClick={() => setStudyModalOpen(false)}
                  className="text-[#bdcabf] hover:text-white p-1 rounded hover:bg-[#2a2a2a] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Barra de Progreso del Mazo */}
            <div className="w-full h-1.5 rounded-full bg-[#131313] overflow-hidden">
              <div 
                className="h-full bg-[#70dba4] transition-all duration-300"
                style={{ width: `${((currentCardIndex + 1) / activeDeckCards.length) * 100}%` }}
              />
            </div>

            {/* Tarjeta Interactiva (Flip Card) */}
            {(() => {
              const currentCard = activeDeckCards[currentCardIndex];
              return (
                <div 
                  onClick={() => setIsFlipped(prev => !prev)}
                  className="min-h-[260px] p-8 rounded-xl bg-[#201f1f] border-2 border-dashed border-[#333] hover:border-[#70dba4]/50 cursor-pointer transition-all flex flex-col justify-between select-none relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#87948a] uppercase flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-[#70dba4] group-hover:rotate-180 transition-transform duration-500" />
                      <span>{isFlipped ? 'RESPUESTA' : 'PREGUNTA (Haz clic para voltear)'}</span>
                    </span>

                    <span className={`font-mono text-[10px] px-2 py-0.5 rounded ${
                      currentCard.masteryLevel === 2 
                        ? 'bg-[#70dba4]/15 text-[#70dba4]' 
                        : currentCard.masteryLevel === 1 
                          ? 'bg-[#87ceff]/15 text-[#87ceff]' 
                          : 'bg-[#333] text-[#87948a]'
                    }`}>
                      {currentCard.masteryLevel === 2 ? 'Dominado' : currentCard.masteryLevel === 1 ? 'En Aprendizaje' : 'Nueva'}
                    </span>
                  </div>

                  <div className="py-6 flex items-center justify-center text-center">
                    {!isFlipped ? (
                      <p className="text-lg md:text-xl font-medium text-white leading-relaxed max-w-xl">
                        {currentCard.question}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <p className="text-base md:text-lg text-[#bdcabf] leading-relaxed max-w-xl">
                          {currentCard.answer}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="text-center font-mono text-[11px] text-[#87948a]">
                    {!isFlipped ? 'Toca cualquier parte de la tarjeta para ver la solución' : 'Califica qué tan bien la recordaste abajo'}
                  </div>
                </div>
              );
            })()}

            {/* Botones de Calificación y Feedback */}
            <div className="flex flex-col gap-3 pt-2">
              <span className="font-mono text-xs text-[#bdcabf] text-center">¿Cómo te fue con esta tarjeta?</span>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleGradeCard(0)}
                  className="h-10 px-3 rounded-lg bg-[#242424] hover:bg-[#ffb4ab]/20 text-[#ffb4ab] border border-[#ffb4ab]/30 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Repetir (Difícil)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGradeCard(1)}
                  className="h-10 px-3 rounded-lg bg-[#242424] hover:bg-[#87ceff]/20 text-[#87ceff] border border-[#87ceff]/30 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>En Proceso (Regular)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGradeCard(2)}
                  className="h-10 px-3 rounded-lg bg-[#242424] hover:bg-[#70dba4]/20 text-[#70dba4] border border-[#70dba4]/30 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Dominada (Fácil)</span>
                </button>
              </div>
            </div>

            {/* Controles de Navegación Manual */}
            <div className="flex items-center justify-between pt-3 border-t border-[#2a2a2a] font-mono text-xs">
              <button
                type="button"
                disabled={currentCardIndex === 0}
                onClick={() => {
                  setCurrentCardIndex(prev => Math.max(0, prev - 1));
                  setIsFlipped(false);
                }}
                className="px-3 py-1.5 rounded bg-[#242424] text-[#bdcabf] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Anterior</span>
              </button>

              <button
                type="button"
                disabled={currentCardIndex === activeDeckCards.length - 1}
                onClick={() => {
                  setCurrentCardIndex(prev => Math.min(activeDeckCards.length - 1, prev + 1));
                  setIsFlipped(false);
                }}
                className="px-3 py-1.5 rounded bg-[#242424] text-[#bdcabf] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
