import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
} from 'firebase/firestore';
import {
  Crown,
  Palette,
  Copy,
  Link2,
  QrCode,
  Users,
  Plus,
  Trash2,
  Undo2,
  Eraser,
  Send,
  Eye,
  RefreshCw,
  Trophy,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle2,
  Sparkles,
  LogOut,
  BookOpen,
} from 'lucide-react';

// =====================================================================
// 1. CONFIGURAÇÃO DO FIREBASE (SUPORTE A .ENV DO VITE + FALLBACK PREVIEW)
// =====================================================================
function resolveFirebaseConfig() {
  // 1) Variáveis de ambiente Vite (.env no Coolify / local)
  let env = {};
  try {
    env = import.meta.env || {};
  } catch {
    env = {};
  }

  if (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID) {
    return {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    };
  }

  // 2) Fallback para ambiente de prévia (__firebase_config)
  if (typeof window !== 'undefined' && window.__firebase_config) {
    return typeof window.__firebase_config === 'string'
      ? JSON.parse(window.__firebase_config)
      : window.__firebase_config;
  }
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    return typeof __firebase_config === 'string'
      ? JSON.parse(__firebase_config)
      : __firebase_config;
  }

  return null;
}

const resolvedAppId = (() => {
  try {
    if (import.meta.env?.VITE_APP_ID) return import.meta.env.VITE_APP_ID;
  } catch {
    // ignore
  }
  if (typeof __app_id !== 'undefined' && __app_id) return __app_id;
  return 'segue-o-fluxo-app';
})();

const firebaseConfig = resolveFirebaseConfig();
let firebaseApp = null;
let auth = null;
let db = null;

if (firebaseConfig) {
  firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
}

// =====================================================================
// 2. BARALHO PADRÃO (55 PERGUNTAS EM PORTUGUÊS)
// =====================================================================
const DEFAULT_QUESTIONS = [
  'Qual o melhor sabor de pizza?',
  'O que não pode faltar em um churrasco?',
  'Um animal que seria um péssimo pet',
  'Qual o pior sabor de sorvete?',
  'Uma coisa que todo mundo leva para a praia',
  'Um filme que todo mundo já assistiu',
  'O que você faria se ganhasse na Mega-Sena hoje?',
  'Uma desculpa clássica para chegar atrasado',
  'Qual o melhor salgadinho de festa?',
  'Algo que sempre acaba na pior hora',
  'Uma música que todo mundo canta no chuveiro',
  'Um superpoder que seria muito útil no dia a dia',
  'Qual o melhor doce brasileiro?',
  'Uma coisa que irrita muito no trânsito',
  'Um objeto que sempre some dentro de casa',
  'Qual o melhor dia da semana?',
  'Uma profissão muito difícil',
  'O que não pode faltar na geladeira?',
  'Um desenho animado marcante da infância',
  'Qual o pior presente que alguém pode ganhar?',
  'Um lugar perfeito para viajar nas férias',
  'Uma comida que combina com tudo',
  'Qual o melhor sabor de pastel de feira?',
  'Algo que dá muito medo à noite',
  'Uma coisa que todo brasileiro faz',
  'Qual o melhor jogo de celular ou videogame?',
  'Um eletrodoméstico impossível de viver sem',
  'Uma fruta que quase todo mundo gosta',
  'Qual o pior horário do dia?',
  'Uma coisa que você sempre esquece no mercado',
  'Um prato típico de domingo em família',
  'Qual o melhor sabor de bolo?',
  'Algo que se faz em uma fila demorada',
  'Um esporte popular no Brasil',
  'Qual o melhor feriado do ano?',
  'Uma palavra que você fala demais',
  'Um item indispensável em uma festa',
  'Qual o pior clima para sair de casa?',
  'Um personagem de filme ou série famoso',
  'Uma bebida que não pode faltar no calor',
  'Qual a melhor parte de ir ao cinema?',
  'Um cheiro que dá muita fome na hora',
  'Uma coisa cara que quase todo mundo quer ter',
  'Qual o melhor acompanhamento para arroz e feijão?',
  'Algo que você sempre deixa para amanhã',
  'Um nome de cachorro muito comum',
  'Uma coisa que estraga o humor na hora',
  'Qual o melhor sabor de refrigerante ou suco?',
  'Um aplicativo que você abre todo dia',
  'Uma coisa que não dá pra fazer só uma vez',
  'Qual o melhor lugar da casa?',
  'Uma comida de festa junina favorita',
  'Algo que todo mundo gosta de ganhar de graça',
  'Um país que você adoraria conhecer',
  'Qual o melhor motivo para faltar no trabalho/aula?',
];

const PEN_COLORS = [
  { hex: '#0f172a', label: 'Preto', bg: 'bg-slate-900' },
  { hex: '#0284c7', label: 'Azul', bg: 'bg-sky-600' },
  { hex: '#e11d48', label: 'Vermelho', bg: 'bg-rose-600' },
  { hex: '#f97316', label: 'Laranja', bg: 'bg-orange-500' },
];

// =====================================================================
// 3. UTILITÁRIOS
// =====================================================================
function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  return code;
}

function getRoomShareUrl(code) {
  if (typeof window === 'undefined') return `?sala=${code}`;
  return `${window.location.origin}${window.location.pathname}?sala=${encodeURIComponent(code)}`;
}

async function copyToClipboard(text) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback abaixo
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return true;
  } catch {
    return false;
  }
}

