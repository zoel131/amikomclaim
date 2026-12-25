import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCheck,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LokasiId } from '../../types';
import { formatTanggalWaktuIndonesia } from '../../utils/validators';

const GENERAL_TOPICS = [
  'Pertanyaan Umum',
  'Laporan Penemuan Barang',
  'Klaim Barang',
  'Kendala Sistem',
];

const QUICK_PROMPTS = [
  'Bagaimana cara melaporkan penemuan barang?',
  'Di mana saja lokasi 3 pos resmi AmikomClaim?',
  'Bagaimana alur klaim & pengambilan barang?',
];

export const GlobalChatWidget: React.FC = () => {
  const {
    currentUser,
    guestSessionId,
    guestName,
    setGuestName,
    conversations,
    locations,
    globalChatOpen,
    setGlobalChatOpen,
    activeChatId,
    setActiveChatId,
    setAdminDashboardTab,
    setRoute,
    openOrCreateGeneralConversation,
    sendChatMessage,
    markConversationRead,
    refreshStateFromStorage,
    getUnreadChatCount,
    getLocationById,
  } = useApp();

  const [showNewForm, setShowNewForm] = useState(false);
  const [nameInput, setNameInput] = useState(guestName);
  const [topicInput, setTopicInput] = useState(GENERAL_TOPICS[0]);
  const [posInput, setPosInput] = useState<'' | LokasiId>('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [justSent, setJustSent] = useState(false);
  const [hasNewReplyBanner, setHasNewReplyBanner] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNameInput(guestName);
  }, [guestName]);

  const myConversations = useMemo(() => {
    if (!currentUser) {
      return conversations
        .filter((c) => c.tipePengirim === 'tamu' && c.guestSessionId === guestSessionId)
        .sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada));
    }
    if (currentUser.peran === 'mahasiswa') {
      return conversations
        .filter((c) => c.tipePengirim === 'user' && c.userId === currentUser.id)
        .sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada));
    }
    return [];
  }, [conversations, currentUser, guestSessionId]);

  const selectedConv =
    myConversations.find((c) => c.id === activeChatId) ?? myConversations[0] ?? null;

  const unreadCount = getUnreadChatCount();

  useEffect(() => {
    if (globalChatOpen && selectedConv && selectedConv.belumDibacaUser > 0) {
      setHasNewReplyBanner(true);
      markConversationRead(selectedConv.id);
    }
  }, [globalChatOpen, selectedConv?.id, selectedConv?.belumDibacaUser]);

  useEffect(() => {
    if (globalChatOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [globalChatOpen, selectedConv?.pesan.length]);

  const isOfficer = currentUser?.peran === 'petugas';
  const isAdmin = currentUser?.peran === 'admin';

  // Petugas Pos tidak memiliki akses ke fitur Chat Administrator
  if (isOfficer) {
    return null;
  }

  const handleLauncherClick = () => {
    if (isAdmin) {
      setAdminDashboardTab('chat');
      setRoute('admin');
      return;
    }
    setGlobalChatOpen(!globalChatOpen);
  };

  const handleStartConversation = async (initialMessage?: string) => {
    setSendError('');
    const conv = await openOrCreateGeneralConversation({
      topik: topicInput,
      titikPengambilanId: posInput || undefined,
      namaPengirim: !currentUser ? nameInput : undefined,
      forceNew: myConversations.length > 0 && showNewForm,
    });
    if (!conv) {
      setSendError('Gagal memulai percakapan.');
      return;
    }
    setActiveChatId(conv.id);
    setShowNewForm(false);

    if (initialMessage) {
      setSending(true);
      const res = await sendChatMessage(conv.id, initialMessage);
      setSending(false);
      if (!res.ok) {
        setSendError(res.error ?? 'Gagal mengirim pesan.');
        return;
      }
      setJustSent(true);
      window.setTimeout(() => setJustSent(false), 2500);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');
    setHasNewReplyBanner(false);
    const clean = draft.trim();
    if (!clean) {
      setSendError('Tulis pertanyaan terlebih dahulu sebelum mengirim.');
      return;
    }

    let targetConv = selectedConv;
    if (!targetConv || showNewForm) {
      const createdConv = await openOrCreateGeneralConversation({
        topik: topicInput,
        titikPengambilanId: posInput || undefined,
        namaPengirim: !currentUser ? nameInput : undefined,
        forceNew: Boolean(showNewForm),
      });
      if (!createdConv) {
        setSendError('Gagal membuat percakapan baru.');
        return;
      }
      targetConv = createdConv;
      setActiveChatId(createdConv.id);
      setShowNewForm(false);
    }

    setSending(true);
    const res = await sendChatMessage(targetConv.id, clean);
    setSending(false);
    if (!res.ok) {
      setSendError(res.error ?? 'Gagal mengirim pesan.');
      return;
    }
    setDraft('');
    setJustSent(true);
    window.setTimeout(() => setJustSent(false), 2500);
  };

  return (
    <div
      className={`pointer-events-none fixed inset-x-3 bottom-4 flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:bottom-5 ${
        globalChatOpen && !isAdmin ? 'z-[55]' : 'z-40'
      }`}
    >
      {/* Drawer Chat Administrator (untuk Pengunjung Publik & User Login) */}
      {globalChatOpen && !isAdmin && (
        <section
          aria-label="Chat Administrator AmikomClaim"
          className="pointer-events-auto flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[78vh] sm:w-[400px]"
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-gradient-to-r from-amikom-950 to-violet-700 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <MessageSquare className="h-4 w-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-extrabold">Chat Administrator</h2>
                <p className="truncate text-[11px] text-violet-100">
                  {currentUser
                    ? `Masuk sebagai ${currentUser.nama}`
                    : 'Pengunjung Publik • Tanpa login & tanpa NIM'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={refreshStateFromStorage}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-violet-100 transition hover:bg-white/15 hover:text-white sm:h-auto sm:w-auto sm:p-1.5"
                title="Segarkan pesan terbaru"
                aria-label="Segarkan pesan"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setGlobalChatOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-violet-100 transition hover:bg-white/15 hover:text-white sm:h-auto sm:w-auto sm:p-1.5"
                aria-label="Tutup chat umum"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Info Penyimpanan & Status Non-Realtime */}
          <div className="flex shrink-0 items-start gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-[11px] text-slate-600">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-700" />
            <span>
              Tanya langsung kepada <strong>Administrator</strong> seputar layanan, laporan
              penemuan, klaim, atau kendala sistem. Pesan tersimpan di browser demo (klik segarkan
              untuk cek balasan).
            </span>
          </div>

          {/* Pemilih Sesi Percakapan / Chat Baru */}
          {myConversations.length > 0 && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-white px-3.5 py-2">
              <select
                value={showNewForm ? '__new__' : selectedConv?.id ?? ''}
                onChange={(e) => {
                  if (e.target.value === '__new__') {
                    setShowNewForm(true);
                  } else {
                    setShowNewForm(false);
                    setActiveChatId(e.target.value);
                  }
                }}
                className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-violet-600 focus:outline-none"
                aria-label="Pilih riwayat percakapan"
              >
                {myConversations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.topik} ({c.pesan.length} pesan)
                  </option>
                ))}
                <option value="__new__">+ Mulai Topik Chat Baru</option>
              </select>

              <button
                type="button"
                onClick={() => setShowNewForm((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-800 hover:bg-violet-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Baru
              </button>
            </div>
          )}

          {/* Area Pesan atau Form Topik Baru */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/50 p-3.5">
            {(!selectedConv || showNewForm) ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                <p className="font-extrabold text-slate-900">
                  Mulai Percakapan dengan Administrator
                </p>

                {!currentUser && (
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">
                      Nama Panggilan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        setGuestName(e.target.value);
                      }}
                      placeholder="Kosongkan untuk tampil sebagai Pengunjung"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Topik Pertanyaan
                  </label>
                  <select
                    value={topicInput}
                    onChange={(e) => setTopicInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
                  >
                    {GENERAL_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Tujuan Pos (Opsional)
                  </label>
                  <select
                    value={posInput}
                    onChange={(e) => setPosInput(e.target.value as '' | LokasiId)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:bg-white focus:outline-none"
                  >
                    <option value="">Semua Pos / Layanan Umum</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-500">
                    Contoh pertanyaan cepat:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleStartConversation(q)}
                        className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-left text-[11px] font-semibold text-violet-900 transition hover:bg-violet-100"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                  <span className="font-bold text-violet-800">{selectedConv.topik}</span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <MapPin className="h-3 w-3" />
                    {selectedConv.titikPengambilanId
                      ? getLocationById(selectedConv.titikPengambilanId).nama
                      : 'Layanan Umum (Semua Pos)'}
                  </span>
                </div>

                {hasNewReplyBanner && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                    Ada balasan baru dari Administrator.
                  </div>
                )}

                {selectedConv.pesan.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                    Chat belum memiliki pesan. Tulis pertanyaan Anda di bawah untuk dikirim ke
                    Administrator.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedConv.pesan.map((msg) => {
                      const isVisitor =
                        msg.pengirimPeran === 'tamu' || msg.pengirimPeran === 'mahasiswa';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs ${
                              isVisitor
                                ? 'rounded-br-xs bg-violet-700 text-white'
                                : 'rounded-bl-xs border border-slate-200 bg-white text-slate-800'
                            }`}
                          >
                            <p className="mb-0.5 text-[10px] font-bold opacity-80">
                              {msg.pengirimNama}
                            </p>
                            <p>{msg.isi}</p>
                          </div>
                          <span className="mt-0.5 text-[10px] text-slate-400">
                            {formatTanggalWaktuIndonesia(msg.waktu)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Feedback & Form Kirim Pesan */}
          <div className="shrink-0 border-t border-slate-200 bg-white p-3">
            {sendError && (
              <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{sendError}</span>
              </div>
            )}
            {justSent && !sendError && (
              <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <CheckCheck className="h-3.5 w-3.5 shrink-0" />
                <span>Pesan terkirim ke Administrator.</span>
              </div>
            )}

            <form onSubmit={handleSend} className="flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (sendError) setSendError('');
                }}
                placeholder="Tulis pertanyaan Anda..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:bg-white focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
                aria-label="Kirim pesan"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>Kirim</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Tombol Mengambang Global di Seluruh Website */}
      <button
        type="button"
        onClick={handleLauncherClick}
        className="pointer-events-auto relative inline-flex min-h-[44px] items-center gap-2 rounded-full bg-violet-700 px-4 py-2.5 text-sm font-bold text-white shadow-xl ring-2 ring-white transition hover:bg-violet-800 sm:min-h-0"
        aria-label={
          isAdmin ? 'Buka Inbox Chat Administrator' : 'Buka Chat Administrator'
        }
      >
        {globalChatOpen && !isAdmin ? (
          <>
            <X className="h-5 w-5" />
            <span>Tutup Chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="h-5 w-5" />
            <span>{isAdmin ? 'Chat Masuk' : 'Chat Admin'}</span>
          </>
        )}
        {unreadCount > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-extrabold text-slate-950">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
};
