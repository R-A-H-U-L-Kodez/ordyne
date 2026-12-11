import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Check,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  CornerDownRight,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCw,
  Send,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  ConstructionProject,
  EnterpriseResource,
  OperationalApproval,
  OperationalRulesConfig,
  OrganisationName,
} from '../data/operationsData';
import { SimulatorScenario } from '../data/simulatorEngine';
import {
  IntelligenceConversation,
  IntelligenceEngineSnapshot,
  IntelligenceNavigationAction,
  THINKING_STEPS,
  createAssistantMessage,
  createUserMessage,
  generateConversationTitle,
  generateIntelligenceResponse,
  loadPersistedConversations,
  persistConversations,
} from '../data/intelligenceEngine';
import { IntelligenceMarkdown } from './IntelligenceMarkdown';
import { IntelligenceResponseBlocks } from './IntelligenceResponseBlocks';
import { DotSwirlObject } from './DotSwirlObject';

export interface IntelligencePromptRequest {
  id: string;
  prompt: string;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface IntelligenceViewProps {
  projects: ConstructionProject[];
  approvals: OperationalApproval[];
  resources: EnterpriseResource[];
  savedScenarios: SimulatorScenario[];
  selectedOrganisation: OrganisationName | 'All Organisations';
  operationalRules: OperationalRulesConfig;
  initialPromptRequest?: IntelligencePromptRequest | null;
  onConsumeInitialPrompt?: () => void;
  onTriggerNavigation: (action: IntelligenceNavigationAction) => void;
  onNotify?: (message: string) => void;
}

export const IntelligenceView: React.FC<IntelligenceViewProps> = ({
  projects,
  approvals,
  resources,
  savedScenarios,
  selectedOrganisation,
  operationalRules,
  initialPromptRequest,
  onConsumeInitialPrompt,
  onTriggerNavigation,
  onNotify,
}) => {
  const snapshot = useMemo<IntelligenceEngineSnapshot>(
    () => ({
      projects,
      approvals,
      resources,
      savedScenarios,
      selectedOrganisation,
      operationalRules,
    }),
    [
      projects,
      approvals,
      resources,
      savedScenarios,
      selectedOrganisation,
      operationalRules,
    ]
  );

  const [conversations, setConversations] = useState<IntelligenceConversation[]>(
    () => loadPersistedConversations(snapshot)
  );
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    null
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Inline rename state
  const [editingConvId, setEditingConvId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  // Composer state
  const [draft, setDraft] = useState('');
  const [deepResearch, setDeepResearch] = useState(false);
  const [contextProjectId, setContextProjectId] = useState<string | null>(null);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);

  // Thinking animation state
  const [isThinking, setIsThinking] = useState(false);
  const [thinkingStepIdx, setThinkingStepIdx] = useState(0);

  // Copy feedback state
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const projectMenuRef = useRef<HTMLDivElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const lastConsumedPromptIdRef = useRef<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceBaseDraftRef = useRef('');

  const availableContextProjects = useMemo(
    () =>
      selectedOrganisation === 'All Organisations'
        ? projects
        : projects.filter((p) => p.organisation === selectedOrganisation),
    [projects, selectedOrganisation]
  );

  const selectedContextProject = useMemo(
    () =>
      contextProjectId
        ? availableContextProjects.find((p) => p.id === contextProjectId) ?? null
        : null,
    [availableContextProjects, contextProjectId]
  );

  useEffect(() => {
    persistConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    if (!projectMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        projectMenuRef.current &&
        !projectMenuRef.current.contains(event.target as Node)
      ) {
        setProjectMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProjectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [projectMenuOpen]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore stop error during unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [draft, activeConversationId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  useEffect(() => {
    if (!activeConversationId && !isThinking) return;
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [
    activeConversation?.messages.length,
    isThinking,
    thinkingStepIdx,
    activeConversationId,
  ]);

  const groupedConversations = useMemo(() => {
    const pinned: IntelligenceConversation[] = [];
    const today: IntelligenceConversation[] = [];
    const yesterday: IntelligenceConversation[] = [];
    const earlier: IntelligenceConversation[] = [];

    conversations.forEach((conv) => {
      if (conv.pinned) {
        pinned.push(conv);
        return;
      }
      const stamp = conv.updatedAt.toLowerCase();
      if (stamp.includes('just now') || stamp.includes('today')) {
        today.push(conv);
      } else if (stamp.includes('yesterday')) {
        yesterday.push(conv);
      } else {
        earlier.push(conv);
      }
    });

    return { pinned, today, yesterday, earlier };
  }, [conversations]);

  const clearThinkingTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const handleStartNewConversation = () => {
    clearThinkingTimers();
    setIsThinking(false);
    setThinkingStepIdx(0);
    setActiveConversationId(null);
    setMobileSidebarOpen(false);
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 30);
  };

  const runThinkingSequence = (onComplete: () => void) => {
    clearThinkingTimers();
    setIsThinking(true);
    setThinkingStepIdx(0);

    const stepDurationMs = deepResearch ? 370 : 240;
    THINKING_STEPS.forEach((_, idx) => {
      if (idx === 0) return;
      const timerId = window.setTimeout(() => {
        setThinkingStepIdx(idx);
      }, idx * stepDurationMs);
      timersRef.current.push(timerId);
    });

    const completeId = window.setTimeout(() => {
      setIsThinking(false);
      setThinkingStepIdx(0);
      onComplete();
    }, THINKING_STEPS.length * stepDurationMs + 130);
    timersRef.current.push(completeId);
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleVoiceInput = () => {
    if (isListening) {
      stopVoiceInput();
      return;
    }

    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionAPI =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      onNotify?.('Voice dictation is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      voiceBaseDraftRef.current = draft.trim();

      recognition.onresult = (event) => {
        let spoken = '';
        for (let i = 0; i < event.results.length; i += 1) {
          spoken += event.results[i][0]?.transcript ?? '';
        }
        const cleanedSpoken = spoken.trim();
        const prefix = voiceBaseDraftRef.current;
        setDraft(prefix ? `${prefix} ${cleanedSpoken}`.trim() : cleanedSpoken);
      };

      recognition.onerror = (event) => {
        recognitionRef.current = null;
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          onNotify?.('Microphone permission denied. Enable mic access to use voice input.');
        } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
          onNotify?.('Voice input paused. Please try again.');
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      onNotify?.('Unable to start microphone voice input.');
    }
  };

  const submitPrompt = (rawPrompt: string, forceNewConversation = false) => {
    const trimmed = rawPrompt.trim();
    if (!trimmed || isThinking) return;
    if (isListening) {
      stopVoiceInput();
    }

    const currentAttachments = forceNewConversation ? [] : [...attachments];
    const activeProjectContext = forceNewConversation ? null : selectedContextProject;

    const userMsg = createUserMessage(trimmed, {
      contextProjectId: activeProjectContext?.id,
      contextProjectName: activeProjectContext?.name,
      attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
    });

    let targetConvId = forceNewConversation ? null : activeConversationId;
    let baseContext = forceNewConversation ? {} : activeConversation?.context ?? {};

    if (!targetConvId || !activeConversation) {
      const newId = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newConv: IntelligenceConversation = {
        id: newId,
        title: generateConversationTitle(trimmed),
        pinned: false,
        createdAt: 'Just now',
        updatedAt: 'Just now',
        context: activeProjectContext
          ? { lastProjectId: activeProjectContext.id }
          : {},
        messages: [userMsg],
      };
      targetConvId = newId;
      baseContext = activeProjectContext
        ? { lastProjectId: activeProjectContext.id }
        : {};
      setConversations((prev) => [newConv, ...prev]);
      setActiveConversationId(newId);
    } else {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConvId
            ? {
                ...conv,
                title:
                  conv.messages.length === 0
                    ? generateConversationTitle(trimmed)
                    : conv.title,
                updatedAt: 'Just now',
                messages: [...conv.messages, userMsg],
              }
            : conv
        )
      );
    }

    setDraft('');
    setAttachments([]);
    setProjectMenuOpen(false);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const finalConvId = targetConvId;
    runThinkingSequence(() => {
      const result = generateIntelligenceResponse(
        trimmed,
        snapshot,
        baseContext,
        activeProjectContext?.id,
        currentAttachments.length > 0 ? currentAttachments : undefined
      );
      const assistantMsg = createAssistantMessage(result);

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === finalConvId
            ? {
                ...conv,
                updatedAt: 'Just now',
                context: result.nextContext,
                messages: [...conv.messages, assistantMsg],
              }
            : conv
        )
      );
    });
  };

  useEffect(() => {
    if (!initialPromptRequest) return;
    if (lastConsumedPromptIdRef.current === initialPromptRequest.id) return;

    const launchTimer = window.setTimeout(() => {
      if (lastConsumedPromptIdRef.current === initialPromptRequest.id) return;
      lastConsumedPromptIdRef.current = initialPromptRequest.id;
      submitPrompt(initialPromptRequest.prompt, true);
      onConsumeInitialPrompt?.();
    }, 0);

    return () => {
      window.clearTimeout(launchTimer);
    };
  }, [initialPromptRequest]);

  const handleRegenerateMessage = (assistantMessageId: string) => {
    if (!activeConversation || isThinking) return;

    const msgIdx = activeConversation.messages.findIndex(
      (m) => m.id === assistantMessageId
    );
    if (msgIdx <= 0) return;

    let userMsg = activeConversation.messages[msgIdx - 1];
    for (let i = msgIdx - 1; i >= 0; i -= 1) {
      if (activeConversation.messages[i].role === 'user') {
        userMsg = activeConversation.messages[i];
        break;
      }
    }
    if (!userMsg || userMsg.role !== 'user') return;

    const convId = activeConversation.id;
    const convContext = activeConversation.context;

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === convId
          ? {
              ...conv,
              messages: conv.messages.filter((m) => m.id !== assistantMessageId),
            }
          : conv
      )
    );

    runThinkingSequence(() => {
      const result = generateIntelligenceResponse(
        userMsg.content,
        snapshot,
        convContext,
        userMsg.contextProjectId,
        userMsg.attachments
      );
      const nextAssistantMsg = createAssistantMessage(result);

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                updatedAt: 'Just now',
                context: result.nextContext,
                messages: [...conv.messages, nextAssistantMsg],
              }
            : conv
        )
      );
    });
  };

  const handleCopyMessage = async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(messageId);
      window.setTimeout(() => {
        setCopiedMessageId((curr) => (curr === messageId ? null : curr));
      }, 1800);
      onNotify?.('Response copied to clipboard');
    } catch {
      onNotify?.('Unable to copy response');
    }
  };

  const handleFeedback = (messageId: string, rating: 'up' | 'down') => {
    if (!activeConversationId) return;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversationId
          ? {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === messageId
                  ? { ...m, feedback: m.feedback === rating ? null : rating }
                  : m
              ),
            }
          : conv
      )
    );
  };

  const handleTogglePin = (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, pinned: !c.pinned } : c))
    );
  };

  const handleDeleteConversation = (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    if (activeConversationId === convId) {
      setActiveConversationId(null);
    }
    if (editingConvId === convId) {
      setEditingConvId(null);
    }
    onNotify?.('Conversation deleted');
  };

  const handleStartRename = (
    conv: IntelligenceConversation,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    setEditingConvId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleCommitRename = () => {
    if (!editingConvId) return;
    const cleaned = editingTitle.trim();
    if (cleaned) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === editingConvId ? { ...c, title: cleaned } : c
        )
      );
    }
    setEditingConvId(null);
    setEditingTitle('');
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const names = Array.from(files).map((f) => f.name);
    setAttachments((prev) => {
      const merged = [...prev];
      names.forEach((name) => {
        if (!merged.includes(name)) merged.push(name);
      });
      return merged.slice(0, 4);
    });
    event.target.value = '';
  };

  const handleComposerKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitPrompt(draft);
    }
  };

  const renderConversationRow = (conv: IntelligenceConversation) => {
    const isActive = conv.id === activeConversationId;
    const isEditing = editingConvId === conv.id;

    if (sidebarCollapsed) {
      return (
        <button
          key={conv.id}
          type="button"
          title={conv.title}
          onClick={() => {
            setActiveConversationId(conv.id);
            setMobileSidebarOpen(false);
          }}
          className={`flex h-9 w-9 mx-auto items-center justify-center rounded-[10px] transition-colors cursor-pointer ${
            isActive
              ? 'bg-white/92 text-[#0F766E] shadow-[0_2px_10px_rgba(20,40,50,0.08)] border border-white'
              : 'text-[#445058] hover:bg-white/60 hover:text-[#171B1E]'
          }`}
        >
          {conv.pinned ? (
            <Pin className="h-3.5 w-3.5" />
          ) : (
            <MessageSquare className="h-3.5 w-3.5" />
          )}
        </button>
      );
    }

    return (
      <div
        key={conv.id}
        onClick={() => {
          if (isEditing) return;
          setActiveConversationId(conv.id);
          setMobileSidebarOpen(false);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (isEditing) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setActiveConversationId(conv.id);
            setMobileSidebarOpen(false);
          }
        }}
        className={`group flex items-center justify-between gap-1.5 rounded-[11px] px-2.5 py-[7px] text-left transition-colors cursor-pointer ${
          isActive
            ? 'bg-white/88 text-[#171B1E] shadow-[0_2px_10px_rgba(20,40,50,0.06)] border border-white/95'
            : 'border border-transparent text-[#2B333A] hover:bg-white/55'
        }`}
      >
        {isEditing ? (
          <input
            type="text"
            value={editingTitle}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setEditingTitle(e.target.value)}
            onBlur={handleCommitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCommitRename();
              } else if (e.key === 'Escape') {
                setEditingConvId(null);
                setEditingTitle('');
              }
            }}
            className="w-full rounded-[7px] border border-[#0F766E]/45 bg-white px-2 py-0.5 text-[12.5px] font-medium text-[#171B1E] focus:outline-none"
          />
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium leading-[1.35]">
              {conv.title}
            </span>

            <div
              className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                isActive
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
              }`}
            >
              <button
                type="button"
                title={conv.pinned ? 'Unpin conversation' : 'Pin conversation'}
                aria-label={conv.pinned ? 'Unpin conversation' : 'Pin conversation'}
                onClick={(e) => handleTogglePin(conv.id, e)}
                className="flex h-6 w-6 items-center justify-center rounded-[6px] text-[#5C6870] hover:bg-white hover:text-[#0F766E] transition-colors cursor-pointer"
              >
                {conv.pinned ? (
                  <PinOff className="h-3 w-3" />
                ) : (
                  <Pin className="h-3 w-3" />
                )}
              </button>
              <button
                type="button"
                title="Rename conversation"
                aria-label="Rename conversation"
                onClick={(e) => handleStartRename(conv, e)}
                className="flex h-6 w-6 items-center justify-center rounded-[6px] text-[#5C6870] hover:bg-white hover:text-[#171B1E] transition-colors cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                title="Delete conversation"
                aria-label="Delete conversation"
                onClick={(e) => handleDeleteConversation(conv.id, e)}
                className="flex h-6 w-6 items-center justify-center rounded-[6px] text-[#5C6870] hover:bg-[#FCECE7] hover:text-[#B84A20] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderComposerCard = (variant: 'hero' | 'docked') => (
    <div className="chatbox-beam-shell relative w-full rounded-[20px]">
      {/* Synced Soft Ambient Outer Glow Traveling Around the Perimeter */}
      <div
        aria-hidden="true"
        className="chatbox-beam-glow pointer-events-none absolute -inset-[1px] z-0 rounded-[21px]"
      />

      {/* Crisp Frosted Chatbox Card */}
      <div
        className={`relative z-10 w-full rounded-[20px] border border-[#D7E3E1]/85 bg-white/92 backdrop-blur-xl transition-all focus-within:bg-white/96 ${
          variant === 'hero'
            ? 'shadow-[0_14px_38px_-14px_rgba(24,58,68,0.12),inset_0_1px_0_rgba(255,255,255,0.92)]'
            : 'shadow-[0_10px_30px_-12px_rgba(24,58,68,0.10),inset_0_1px_0_rgba(255,255,255,0.92)]'
        }`}
      >
      {/* Active Attachments Strip */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E4ECEA]/80 px-4 pt-3 pb-2.5">
          {attachments.map((file) => {
            const lower = file.toLowerCase();
            const isSpreadsheet =
              lower.endsWith('.xlsx') ||
              lower.endsWith('.xls') ||
              lower.endsWith('.csv');
            const isDocument =
              lower.endsWith('.pdf') ||
              lower.endsWith('.docx') ||
              lower.endsWith('.doc') ||
              lower.endsWith('.txt');
            return (
              <span
                key={file}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#DCE6E4] bg-white/90 px-2.5 py-1 text-[12px] text-[#2B333A]"
              >
                {isSpreadsheet ? (
                  <FileSpreadsheet className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                ) : isDocument ? (
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                ) : (
                  <Paperclip className="h-3 w-3 shrink-0 text-[#5C6870]" />
                )}
                <span className="max-w-[180px] truncate">{file}</span>
                <button
                  type="button"
                  aria-label={`Remove ${file}`}
                  onClick={() =>
                    setAttachments((prev) => prev.filter((item) => item !== file))
                  }
                  className="ml-0.5 text-[#5C6870] hover:text-[#171B1E] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Writing Area */}
      <div className="px-4 pt-4 pb-3 sm:px-5">
        <textarea
          ref={textareaRef}
          rows={variant === 'hero' ? 2 : 1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleComposerKeyDown}
          placeholder={
            selectedContextProject
              ? `Ask an operational question about ${selectedContextProject.name}...`
              : 'Ask operational questions...'
          }
          aria-label="Ask operational questions"
          className="max-h-[168px] min-h-[30px] w-full resize-none bg-transparent text-[15px] leading-[1.55] text-[#171B1E] placeholder:text-[#7A878E] focus:outline-none"
        />

        {/* Composer Action Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {/* Left Controls: Project Context first, then Deep Analysis */}
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Project Context Selector */}
            <div ref={projectMenuRef} className="relative">
              <div
                className={`inline-flex items-center rounded-[10px] border text-[12.5px] font-medium transition-all ${
                  selectedContextProject
                    ? 'border-[#248A84]/35 bg-[#E6F4F1] text-[#0F766E] shadow-[0_1px_2px_rgba(15,118,110,0.08)]'
                    : 'border-[#DCE6E4] bg-white/75 text-[#4B565E] hover:bg-white hover:text-[#171B1E]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setProjectMenuOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={projectMenuOpen}
                  title="Restrict question to a particular project"
                  className="inline-flex items-center gap-1.5 py-1.5 pl-2.5 pr-2 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] rounded-[10px]"
                >
                  <FolderKanban className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-[165px] truncate">
                    {selectedContextProject
                      ? selectedContextProject.name
                      : 'All Projects'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                      projectMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {selectedContextProject && (
                  <button
                    type="button"
                    onClick={() => {
                      setContextProjectId(null);
                      setProjectMenuOpen(false);
                    }}
                    title="Clear project context"
                    aria-label="Clear project context"
                    className="mr-1.5 flex h-5 w-5 items-center justify-center rounded-[6px] text-[#0F766E]/80 hover:bg-[#0F766E]/12 hover:text-[#0F766E] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {projectMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Select project context"
                  className={`absolute left-0 z-40 w-[264px] max-h-[260px] overflow-y-auto rounded-[14px] border border-[#DCE6E4] bg-white/98 p-1.5 shadow-[0_16px_40px_-10px_rgba(20,46,52,0.22)] backdrop-blur-xl ${
                    variant === 'docked' ? 'bottom-full mb-2' : 'top-full mt-2'
                  }`}
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={!selectedContextProject}
                    onClick={() => {
                      setContextProjectId(null);
                      setProjectMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12.5px] transition-colors cursor-pointer ${
                      !selectedContextProject
                        ? 'bg-[#E6F4F1] font-medium text-[#0F766E]'
                        : 'text-[#2B333A] hover:bg-[#F3F7F6]'
                    }`}
                  >
                    <span className="truncate">All Projects</span>
                    {!selectedContextProject && (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    )}
                  </button>

                  {availableContextProjects.length > 0 && (
                    <div className="my-1 border-t border-[#E8EFEF]" />
                  )}

                  {availableContextProjects.map((project) => {
                    const isSelected = selectedContextProject?.id === project.id;
                    return (
                      <button
                        key={project.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setContextProjectId(project.id);
                          setProjectMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4F1] text-[#0F766E]'
                            : 'text-[#2B333A] hover:bg-[#F3F7F6]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-medium leading-[1.3]">
                            {project.name}
                          </div>
                          <div className="truncate text-[11px] text-[#66737B]">
                            {project.id} · {project.status}
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDeepResearch((prev) => !prev)}
              aria-pressed={deepResearch}
              title="More detailed multi-step local analysis"
              className={`inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] ${
                deepResearch
                  ? 'border border-[#248A84]/35 bg-[#E6F4F1] text-[#0F766E] shadow-[0_1px_2px_rgba(15,118,110,0.08)]'
                  : 'border border-[#DCE6E4] bg-white/75 text-[#4B565E] hover:bg-white hover:text-[#171B1E]'
              }`}
            >
              <Atom className="h-3.5 w-3.5 shrink-0" />
              <span>Deep Analysis</span>
            </button>
          </div>

          {/* Right Attachment + Voice + Send Button */}
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.xlsx,.xls,.csv,.docx,.doc,.txt,.json,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach PDF, Excel, DOCX or other supported files"
              aria-label="Attach PDF, Excel, DOCX or other supported files"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4B565E] hover:bg-[#EEF4F3] hover:text-[#171B1E] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84]"
            >
              <Paperclip className="h-[16px] w-[16px]" />
            </button>

            <button
              type="button"
              onClick={handleToggleVoiceInput}
              aria-pressed={isListening}
              title={isListening ? 'Stop voice input' : 'Voice input'}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] ${
                isListening
                  ? 'bg-[#FEE2E2] text-[#DC2626] ring-2 ring-[#EF4444]/30 animate-pulse'
                  : 'text-[#4B565E] hover:bg-[#EEF4F3] hover:text-[#171B1E]'
              }`}
            >
              {isListening ? (
                <MicOff className="h-[16px] w-[16px]" />
              ) : (
                <Mic className="h-[16px] w-[16px]" />
              )}
            </button>

            <button
              type="button"
              disabled={!draft.trim() || isThinking}
              onClick={() => submitPrompt(draft)}
              aria-label="Submit question"
              title="Submit question"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0F766E] text-white shadow-[0_4px_14px_-3px_rgba(15,118,110,0.45)] transition-all hover:bg-[#0D655E] disabled:bg-[#D4DFDD] disabled:text-[#7A878E] disabled:shadow-none cursor-pointer disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] focus-visible:ring-offset-1"
            >
              <Send className="h-4 w-4 -translate-x-[0.5px] translate-y-[0.5px]" />
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* Sharp Traveling Luminous Theme Border Ring */}
      <div
        aria-hidden="true"
        className="chatbox-beam-border pointer-events-none absolute inset-0 z-20 rounded-[20px]"
      />
    </div>
  );

  const sidebarContent = (
    <aside
      aria-label="Conversation history"
      className={`glass-panel flex h-full shrink-0 flex-col rounded-[22px] overflow-hidden transition-[width] duration-200 ease-out ${
        sidebarCollapsed ? 'w-[64px]' : 'w-[252px]'
      }`}
    >
      {/* Top Primary Action: Full-Width + New Chat Button */}
      <div className="shrink-0 px-3 pt-3.5 pb-2.5">
        <div
          className={`flex items-center gap-2 ${
            sidebarCollapsed ? 'flex-col' : ''
          }`}
        >
          <button
            type="button"
            onClick={handleStartNewConversation}
            title="New Chat"
            className={`ordyne-newchat-btn group flex items-center justify-center rounded-[12px] text-[#171B1E] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#248A84] focus-visible:ring-offset-1 ${
              sidebarCollapsed
                ? 'h-9 w-9 px-0'
                : 'h-10 flex-1 px-3.5'
            }`}
          >
            {/* Continuously flowing unified Ordyne Silk gradient */}
            <span
              aria-hidden="true"
              className="ordyne-newchat-gradient pointer-events-none"
            />
            {/* Soft frosted white inner rim diffusing the edges */}
            <span
              aria-hidden="true"
              className="ordyne-newchat-rim pointer-events-none absolute inset-0 z-10 rounded-[12px]"
            />

            <span className="relative z-20 flex items-center gap-2 text-[13px] font-medium tracking-[-0.01em] text-[#171B1E]">
              <Plus className="h-4 w-4 shrink-0 stroke-[2.1] transition-transform duration-300 ease-out group-hover:rotate-90" />
              {!sidebarCollapsed && <span>New Chat</span>}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex h-9 w-8 shrink-0 items-center justify-center rounded-[10px] text-[#4B565E] hover:bg-white/70 hover:text-[#171B1E] transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronsRight className="h-4 w-4 stroke-[1.9]" />
            ) : (
              <ChevronsLeft className="h-4 w-4 stroke-[1.9]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close sidebar"
            className="flex md:hidden h-9 w-8 shrink-0 items-center justify-center rounded-[10px] text-[#4B565E] hover:bg-white/70 hover:text-[#171B1E] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Chronological History */}
      <div className="relative min-h-0 flex-1">
        <div className="h-full overflow-y-auto px-3 pt-1 pb-6 space-y-4">
          {groupedConversations.pinned.length > 0 && (
            <div>
              {!sidebarCollapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#66737B]">
                  Pinned
                </div>
              )}
              <div className="space-y-1">
                {groupedConversations.pinned.map(renderConversationRow)}
              </div>
            </div>
          )}

          {groupedConversations.today.length > 0 && (
            <div>
              {!sidebarCollapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#66737B]">
                  Today
                </div>
              )}
              <div className="space-y-1">
                {groupedConversations.today.map(renderConversationRow)}
              </div>
            </div>
          )}

          {groupedConversations.yesterday.length > 0 && (
            <div>
              {!sidebarCollapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#66737B]">
                  Yesterday
                </div>
              )}
              <div className="space-y-1">
                {groupedConversations.yesterday.map(renderConversationRow)}
              </div>
            </div>
          )}

          {groupedConversations.earlier.length > 0 && (
            <div>
              {!sidebarCollapsed && (
                <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[#66737B]">
                  Earlier
                </div>
              )}
              <div className="space-y-1">
                {groupedConversations.earlier.map(renderConversationRow)}
              </div>
            </div>
          )}

          {!sidebarCollapsed && conversations.length === 0 && (
            <p className="px-2.5 py-2 text-[12px] text-[#5C6870]">
              No conversations yet.
            </p>
          )}
        </div>
      </div>
    </aside>
  );

  const hasMessages = Boolean(
    activeConversation && activeConversation.messages.length > 0
  );

  return (
    <div className="relative flex h-full min-h-0 flex-1 w-full gap-4 text-[#171B1E]">
      {/* Desktop Frosted Left Sidebar */}
      <div className="hidden md:flex h-full shrink-0">{sidebarContent}</div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex p-3 md:hidden">
          <div
            className="fixed inset-0 bg-[#171B1E]/25 backdrop-blur-[2px]"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Frosted Ordyne Chat Workspace */}
      <div className="glass-panel-soft flex min-w-0 flex-1 flex-col overflow-hidden rounded-[22px]">
        {/* Refined Editorial Header inside Active Conversation */}
        {(hasMessages || isThinking) && (
          <div className="shrink-0 border-b border-white/65 bg-white/30 px-4 py-3 backdrop-blur-md sm:px-8">
            <div className="mx-auto flex w-full max-w-[740px] items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  aria-label="Open sidebar"
                  className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-[#4B565E] hover:bg-white/70 cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <h2 className="font-display truncate text-[15px] font-semibold tracking-[-0.015em] text-[#171B1E]">
                  {activeConversation?.title ?? 'Ordyne Intelligence'}
                </h2>
              </div>

              {activeConversation && (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline text-[12px] text-[#5C6870] tabular-nums">
                    {selectedOrganisation} · {activeConversation.updatedAt}
                  </span>
                  <button
                    type="button"
                    title={
                      activeConversation.pinned
                        ? 'Unpin conversation'
                        : 'Pin conversation'
                    }
                    aria-label={
                      activeConversation.pinned
                        ? 'Unpin conversation'
                        : 'Pin conversation'
                    }
                    onClick={(e) => handleTogglePin(activeConversation.id, e)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      activeConversation.pinned
                        ? 'bg-[#DFF2EC] text-[#0F766E]'
                        : 'text-[#5C6870] hover:bg-white/75 hover:text-[#171B1E]'
                    }`}
                  >
                    {activeConversation.pinned ? (
                      <PinOff className="h-3.5 w-3.5" />
                    ) : (
                      <Pin className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile sidebar trigger when in Welcome State */}
        {!hasMessages && !isThinking && (
          <div className="flex md:hidden items-center justify-start px-4 pt-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open conversations"
              className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-white/70 text-[#3B464D] hover:bg-white cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Viewport */}
        {!hasMessages && !isThinking ? (
          /* HERO WELCOME STATE OVER LUMINOUS ORDYNE GLASS */
          <div className="flex-1 overflow-y-auto px-4 sm:px-8">
            <div className="mx-auto flex min-h-full max-w-[720px] flex-col items-center justify-center py-6 sm:py-8">
              <DotSwirlObject
                size={148}
                color="#000000"
                interactive
                animated
                className="select-none"
              />

              <h1 className="font-display mt-3 text-center text-[30px] sm:text-[36px] font-semibold tracking-[-0.025em] text-[#171B1E] leading-[1.15]">
                Intelligence Behind Every Operation
              </h1>

              <div className="mt-7 w-full">{renderComposerCard('hero')}</div>
            </div>
          </div>
        ) : (
          /* ACTIVE CONVERSATION THREAD + BOTTOM-ANCHORED COMPOSER */
          <>
            <div className="flex-1 overflow-y-auto px-4 sm:px-8">
              <div className="mx-auto max-w-[740px] py-8 space-y-9">
                {activeConversation?.messages.map((message, index) => {
                  const isLastMessage =
                    index === activeConversation.messages.length - 1;

                  if (message.role === 'user') {
                    const hasMeta =
                      Boolean(message.contextProjectName) ||
                      (message.attachments && message.attachments.length > 0);
                    return (
                      <div key={message.id} className="flex justify-end">
                        <div className="max-w-[82%] sm:max-w-[74%]">
                          {hasMeta && (
                            <div className="mb-1.5 flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 text-[11.5px] text-[#5C6870]">
                              {message.contextProjectName && (
                                <span className="inline-flex items-center gap-1 font-medium text-[#0F766E]">
                                  <FolderKanban className="h-3 w-3 shrink-0" />
                                  {message.contextProjectName}
                                </span>
                              )}
                              {message.attachments?.map((file) => (
                                <span
                                  key={file}
                                  className="inline-flex items-center gap-1"
                                >
                                  <Paperclip className="h-3 w-3 shrink-0" />
                                  {file}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="rounded-[18px] border border-white/90 bg-white/82 px-4 py-2.5 text-[15px] leading-[1.6] text-[#171B1E] shadow-[0_4px_14px_-8px_rgba(24,58,68,0.08)] backdrop-blur-md whitespace-pre-wrap">
                            {message.content}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <article
                      key={message.id}
                      className="insight-fade-in space-y-3"
                    >
                      <div className="flex items-center gap-2 text-[12.5px]">
                        <div className="flex h-6 w-6 items-center justify-center rounded-[8px] border border-white/90 bg-white/85 shadow-xs">
                          <img
                            src="/assets/ordyne-mark.png"
                            alt="Ordyne"
                            draggable={false}
                            className="h-4 w-4 object-contain select-none"
                          />
                        </div>
                        <span className="font-display font-semibold text-[#171B1E]">
                          Ordyne
                        </span>
                        <span className="text-[11.5px] text-[#5C6870] tabular-nums">
                          · {message.createdAt}
                        </span>
                      </div>

                      <div className="pl-0 sm:pl-8">
                        <IntelligenceMarkdown content={message.content} />

                        <IntelligenceResponseBlocks
                          blocks={message.blocks}
                          actions={message.actions}
                          onTriggerAction={onTriggerNavigation}
                        />

                        {/* Utility Controls: Copy, Regenerate, Feedback */}
                        <div className="mt-4 flex flex-wrap items-center gap-1 border-t border-white/75 pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyMessage(message.id, message.content)
                            }
                            className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-[12px] font-medium text-[#5C6870] hover:bg-white/70 hover:text-[#171B1E] transition-colors cursor-pointer"
                          >
                            {copiedMessageId === message.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#0F766E]" />
                                <span className="text-[#0F766E]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isThinking}
                            onClick={() => handleRegenerateMessage(message.id)}
                            className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-[12px] font-medium text-[#5C6870] hover:bg-white/70 hover:text-[#171B1E] disabled:opacity-45 transition-colors cursor-pointer"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                            <span>Regenerate</span>
                          </button>

                          <span
                            className="mx-1 h-3.5 w-px bg-[#D6E0DE]"
                            aria-hidden="true"
                          />

                          <button
                            type="button"
                            aria-label="Helpful response"
                            title="Helpful response"
                            onClick={() => handleFeedback(message.id, 'up')}
                            className={`flex h-7 w-7 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                              message.feedback === 'up'
                                ? 'bg-[#DFF2EC] text-[#0F766E]'
                                : 'text-[#5C6870] hover:bg-white/70 hover:text-[#171B1E]'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            aria-label="Needs improvement"
                            title="Needs improvement"
                            onClick={() => handleFeedback(message.id, 'down')}
                            className={`flex h-7 w-7 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                              message.feedback === 'down'
                                ? 'bg-[#FCE8DF] text-[#B84A20]'
                                : 'text-[#5C6870] hover:bg-white/70 hover:text-[#171B1E]'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Follow-up Suggestions */}
                        {isLastMessage &&
                          !isThinking &&
                          message.followUps &&
                          message.followUps.length > 0 && (
                            <div className="mt-4 space-y-1.5">
                              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C6870]">
                                Suggested follow-ups
                              </div>
                              <div className="flex flex-col items-start gap-1.5">
                                {message.followUps.map((followUp) => (
                                  <button
                                    key={followUp}
                                    type="button"
                                    onClick={() => submitPrompt(followUp)}
                                    className="group inline-flex items-center gap-2 rounded-[11px] border border-white/85 bg-white/72 px-3 py-2 text-left text-[13.5px] text-[#1F272D] hover:border-[#248A84]/45 hover:bg-white hover:text-[#0F766E] transition-colors cursor-pointer"
                                  >
                                    <CornerDownRight className="h-3.5 w-3.5 shrink-0 text-[#7A878E] group-hover:text-[#0F766E]" />
                                    <span>{followUp}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    </article>
                  );
                })}

                {/* Calm Sequential Thinking State */}
                {isThinking && (
                  <div className="space-y-2.5" role="status" aria-live="polite">
                    <div className="flex items-center gap-2 text-[12.5px]">
                      <div className="flex h-6 w-6 items-center justify-center rounded-[8px] border border-white/90 bg-white/85 shadow-xs">
                        <img
                          src="/assets/ordyne-mark.png"
                          alt="Ordyne"
                          draggable={false}
                          className="h-4 w-4 object-contain select-none ordyne-logo-spin"
                        />
                      </div>
                      <span className="font-display font-semibold text-[#171B1E]">
                        Ordyne
                      </span>
                    </div>

                    <div className="pl-0 sm:pl-8">
                      <div className="inline-flex items-center gap-3 rounded-[12px] border border-white/85 bg-white/78 px-4 py-2.5 backdrop-blur-md">
                        <div
                          className="flex items-center gap-1"
                          aria-hidden="true"
                        >
                          <span className="thinking-dot-1 h-[5px] w-[5px] rounded-full bg-[#0F766E]" />
                          <span className="thinking-dot-2 h-[5px] w-[5px] rounded-full bg-[#0F766E]" />
                          <span className="thinking-dot-3 h-[5px] w-[5px] rounded-full bg-[#0F766E]" />
                        </div>

                        <span
                          key={thinkingStepIdx}
                          className="insight-fade-in text-[13.5px] font-medium text-[#2B333A]"
                        >
                          {THINKING_STEPS[thinkingStepIdx]}
                        </span>

                        <span className="text-[11.5px] text-[#7A878E] tabular-nums">
                          {thinkingStepIdx + 1}/{THINKING_STEPS.length}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={threadEndRef} />
              </div>
            </div>

            {/* Bottom-Anchored Composer in Active Conversation */}
            <div className="shrink-0 px-4 pt-3.5 pb-5 sm:px-8 sm:pb-6">
              <div className="mx-auto max-w-[740px]">
                {renderComposerCard('docked')}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