// =====================================================================
// 4. COMPONENTE: QR CODE (Usa qrcode.js via CDN ou API leve de imagem)
// =====================================================================
function RoomQRCode({ code, size = 148 }) {
  const url = useMemo(() => getRoomShareUrl(code), [code]);
  const qrImgSrc = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=8&data=${encodeURIComponent(url)}`;

  return (
    <div className="bg-white p-2 rounded-2xl shadow-md inline-flex items-center justify-center border border-cyan-100">
      <img
        src={qrImgSrc}
        alt={`QR Code da sala ${code}`}
        width={size}
        height={size}
        className="rounded-xl block"
      />
    </div>
  );
}

// =====================================================================
// 5. COMPONENTE: CONFETE DO PÓDIO
// =====================================================================
function ConfettiOverlay() {
  const pieces = useMemo(() => {
    const colors = ['#06b6d4', '#0d9488', '#f97316', '#fb7185', '#facc15', '#ffffff'];
    return Array.from({ length: 48 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      bg: colors[i % colors.length],
      duration: `${2.2 + Math.random() * 2.2}s`,
      delay: `${Math.random() * 0.9}s`,
    }));
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute -top-4 w-2.5 h-3.5 rounded-sm opacity-90"
          style={{
            left: p.left,
            backgroundColor: p.bg,
            animation: `sfConfetti ${p.duration} linear ${p.delay} forwards`,
          }}
        />
      ))}
    </div>
  );
}

// =====================================================================
// 6. COMPONENTE: LOUSA DIGITAL (HTML5 Canvas + Pointer Events)
// =====================================================================
function Whiteboard({ resetKey, onSubmit, disabled, initialDrawing = null }) {
  const canvasRef = useRef(null);
  const historyRef = useRef([]);
  const isDrawingRef = useRef(false);

  const [color, setColor] = useState('#0f172a');
  const [isEraser, setIsEraser] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  const clearBoard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width || canvas.width, rect.height || canvas.height);
    historyRef.current = [];
    setHasDrawn(false);
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const prev = hasDrawn ? canvas.toDataURL('image/png') : null;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (prev) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
      img.src = prev;
    }
  }, [hasDrawn]);

  // Limpa automaticamente sempre que a rodada ou pergunta mudar
  useEffect(() => {
    resizeCanvas();
    clearBoard();
    if (initialDrawing) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const rect = canvas.getBoundingClientRect();
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, rect.width, rect.height);
          ctx.drawImage(img, 0, 0, rect.width, rect.height);
          historyRef.current = [initialDrawing];
          setHasDrawn(true);
        };
        img.src = initialDrawing;
      }
    }
  }, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const handleResize = () => resizeCanvas();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [resizeCanvas]);

  const getPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e) => {
    if (disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    canvas.setPointerCapture(e.pointerId);
    historyRef.current.push(canvas.toDataURL('image/png'));
    if (historyRef.current.length > 25) historyRef.current.shift();

    isDrawingRef.current = true;
    setHasDrawn(true);

    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.strokeStyle = isEraser ? '#ffffff' : color;
    ctx.lineWidth = isEraser ? 20 : 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current || disabled) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.closePath();
  };

  const handleUndo = () => {
    const prevData = historyRef.current.pop();
    if (!prevData) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.drawImage(img, 0, 0, rect.width, rect.height);
    };
    img.src = prevData;
  };

  const handleSend = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const tmp = document.createElement('canvas');
    const size = 280;
    tmp.width = size;
    tmp.height = size;
    const tctx = tmp.getContext('2d');
    tctx.fillStyle = '#ffffff';
    tctx.fillRect(0, 0, size, size);
    tctx.drawImage(canvas, 0, 0, size, size);
    onSubmit(tmp.toDataURL('image/jpeg', 0.65), canvas.toDataURL('image/png'));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-white rounded-3xl p-2.5 shadow-md border-2 border-cyan-200 flex flex-col gap-2">
        <div className="relative w-full aspect-square max-h-[340px] bg-white rounded-2xl border-2 border-dashed border-slate-200 overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block touch-none select-none cursor-crosshair"
          />
          {!hasDrawn && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-slate-400 font-bold text-xl select-none">
              Escreva ou desenhe aqui ✍️
            </div>
          )}
        </div>

        {/* Ferramentas da lousa */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {PEN_COLORS.map((c) => {
              const active = !isEraser && color === c.hex;
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setIsEraser(false);
                    setColor(c.hex);
                  }}
                  aria-label={c.label}
                  className={`w-10 h-10 rounded-full ${c.bg} transition ${
                    active ? 'ring-2 ring-offset-2 ring-cyan-500 scale-105' : 'opacity-75'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              title="Borracha"
              className={`w-11 h-11 rounded-xl flex items-center justify-center border active:scale-95 transition ${
                isEraser
                  ? 'bg-cyan-50 border-cyan-400 text-cyan-700 ring-2 ring-cyan-400/50'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
              }`}
            >
              <Eraser size={18} />
            </button>
            <button
              type="button"
              onClick={handleUndo}
              title="Desfazer"
              className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center active:scale-95 transition"
            >
              <Undo2 size={18} />
            </button>
            <button
              type="button"
              onClick={clearBoard}
              title="Limpar tudo"
              className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center active:scale-95 transition"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSend}
        disabled={disabled}
        className="w-full py-4 rounded-3xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-bold text-lg shadow-lg shadow-orange-500/25 active:scale-[0.98] transition flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <Send size={20} /> Enviar Lousa
      </button>
    </div>
  );
}

// =====================================================================
// 7. COMPONENTE PRINCIPAL: APP
// =====================================================================
export default function App() {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState(
    db ? 'Conectando ao servidor...' : 'Configure as variáveis VITE_FIREBASE_* no .env'
  );

  // Estado da sala e partida
  const [roomCode, setRoomCode] = useState(null);
  const [roomData, setRoomData] = useState(null);
  const [players, setPlayers] = useState([]);
  const [myName, setMyName] = useState('');
  const [hostPeekWaiting, setHostPeekWaiting] = useState(false);
  const usedQuestionsRef = useRef([]);
  const lastFishRef = useRef(0);
  const [fishPop, setFishPop] = useState(false);

  // Modais e inputs
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Editar lousa após o envio (janela de 5 segundos)
  const [editingBoard, setEditingBoard] = useState(false);
  const [editCountdown, setEditCountdown] = useState(0);
  const boardBackupRef = useRef(null);
  const editTimerRef = useRef(null);

  const stopEditWindow = useCallback(() => {
    if (editTimerRef.current) {
      clearInterval(editTimerRef.current);
      editTimerRef.current = null;
    }
    setEditCountdown(0);
  }, []);

  const startEditWindow = useCallback(() => {
    if (editTimerRef.current) clearInterval(editTimerRef.current);
    setEditCountdown(5);
    editTimerRef.current = setInterval(() => {
      setEditCountdown((sec) => {
        if (sec <= 1) {
          clearInterval(editTimerRef.current);
          editTimerRef.current = null;
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
  }, []);

  // PWA: prompt de instalação ("Adicionar à tela de início")
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsStandalone(
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator.standalone === true
    );
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } catch {
      // ignore
    }
    setInstallPrompt(null);
  };
  const [hostNameInput, setHostNameInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinNameInput, setJoinNameInput] = useState('');
  const [customQuestionInput, setCustomQuestionInput] = useState('');

  // Toasts
  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((msg, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  // Referências Firestore (Strict Paths)
  const getRoomDocRef = useCallback(
    (code) => doc(db, 'artifacts', resolvedAppId, 'public', 'data', 'sf_rooms', code),
    []
  );
  const getPlayersColRef = useCallback(
    (code) => collection(db, 'artifacts', resolvedAppId, 'public', 'data', 'sf_rooms', code, 'players'),
    []
  );
  const getPlayerDocRef = useCallback(
    (code, uid) => doc(db, 'artifacts', resolvedAppId, 'public', 'data', 'sf_rooms', code, 'players', uid),
    []
  );

  // 1) Autenticação Firebase (Regra 3: auth antes de queries)
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Erro na autenticação:', err);
        setAuthStatus('Erro de conexão. Verifique as regras do Firebase.');
      }
    };
    initAuth();

    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) setAuthStatus('Pronto para jogar! • Sincronização ativa');
    });
    return () => unsub();
  }, []);

  // 2) Auto-preenchimento do código pela URL ?sala=XXXX
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sala = params.get('sala');
    if (sala) {
      const clean = sala.trim().toUpperCase().slice(0, 4);
      if (clean) {
        setJoinCodeInput(clean);
        setShowJoinModal(true);
      }
    }
  }, []);

  // Limpa o timer da janela de edição ao desmontar / trocar de rodada
  useEffect(() => () => {
    if (editTimerRef.current) clearInterval(editTimerRef.current);
  }, []);

  useEffect(() => {
    if (editTimerRef.current) {
      clearInterval(editTimerRef.current);
      editTimerRef.current = null;
    }
    setEditCountdown(0);
    setEditingBoard(false);
    boardBackupRef.current = null;
  }, [roomData?.round, roomData?.currentQuestion]);

  // 2.5) Retomar a sala após recarregar a página (ex.: abrir a câmera p/ ler o QR)
  useEffect(() => {
    if (!user || roomCode || !db) return;
    let saved = null;
    try {
      saved = JSON.parse(window.sessionStorage.getItem('sf_room') || 'null');
    } catch {
      saved = null;
    }
    if (!saved?.code) return;
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(getRoomDocRef(saved.code));
        if (!snap.exists() || cancelled) {
          window.sessionStorage.removeItem('sf_room');
          return;
        }
        if (snap.data().hostId !== user.uid) {
          const pSnap = await getDoc(getPlayerDocRef(saved.code, user.uid));
          if (!pSnap.exists() || cancelled) {
            window.sessionStorage.removeItem('sf_room');
            return;
          }
        }
        setMyName(saved.name || '');
        lastFishRef.current = 0;
        setRoomCode(saved.code);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, roomCode]);

  // 3) Listeners da sala e jogadores
  useEffect(() => {
    if (!user || !roomCode || !db) return;

    const unsubRoom = onSnapshot(
      getRoomDocRef(roomCode),
      (snap) => {
        if (!snap.exists()) {
          showToast('A sala foi encerrada.', 'warn');
          setRoomCode(null);
          setRoomData(null);
          setPlayers([]);
          return;
        }
        const nextData = snap.data();
        setRoomData((prev) => {
          if (
            prev &&
            nextData.phase === 'playing' &&
            (prev.round !== nextData.round || prev.currentQuestion !== nextData.currentQuestion)
          ) {
            setHostPeekWaiting(false);
          }
          return nextData;
        });
      },
      (err) => {
        console.error('Erro room snapshot:', err);
      }
    );

    const unsubPlayers = onSnapshot(
      query(getPlayersColRef(roomCode)),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setPlayers(list);

        const me = list.find((p) => p.id === user.uid);
        if (me) {
          const count = me.fish || 0;
          if (count > lastFishRef.current) {
            showToast('Você ganhou +1 Peixe! 🐟', 'fish');
            setFishPop(true);
            setTimeout(() => setFishPop(false), 650);
          } else if (count < lastFishRef.current) {
            showToast('Anfitrião removeu 1 peixe seu! ✨', 'info');
          }
          lastFishRef.current = count;
        }
      },
      (err) => {
        console.error('Erro players snapshot:', err);
      }
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [user, roomCode, getRoomDocRef, getPlayersColRef, showToast]);

  // Dados derivados
  const isHost = Boolean(roomData && user && roomData.hostId === user.uid);
  const amIPlaying = !isHost || roomData?.hostPlays !== false;
  const me = players.find((p) => p.id === user?.uid);
  const submittedCount = players.filter((p) => p.submitted).length;
  const remaining = Math.max(0, players.length - submittedCount);
  const sortedByFish = useMemo(
    () => [...players].sort((a, b) => (a.fish || 0) - (b.fish || 0)),
    [players]
  );
  const minFish = sortedByFish.length ? sortedByFish[0].fish || 0 : 0;
  const winners = sortedByFish.filter((p) => (p.fish || 0) === minFish);
  const rankOf = (p) => 1 + players.filter((o) => (o.fish || 0) < (p.fish || 0)).length;

  // =====================================================================
  // 8. AÇÕES DO JOGO
  // =====================================================================
  const pickNextQuestion = (custom = []) => {
    const pool = [...DEFAULT_QUESTIONS, ...custom];
    let available = pool.filter((q) => !usedQuestionsRef.current.includes(q));
    if (available.length === 0) {
      usedQuestionsRef.current = [];
      available = pool;
    }
    const chosen = available[Math.floor(Math.random() * available.length)];
    usedQuestionsRef.current.push(chosen);
    return chosen;
  };

  const handleCreateRoom = async () => {
    if (!db || !user) return showToast('Aguarde a conexão com o servidor.', 'warn');
    const name = hostNameInput.trim();
    if (!name) return showToast('Digite seu apelido!', 'error');

    const code = generateRoomCode();
    try {
      await setDoc(getRoomDocRef(code), {
        hostId: user.uid,
        hostName: name,
        hostPlays: true,
        phase: 'lobby',
        round: 0,
        currentQuestion: '',
        customQuestions: [],
        createdAt: Date.now(),
      });

      await setDoc(getPlayerDocRef(code, user.uid), {
        name,
        fish: 0,
        roundFishDelta: 0,
        submitted: false,
        drawing: null,
      });

      setMyName(name);
      lastFishRef.current = 0;
      try {
        window.sessionStorage.setItem('sf_room', JSON.stringify({ code, name }));
      } catch {
        // ignore
      }
      setRoomCode(code);
      setShowCreateModal(false);
    } catch (e) {
      console.error(e);
      showToast('Erro ao criar sala.', 'error');
    }
  };

  const handleJoinRoom = async () => {
    if (!db || !user) return showToast('Aguarde a conexão com o servidor.', 'warn');
    const code = joinCodeInput.trim().toUpperCase();
    const name = joinNameInput.trim();
    if (code.length !== 4) return showToast('Digite o código de 4 letras!', 'error');
    if (!name) return showToast('Digite seu apelido!', 'error');

    try {
      const snap = await getDoc(getRoomDocRef(code));
      if (!snap.exists()) return showToast('Sala não encontrada!', 'error');

      await setDoc(getPlayerDocRef(code, user.uid), {
        name,
        fish: 0,
        roundFishDelta: 0,
        submitted: false,
        drawing: null,
      });

      setMyName(name);
      lastFishRef.current = 0;
      try {
        window.sessionStorage.setItem('sf_room', JSON.stringify({ code, name }));
      } catch {
        // ignore
      }
      setRoomCode(code);
      setShowJoinModal(false);
    } catch (e) {
      console.error(e);
      showToast('Erro ao entrar na sala.', 'error');
    }
  };

  const handleLeaveRoom = async () => {
    if (db && user && roomCode && !isHost) {
      try {
        await deleteDoc(getPlayerDocRef(roomCode, user.uid));
      } catch {
        // ignore
      }
    }
    setRoomCode(null);
    setRoomData(null);
    setPlayers([]);
    setHostPeekWaiting(false);
    lastFishRef.current = 0;
    try {
      window.sessionStorage.removeItem('sf_room');
    } catch {
      // ignore
    }
  };

  const handleToggleHostPlay = async () => {
    if (!roomData || !roomCode || !user) return;
    const newVal = !(roomData.hostPlays !== false);
    await updateDoc(getRoomDocRef(roomCode), { hostPlays: newVal });
    if (newVal) {
      await setDoc(getPlayerDocRef(roomCode, user.uid), {
        name: myName || roomData.hostName || 'Anfitrião',
        fish: 0,
        roundFishDelta: 0,
        submitted: false,
        drawing: null,
      });
    } else {
      await deleteDoc(getPlayerDocRef(roomCode, user.uid));
    }
  };

  const handleAddCustomQuestion = async () => {
    const q = customQuestionInput.trim();
    if (!q || !roomCode) return;
    const current = roomData?.customQuestions || [];
    await updateDoc(getRoomDocRef(roomCode), { customQuestions: [...current, q] });
    setCustomQuestionInput('');
    showToast('Pergunta adicionada! 🃏');
  };

  const handleRemoveCustomQuestion = async (index) => {
    const current = roomData?.customQuestions || [];
    await updateDoc(getRoomDocRef(roomCode), {
      customQuestions: current.filter((_, i) => i !== index),
    });
  };

  const startNewRound = async (isFirst = false) => {
    if (!roomData || !roomCode) return;
    const nextQuestion = pickNextQuestion(roomData.customQuestions || []);
    const nextRound = isFirst ? 1 : (roomData.round || 1) + 1;

    await Promise.all(
      players.map((p) =>
        updateDoc(getPlayerDocRef(roomCode, p.id), {
          submitted: false,
          drawing: null,
          roundFishDelta: 0,
        })
      )
    );

    await updateDoc(getRoomDocRef(roomCode), {
      phase: 'playing',
      round: nextRound,
      currentQuestion: nextQuestion,
    });
    setHostPeekWaiting(false);
  };

  const handleStartGame = async () => {
    if (players.length === 0) {
      return showToast('Aguarde pelo menos 1 jogador entrar na sala!', 'warn');
    }
    await startNewRound(true);
  };

  const handleSkipQuestion = async () => {
    if (!roomData || !roomCode) return;
    const nextQuestion = pickNextQuestion(roomData.customQuestions || []);
    await Promise.all(
      players.map((p) =>
        updateDoc(getPlayerDocRef(roomCode, p.id), {
          submitted: false,
          drawing: null,
        })
      )
    );
    await updateDoc(getRoomDocRef(roomCode), { currentQuestion: nextQuestion });
    showToast('Pergunta trocada! Lousas limpas 🧹');
  };

  const handleSubmitBoard = async (dataUrl, fullPng) => {
    if (!user || !roomCode) return;
    const wasEditing = editingBoard;
    if (fullPng) boardBackupRef.current = fullPng;
    await updateDoc(getPlayerDocRef(roomCode, user.uid), {
      drawing: dataUrl,
      submitted: true,
    });
    setEditingBoard(false);
    showToast(wasEditing ? 'Lousa atualizada! 🚀' : 'Lousa enviada! 🚀');
    startEditWindow();
  };

  const handleEditBoard = () => {
    stopEditWindow();
    setEditingBoard(true);
  };

  const handleCancelEdit = () => {
    setEditingBoard(false);
    startEditWindow();
  };

  const handleAdjustFish = async (playerId, delta) => {
    const p = players.find((item) => item.id === playerId);
    if (!p || !roomCode) return;
    await updateDoc(getPlayerDocRef(roomCode, playerId), {
      fish: Math.max(0, (p.fish || 0) + delta),
      roundFishDelta: Math.max(0, (p.roundFishDelta || 0) + delta),
    });
  };

  const handleNewMatch = async () => {
    if (!roomCode) return;
    await Promise.all(
      players.map((p) =>
        updateDoc(getPlayerDocRef(roomCode, p.id), {
          fish: 0,
          roundFishDelta: 0,
          submitted: false,
          drawing: null,
        })
      )
    );
    await updateDoc(getRoomDocRef(roomCode), {
      phase: 'lobby',
      round: 0,
    });
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    await copyToClipboard(roomCode);
    showToast(`Código ${roomCode} copiado! 📋`);
  };

  const handleCopyLink = async () => {
    if (!roomCode) return;
    await copyToClipboard(getRoomShareUrl(roomCode));
    showToast('Link da sala copiado! 🔗');
  };

  // =====================================================================
  // 9. RENDERIZAÇÃO
  // =====================================================================
  return (
    <div
      className="min-h-[100dvh] w-full max-w-full overflow-x-hidden text-slate-800 antialiased"
      style={{
        background: 'linear-gradient(180deg, #e0f7fa 0%, #f0fdfa 55%, #ffffff 100%)',
      }}
    >
      {/* Animações customizadas inline */}
      <style>{`
        @keyframes sfFloat {
          0%, 100% { transform: translateY(0px) rotate(-2deg); }
          50% { transform: translateY(-6px) rotate(2deg); }
        }
        @keyframes sfFishPop {
          0% { transform: scale(1) rotate(0deg); }
          35% { transform: scale(1.45) rotate(-14deg); }
          70% { transform: scale(1.2) rotate(12deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @keyframes sfConfetti {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(720deg); opacity: 0.85; }
        }
      `}</style>

      {/* Toasts */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-sm flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const styleMap = {
            info: 'bg-teal-700 text-white',
            warn: 'bg-orange-500 text-white',
            error: 'bg-rose-600 text-white',
            fish: 'bg-cyan-600 text-white border-2 border-white',
          };
          return (
            <div
              key={t.id}
              className={`${styleMap[t.type] || styleMap.info} px-4 py-2.5 rounded-2xl shadow-lg text-sm font-bold text-center`}
            >
              {t.msg}
            </div>
          );
        })}
      </div>

      {/* Container Mobile-First */}
      <div className="mx-auto min-h-[100dvh] w-full max-w-md flex flex-col px-4 pt-[calc(0.75rem_+_env(safe-area-inset-top))] pb-[calc(2rem_+_env(safe-area-inset-bottom))]">
        {/* ============================================================= */}
        {/* TELA 1: INÍCIO                                                */}
        {/* ============================================================= */}
        {!roomData && (
          <section className="flex-1 flex flex-col justify-between py-6">
            <div className="text-center mt-4">
              <div className="inline-flex items-center gap-2 bg-white/80 border border-cyan-200 shadow-sm px-4 py-1.5 rounded-full text-xs font-semibold text-teal-700 mb-5">
                <span>🐟</span> Party Game Brasileiro • Mobile
              </div>

              <div style={{ animation: 'sfFloat 3.2s ease-in-out infinite' }} className="inline-block">
                <span className="text-5xl block mb-1" aria-hidden="true">🐠</span>
                <h1 className="text-5xl font-extrabold tracking-tight text-teal-700 leading-none">
                  Segue o<br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 via-teal-500 to-orange-500">
                    Fluxo!
                  </span>
                </h1>
              </div>

              <p className="mt-4 text-sm text-slate-600 max-w-xs mx-auto leading-relaxed">
                Não existe resposta certa: escreva ou desenhe na lousa o que{' '}
                <strong>a maioria da mesa</strong> vai responder. Quem nadar contra a corrente leva peixe! 🐟
              </p>
            </div>

            <div className="space-y-3 mt-8">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="w-full py-4 px-5 rounded-3xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white font-bold text-lg shadow-lg shadow-teal-500/25 active:scale-[0.98] transition flex items-center justify-center gap-2"
              >
                <Crown size={22} /> Criar Sala (Anfitrião)
              </button>

              <button
                type="button"
                onClick={() => setShowJoinModal(true)}
                className="w-full py-4 px-5 rounded-3xl bg-gradient-to-r from-orange-500 to-rose-400 text-white font-bold text-lg shadow-lg shadow-orange-500/25 active:scale-[0.98] transition flex items-center justify-center gap-2"
              >
                <Palette size={22} /> Entrar na Sala (Jogador)
              </button>

              {installPrompt && !isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallApp}
                  className="w-full py-3 px-5 rounded-3xl bg-white border-2 border-teal-500 text-teal-700 font-bold text-base shadow-sm active:scale-[0.98] transition flex items-center justify-center gap-2"
                >
                  📲 Instalar como app (tela de início)
                </button>
              )}

              {!firebaseConfig && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900">
                  <strong>Firebase não configurado:</strong> adicione as variáveis{' '}
                  <code className="bg-amber-100 px-1 rounded">VITE_FIREBASE_*</code> no seu arquivo{' '}
                  <code className="bg-amber-100 px-1 rounded">.env</code> (ou nas variáveis do Coolify).
                </div>
              )}
            </div>

            <div className="text-center mt-6 text-xs text-slate-400 font-medium">
              {authStatus}
            </div>
          </section>
        )}

        {/* ============================================================= */}
        {/* TELA 2: LOBBY                                                 */}
        {/* ============================================================= */}
        {roomData?.phase === 'lobby' && (
          <section className="flex-1 flex flex-col gap-4 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🐠</span>
                <span className="font-extrabold text-xl text-teal-800">Segue o Fluxo!</span>
              </div>
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="text-xs font-semibold text-rose-500 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full flex items-center gap-1"
              >
                <LogOut size={14} /> Sair
              </button>
            </div>

            {/* Card do Código + QR Code */}
            <div className="bg-gradient-to-br from-teal-600 to-cyan-600 text-white rounded-3xl p-5 shadow-lg shadow-teal-600/20 text-center">
              <p className="text-xs uppercase tracking-widest text-cyan-100 font-semibold">Código da Sala</p>
              <div className="flex items-center justify-center gap-3 mt-1">
                <span className="text-4xl font-extrabold tracking-[0.2em]">{roomCode}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="bg-white/20 hover:bg-white/30 active:scale-95 transition text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1"
                >
                  <Copy size={14} /> Copiar
                </button>
              </div>

              <div className="mt-4 pt-4 border-t border-white/20 flex flex-col items-center gap-2.5">
                <RoomQRCode code={roomCode} size={136} />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="bg-white/20 hover:bg-white/30 active:scale-95 transition text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5"
                >
                  <Link2 size={14} /> Copiar Link da Sala
                </button>
              </div>

              <p className="text-xs text-cyan-50/90 mt-2.5">
                Escaneie o QR Code ou envie o código para a galera entrar!
              </p>
            </div>

            {/* Toggle exclusivo do Anfitrião */}
            {isHost && (
              <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-slate-800">Também quero jogar esta partida</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {roomData.hostPlays !== false
                      ? 'Você terá uma lousa e entra no placar.'
                      : 'Modo somente juiz/mediador (sem lousa).'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={roomData.hostPlays !== false}
                  onClick={handleToggleHostPlay}
                  className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                    roomData.hostPlays !== false ? 'bg-teal-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 mt-1 ${
                      roomData.hostPlays !== false ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Gerenciador de Perguntas (Anfitrião) */}
            {isHost && (
              <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h2 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                      <BookOpen size={16} className="text-teal-600" /> Baralho de Perguntas
                    </h2>
                    <p className="text-xs text-slate-500">
                      {DEFAULT_QUESTIONS.length + (roomData.customQuestions?.length || 0)} cartas (
                      {roomData.customQuestions?.length || 0} personalizadas)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowQuestionsModal(true)}
                    className="bg-cyan-50 text-teal-700 hover:bg-cyan-100 font-semibold text-xs px-3 py-2 rounded-xl transition flex items-center gap-1"
                  >
                    <Plus size={14} /> Gerenciar
                  </button>
                </div>
              </div>
            )}

            {/* Lista de jogadores */}
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                  <Users size={16} className="text-teal-600" /> Jogadores ({players.length})
                </h2>
                <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full">
                  Ao vivo • Sem limite
                </span>
              </div>

              {players.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  Aguardando jogadores entrarem com o código acima...
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {players.map((p) => {
                    const isPlayerHost = p.id === roomData.hostId;
                    return (
                      <div
                        key={p.id}
                        className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-teal-500 text-white font-bold flex items-center justify-center text-sm shrink-0">
                            {(p.name || '?').charAt(0).toUpperCase()}
                          </div>
                          <p className="font-bold text-sm text-slate-800 truncate">
                            {p.name}{' '}
                            {isPlayerHost && (
                              <span className="text-xs bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full ml-1">
                                Anfitrião
                              </span>
                            )}
                          </p>
                        </div>
                        {isHost && !isPlayerHost ? (
                          <button
                            type="button"
                            onClick={() => deleteDoc(getPlayerDocRef(roomCode, p.id))}
                            className="text-xs font-bold text-rose-500 hover:bg-rose-50 px-2 py-1 rounded-lg"
                          >
                            Remover
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-teal-700 shrink-0">{p.fish || 0} 🐟</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={handleStartGame}
                className="w-full py-4 rounded-3xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-bold text-lg shadow-lg shadow-orange-500/25 active:scale-[0.98] transition"
              >
                🚀 Começar Partida
              </button>
            ) : (
              <div className="bg-white/90 border border-cyan-100 rounded-3xl p-4 text-center shadow-sm">
                <p className="text-sm font-bold text-teal-700 animate-pulse">
                  Aguardando {roomData.hostName || 'o anfitrião'} começar a partida...
                </p>
                <p className="text-xs text-slate-500 mt-1.5">
                  Você entrou como <strong className="text-slate-700">{me?.name || myName || 'jogador'}</strong>.
                  A lousa aparece aqui assim que a partida começar.
                </p>
              </div>
            )}
          </section>
        )}

        {/* ============================================================= */}
        {/* TELA 3: JOGO (LOUSA, ACOMPANHAMENTO, APURAÇÃO E PLACAR)       */}
        {/* ============================================================= */}
        {roomData && ['playing', 'judging', 'scoreboard'].includes(roomData.phase) && (
          <section className="flex-1 flex flex-col gap-3">
            {/* Cabeçalho fixo */}
            <header className="sticky top-0 z-30 -mx-4 px-4 py-2.5 bg-white/90 backdrop-blur-md border-b border-cyan-100 shadow-sm flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 whitespace-nowrap text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                    {isHost ? (amIPlaying ? 'Anfitrião' : 'Juiz') : 'Jogador'}
                  </span>
                  <span className="font-bold text-base text-slate-800 truncate">
                    {me?.name || myName || 'Anfitrião'}
                  </span>
                </div>

                {amIPlaying && (
                  <div className="flex items-center gap-1 bg-cyan-50 border border-cyan-200 px-3 py-1 rounded-full shadow-sm shrink-0">
                    <span className="font-bold text-teal-800 text-base">{me?.fish || 0}</span>
                    <span
                      className="text-base leading-none inline-block"
                      style={fishPop ? { animation: 'sfFishPop 0.6s ease-out' } : undefined}
                    >
                      🐟
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500 font-medium truncate">
                  Sala <strong className="text-teal-700">{roomCode}</strong> • Rodada {roomData.round || 1}
                  {isHost && amIPlaying ? ' • no jogo' : ''}
                </p>
                {isHost && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="bg-cyan-50 hover:bg-cyan-100 text-teal-700 border border-cyan-200 p-2 rounded-full"
                      title="QR Code da sala"
                    >
                      <QrCode size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuestionsModal(true)}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-full"
                      title="Gerenciar perguntas"
                    >
                      <BookOpen size={17} />
                    </button>
                  </div>
                )}
              </div>
            </header>

            {/* Card da Pergunta */}
            <div className="bg-gradient-to-br from-orange-400 via-orange-500 to-rose-400 text-white rounded-3xl p-4 shadow-md shadow-orange-500/20">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold uppercase tracking-widest text-orange-100">
                  Pergunta da Rodada
                </span>
                {isHost && roomData.phase === 'playing' && (
                  <button
                    type="button"
                    onClick={handleSkipQuestion}
                    className="bg-white/25 hover:bg-white/35 text-white text-xs font-bold px-2.5 py-1 rounded-full transition flex items-center gap-1 active:scale-95"
                  >
                    <RefreshCw size={12} /> Trocar
                  </button>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug text-center py-1">
                {roomData.currentQuestion}
              </h2>
            </div>

            {/* FASE: RESPONDENDO */}
            {roomData.phase === 'playing' && (
              <>
                {isHost && (
                  <div className="bg-white/90 border border-cyan-100 rounded-2xl px-4 py-2.5 shadow-sm flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-teal-800">
                      📥 {submittedCount}/{players.length} enviaram
                    </span>
                    {remaining > 0 ? (
                      <span className="text-sm font-extrabold text-amber-800 bg-amber-100 border border-amber-200 px-3 py-1 rounded-full">
                        Faltam {remaining} para enviar
                      </span>
                    ) : (
                      <span className="text-sm font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                        Todos enviaram 🎉
                      </span>
                    )}
                  </div>
                )}
                {isHost && (!amIPlaying || hostPeekWaiting) ? (
                  <div className="flex flex-col gap-3">
                    <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-bold text-sm text-slate-800">Status da Rodada</h3>
                        <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">
                          {submittedCount}/{players.length} enviaram{remaining > 0 ? ` • faltam ${remaining}` : ''}
                        </span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {players.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 border border-slate-100"
                          >
                            <span className="font-semibold text-sm text-slate-800">{p.name}</span>
                            <span
                              className={`text-xs font-bold ${
                                p.submitted ? 'text-teal-600' : 'text-amber-500'
                              }`}
                            >
                              {p.submitted ? '✅ Enviou' : '✍️ Desenhando...'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => updateDoc(getRoomDocRef(roomCode), { phase: 'judging' })}
                      className="w-full py-4 rounded-3xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white font-bold text-lg shadow-lg shadow-teal-500/25 flex items-center justify-center gap-2 active:scale-[0.98] transition"
                    >
                      <Eye size={20} /> Revelar Todas as Lousas
                    </button>

                    {amIPlaying && (
                      <button
                        type="button"
                        onClick={() => setHostPeekWaiting(false)}
                        className="w-full py-2.5 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <ChevronLeft size={14} /> Voltar para minha lousa
                      </button>
                    )}
                  </div>
                ) : me?.submitted && !editingBoard ? (
                  <div className="bg-teal-50 border border-teal-200 rounded-3xl p-5 text-center space-y-2">
                    <CheckCircle2 size={36} className="text-teal-600 mx-auto" />
                    <p className="text-base font-bold text-teal-800">Lousa enviada!</p>
                    <p className="text-xs text-teal-600">
                      Aguardando o anfitrião revelar as respostas...
                    </p>
                    {editCountdown > 0 && (
                      <button
                        type="button"
                        onClick={handleEditBoard}
                        className="w-full py-3 rounded-2xl bg-white border-2 border-teal-500 text-teal-700 font-bold text-base shadow-sm active:scale-[0.98] transition flex items-center justify-center gap-2"
                      >
                        ✏️ Editar minha lousa ({editCountdown}s)
                      </button>
                    )}
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => updateDoc(getRoomDocRef(roomCode), { phase: 'judging' })}
                        className="mt-3 w-full py-3 rounded-2xl bg-teal-600 text-white font-bold text-sm shadow"
                      >
                        Ir para Painel de Apuração 👀
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {editingBoard && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-3.5 py-2.5 text-sm text-amber-900 font-semibold flex items-center justify-between gap-2">
                        <span>✏️ Editando sua lousa — envie de novo para confirmar</span>
                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          className="text-xs font-bold text-amber-900 underline shrink-0"
                        >
                          Voltar
                        </button>
                      </div>
                    )}
                    <Whiteboard
                      resetKey={`${roomData.round}-${roomData.currentQuestion}`}
                      onSubmit={handleSubmitBoard}
                      disabled={false}
                      initialDrawing={editingBoard ? boardBackupRef.current : null}
                    />
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => setHostPeekWaiting(true)}
                        className="w-full py-2.5 rounded-2xl bg-cyan-50 text-teal-800 border border-cyan-200 font-bold text-xs"
                      >
                        Ver quem já enviou ({submittedCount}/{players.length})
                      </button>
                    )}
                  </div>
                )}
              </>
            )}

            {/* FASE: APURAÇÃO (Anfitrião) */}
            {roomData.phase === 'judging' && isHost && (
              <div className="flex flex-col gap-3">
                <div className="bg-cyan-50 border border-cyan-200 rounded-2xl px-3.5 py-2.5 text-sm text-teal-900 font-medium flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span>
                    Dê <strong>+1 🐟</strong> para quem fugiu do fluxo!
                  </span>
                  <span className="font-bold text-teal-700">Total: {players.length}</span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {players.map((p) => {
                    const gotFish = (p.roundFishDelta || 0) > 0;
                    return (
                      <div
                        key={p.id}
                        className={`bg-white rounded-2xl p-2 shadow-sm border-2 transition ${
                          gotFish ? 'border-orange-400 bg-orange-50/40' : 'border-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1 px-0.5">
                          <span className="font-bold text-xs text-slate-800 truncate">{p.name}</span>
                          <span className="text-xs font-bold text-teal-700 shrink-0">
                            {p.fish || 0} 🐟
                          </span>
                        </div>
                        <div className="aspect-square bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
                          {p.drawing ? (
                            <img
                              src={p.drawing}
                              alt={`Lousa de ${p.name}`}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-sm text-slate-400 font-semibold">
                              Sem resposta
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 mt-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustFish(p.id, -1)}
                            className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm active:scale-95 transition"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustFish(p.id, 1)}
                            className="py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm active:scale-95 transition"
                          >
                            +1 🐟
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => updateDoc(getRoomDocRef(roomCode), { phase: 'scoreboard' })}
                    className="w-full py-3.5 rounded-3xl bg-gradient-to-r from-cyan-500 to-teal-600 text-white font-bold text-base shadow-md active:scale-[0.98] transition"
                  >
                    📊 Mostrar Placar da Rodada
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => startNewRound(false)}
                      className="py-3 rounded-2xl bg-orange-500 text-white font-bold text-sm shadow flex items-center justify-center gap-1 active:scale-[0.98] transition"
                    >
                      Próxima <ChevronRight size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDoc(getRoomDocRef(roomCode), { phase: 'podium' })}
                      className="py-3 rounded-2xl bg-rose-500 text-white font-bold text-sm shadow flex items-center justify-center gap-1 active:scale-[0.98] transition"
                    >
                      <Trophy size={15} /> Encerrar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* FASE: PLACAR AO VIVO (Jogadores na apuração ou todos no placar) */}
            {(roomData.phase === 'scoreboard' || (roomData.phase === 'judging' && !isHost)) && (
              <div className="flex flex-col gap-3">
                <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100">
                  <div className="text-center mb-3">
                    <h3 className="font-extrabold text-xl text-teal-800">Placar da Rodada</h3>
                    <p className="text-xs text-slate-500">Menos peixes = mais perto da vitória! 🐟</p>
                  </div>
                  <div className="space-y-2">
                    {sortedByFish.map((p) => {
                      const rank = rankOf(p);
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
                            rank === 1 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`font-bold text-sm w-6 text-center ${
                                rank === 1 ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            >
                              {rank === 1 ? '👑' : `${rank}º`}
                            </span>
                            <span className="font-bold text-sm text-slate-800">{p.name}</span>
                            {(p.roundFishDelta || 0) > 0 && (
                              <span className="text-xs font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full">
                                +{p.roundFishDelta}
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-sm text-teal-700">{p.fish || 0} 🐟</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-3xl p-3.5 shadow-sm border border-cyan-100">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Respostas da Rodada
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {players.map((p) => (
                      <div
                        key={p.id}
                        className="bg-slate-50 rounded-xl p-1.5 border border-slate-200"
                      >
                        <p className="text-xs font-bold text-slate-700 truncate px-1 mb-1">
                          {p.name}
                        </p>
                        <div className="aspect-square bg-white rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center">
                          {p.drawing ? (
                            <img src={p.drawing} alt={p.name} className="w-full h-full object-contain" />
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">Sem desenho</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {isHost ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startNewRound(false)}
                      className="py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-rose-500 text-white font-bold text-sm shadow flex items-center justify-center gap-1"
                    >
                      Próxima Rodada <ChevronRight size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDoc(getRoomDocRef(roomCode), { phase: 'podium' })}
                      className="py-3.5 rounded-2xl bg-teal-600 text-white font-bold text-sm shadow flex items-center justify-center gap-1"
                    >
                      <Trophy size={15} /> Encerrar Jogo
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-xs text-teal-700 font-semibold py-2 animate-pulse">
                    Aguardando o anfitrião iniciar a próxima rodada...
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* ============================================================= */}
        {/* TELA 4: PÓDIO FINAL                                           */}
        {/* ============================================================= */}
        {roomData?.phase === 'podium' && (
          <section className="flex-1 flex flex-col justify-between py-6 gap-5">
            <ConfettiOverlay />
            <div className="text-center mt-2">
              <span className="text-5xl block mb-2 animate-bounce">🏆</span>
              <h2 className="text-3xl font-extrabold text-teal-800">Fim de Partida!</h2>
              <p className="text-sm text-slate-600 mt-1">Quem seguiu melhor o fluxo da mesa:</p>
            </div>

            <div className="bg-gradient-to-br from-amber-300 via-yellow-400 to-orange-400 rounded-3xl p-5 text-center shadow-lg border-2 border-white">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-900 flex items-center justify-center gap-1">
                <Sparkles size={14} /> {winners.length > 1 ? 'Campeões (empate!)' : 'Campeão(ã)'}
              </span>
              <h3 className="text-3xl font-extrabold text-slate-900 mt-1 leading-tight">
                {winners.length ? winners.map((w) => w.name).join(' & ') : '---'}
              </h3>
              <p className="font-bold text-amber-950 mt-1">
                {minFish} 🐟 (menos peixes!)
              </p>
            </div>

            <div className="bg-white rounded-3xl p-4 shadow-sm border border-cyan-100 flex-1">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3">
                Classificação Final
              </h4>
              <div className="space-y-2">
                {sortedByFish.map((p) => {
                  const rank = rankOf(p);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border ${
                        rank === 1 ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-sm w-6 text-center text-teal-700">
                          {rank === 1 ? '👑' : `${rank}º`}
                        </span>
                        <span className="font-bold text-sm text-slate-800">{p.name}</span>
                      </div>
                      <span className="font-bold text-sm text-teal-700">{p.fish || 0} 🐟</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              {isHost && (
                <button
                  type="button"
                  onClick={handleNewMatch}
                  className="w-full py-4 rounded-3xl bg-gradient-to-r from-teal-600 to-cyan-500 text-white font-bold text-lg shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition"
                >
                  <RotateCcw size={20} /> Nova Partida (Mesma Sala)
                </button>
              )}
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="w-full py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold text-sm"
              >
                Voltar ao Início
              </button>
            </div>
          </section>
        )}
      </div>

      {/* =============================================================== */}
      {/* MODAIS                                                          */}
      {/* =============================================================== */}
      {showCreateModal && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl">
            <h3 className="text-2xl font-extrabold text-teal-800">Criar Sala</h3>
            <p className="text-xs text-slate-500 mt-1">
              Você será o anfitrião e terá o controle total.
            </p>
            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-600 mb-1">Seu apelido</label>
              <input
                type="text"
                maxLength={16}
                value={hostNameInput}
                onChange={(e) => setHostNameInput(e.target.value)}
                placeholder="Ex: João"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-5">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleCreateRoom}
                className="py-3 rounded-2xl bg-teal-600 text-white font-bold text-sm shadow"
              >
                Criar 🚀
              </button>
            </div>
          </div>
        </div>
      )}

      {showJoinModal && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-5 shadow-2xl">
            <h3 className="text-2xl font-extrabold text-orange-600">Entrar na Sala</h3>
            <p className="text-xs text-slate-500 mt-1">
              Digite o código de 4 letras que aparece na tela do anfitrião.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Código da Sala</label>
                <input
                  type="text"
                  maxLength={4}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="EX: FLUX"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 text-xl font-extrabold tracking-[0.25em] uppercase text-center"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Seu apelido</label>
                <input
                  type="text"
                  maxLength={16}
                  value={joinNameInput}
                  onChange={(e) => setJoinNameInput(e.target.value)}
                  placeholder="Ex: Mari"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-5">
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleJoinRoom}
                className="py-3 rounded-2xl bg-orange-500 text-white font-bold text-sm shadow"
              >
                Entrar 🎨
              </button>
            </div>
          </div>
        </div>
      )}

      {showQuestionsModal && roomData && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[85dvh] flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-extrabold text-teal-800">Gerenciar Perguntas</h3>
              <button
                type="button"
                onClick={() => setShowQuestionsModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex gap-2 mb-3">
              <input
                type="text"
                maxLength={120}
                value={customQuestionInput}
                onChange={(e) => setCustomQuestionInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddCustomQuestion()}
                placeholder="Digite uma pergunta personalizada..."
                className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <button
                type="button"
                onClick={handleAddCustomQuestion}
                className="px-4 py-2.5 rounded-2xl bg-teal-600 text-white font-bold text-sm shrink-0"
              >
                + Adicionar
              </button>
            </div>

            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Perguntas personalizadas desta sala
            </p>

            {(roomData.customQuestions?.length || 0) === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">
                Nenhuma pergunta personalizada ainda. O baralho padrão com 55 perguntas já está ativo!
              </p>
            ) : (
              <div className="space-y-2 overflow-y-auto max-h-56 pr-1 mb-2">
                {roomData.customQuestions.map((q, idx) => (
                  <div
                    key={`${q}-${idx}`}
                    className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2"
                  >
                    <span className="text-xs font-medium text-slate-700">{q}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomQuestion(idx)}
                      className="text-rose-500 p-1 hover:bg-rose-50 rounded-lg"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showQrModal && roomCode && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xs rounded-3xl p-5 shadow-2xl text-center">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-extrabold text-teal-800">Convidar para a Sala</h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Aponte a câmera para entrar na sala{' '}
              <strong className="text-teal-700 tracking-widest">{roomCode}</strong>
            </p>
            <div className="mb-4 flex justify-center">
              <RoomQRCode code={roomCode} size={172} />
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow flex items-center justify-center gap-1.5"
            >
              <Link2 size={15} /> Copiar Link da Sala
            </button>
          </div>
        </div>
      )}
    </div>
  );
}