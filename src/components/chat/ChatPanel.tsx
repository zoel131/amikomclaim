import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCheck,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LokasiId, Percakapan } from '../../types';
import { formatTanggalWaktuIndonesia } from '../../utils/validators';
import { EmptyState } from '../common/EmptyState';

interface ChatPanelProps {
  mode: 'user' | 'admin';
}

const GENERAL_TOPICS = [
  'Pertanyaan Umum',
  'Laporan Penemuan Barang',
  'Klaim Barang',
  'Kendala Sistem',
];

function isConversationAnswered(conv: Percakapan): boolean {
  if (conv.pesan.length === 0) return false;
  const lastMsg = conv.pesan[conv.pesan.length - 1];
  return lastMsg.pengirimPeran === 'admin';
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ mode }) => {
  const {
    currentUser,
    conversations,
    locations,
    activeChatId,
    setActiveChatId,
    openOrCreateGeneralConversation,
    sendChatMessage,
    markConversationRead,
    updateConversationStatus,
    refreshStateFromStorage,
    getLocationById,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [justSent, setJustSent] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'semua' | 'belum-dibalas' | 'sudah-dibalas' | 'selesai'
  >('semua');
  const [categoryFilter, setCategoryFilter] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [newTopic, setNewTopic] = useState(GENERAL_TOPICS[0]);
  const [newPos, setNewPos] = useState<'' | LokasiId>('');
  const [showNewUserChat, setShowNewUserChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const visibleConversations = useMemo(() => {
    if (!currentUser) return [];
    const baseList =
      mode === 'user'
        ? conversations.filter(
            (c) => c.tipePengirim === 'user' && c.userId === currentUser.id
          )
        : conversations;

    const q = searchQuery.trim().toLowerCase();
    const filtered = baseList.filter((c) => {
      if (mode === 'admin') {
        const answered = isConversationAnswered(c);
        const closed = c.status === 'Selesai';
        if (statusFilter === 'belum-dibalas' && (answered || closed)) return false;
        if (statusFilter === 'sudah-dibalas' && (!answered || closed)) return false;
        if (statusFilter === 'selesai' && !closed) return false;
        if (categoryFilter !== 'semua' && c.topik !== categoryFilter) return false;
      }
      if (!q) return true;
      return (
        c.userNama.toLowerCase().includes(q) ||
        c.topik.toLowerCase().includes(q) ||
        c.pesan.some((p) => p.isi.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada));
  }, [conversations, currentUser, mode, statusFilter, categoryFilter, searchQuery]);

  const selectedConv =
    visibleConversations.find((c) => c.id === activeChatId) ??
    visibleConversations[0] ??
    null;

  useEffect(() => {
    if (selectedConv) {
      markConversationRead(selectedConv.id);
    }
  }, [selectedConv?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConv?.pesan.length]);

  const handleSelect = (id: string) => {
    setActiveChatId(id);
    markConversationRead(id);
    setMobileShowThread(true);
    setSendError('');
  };

  const handleCreateNewUserChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const conv = await openOrCreateGeneralConversation({
      topik: newTopic,
      titikPengambilanId: newPos || undefined,
      forceNew: true,
    });
    if (conv) {
      setActiveChatId(conv.id);
      setShowNewUserChat(false);
      setMobileShowThread(true);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConv) return;
    setSendError('');
    setSending(true);

    const res = await sendChatMessage(selectedConv.id, draft);
    setSending(false);
    if (!res.ok) {
      setSendError(res.error ?? 'Gagal mengirim pesan.');
      return;
    }
    setDraft('');
    setJustSent(true);
    window.setTimeout(() => setJustSent(false), 2500);
  };

  const getPosLabel = (posId?: LokasiId) =>
    posId ? getLocationById(posId).nama : 'Layanan Umum (Semua Pos)';

  return (
    <div className="space-y-3">
      {/* Bar Informasi & Segarkan */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
          <span>
            {mode === 'admin'
              ? 'Inbox Chat Administrator — kelola dan balas seluruh percakapan Pengunjung Publik maupun User terdaftar (Petugas Pos tidak memiliki akses chat).'
              : 'Chat langsung dengan Administrator seputar layanan, laporan penemuan barang, klaim, atau kendala sistem. Klik Segarkan untuk cek balasan terbaru.'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'user' && (
            <button
              type="button"
              onClick={() => setShowNewUserChat((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Chat Umum Baru
            </button>
          )}
          <button
            type="button"
            onClick={refreshStateFromStorage}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Segarkan
          </button>
        </div>
      </div>

      {/* Form Mulai Chat Umum Baru (untuk User Login) */}
      {mode === 'user' && showNewUserChat && (
        <form
          onSubmit={handleCreateNewUserChat}
          className="grid gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 sm:grid-cols-3"
        >
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Topik Pertanyaan
            </label>
            <select
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-violet-600 focus:outline-none"
            >
              {GENERAL_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Tujuan Pos (Opsional)
            </label>
            <select
              value={newPos}
              onChange={(e) => setNewPos(e.target.value as '' | LokasiId)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold focus:border-violet-600 focus:outline-none"
            >
              <option value="">Semua Pos / Layanan Umum</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800"
            >
              Buat Percakapan
            </button>
            <button
              type="button"
              onClick={() => setShowNewUserChat(false)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Filter & Pencarian untuk Administrator */}
      {mode === 'admin' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'semua' as const, label: 'Semua' },
              { id: 'belum-dibalas' as const, label: 'Belum Dibalas' },
              { id: 'sudah-dibalas' as const, label: 'Sudah Dibalas' },
              { id: 'selesai' as const, label: 'Selesai' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  statusFilter === f.id
                    ? 'bg-violet-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:border-violet-600 focus:outline-none sm:w-auto"
            >
              <option value="semua">Semua Kategori</option>
              {GENERAL_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="relative w-full min-w-0 flex-1 sm:min-w-[180px] sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pengirim / topik..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs focus:border-violet-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {visibleConversations.length === 0 ? (
        <EmptyState
          title="Belum Ada Percakapan"
          description={
            mode === 'user'
              ? 'Klik tombol "Chat Baru" di atas atau tombol Chat Admin di pojok kanan bawah untuk menghubungi Administrator.'
              : 'Belum ada pesan masuk dari Pengunjung Publik maupun User pada filter ini.'
          }
        />
      ) : (
        <div className="grid min-h-[480px] w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:grid-cols-12">
          {/* Daftar Percakapan */}
          <aside
            className={`min-w-0 border-b border-slate-200 md:col-span-4 md:border-r md:border-b-0 ${
              mobileShowThread ? 'hidden md:block' : 'block'
            }`}
          >
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">
                {mode === 'admin'
                  ? `Inbox Percakapan (${visibleConversations.length})`
                  : `Riwayat Chat Administrator (${visibleConversations.length})`}
              </h3>
            </div>
            <div className="max-h-[440px] divide-y divide-slate-100 overflow-y-auto">
              {visibleConversations.map((conv) => {
                const unread =
                  mode === 'user' ? conv.belumDibacaUser : conv.belumDibacaPetugas;
                const isSelected = selectedConv?.id === conv.id;
                const lastMsg = conv.pesan[conv.pesan.length - 1];
                const answered = isConversationAnswered(conv);

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelect(conv.id)}
                    className={`flex w-full items-start gap-3 p-3.5 text-left transition ${
                      isSelected ? 'bg-violet-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        conv.tipePengirim === 'tamu'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-violet-100 text-violet-800'
                      }`}
                    >
                      {conv.tipePengirim === 'tamu' ? (
                        <Users className="h-5 w-5" />
                      ) : (
                        <UserCheck className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-extrabold text-slate-900">
                          {mode === 'user' ? 'Administrator' : conv.userNama}
                        </p>
                        {unread > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-extrabold text-white">
                            {unread}
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            conv.tipePengirim === 'tamu'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-violet-50 text-violet-800'
                          }`}
                        >
                          {conv.tipePengirim === 'tamu' ? 'Pengunjung Publik' : 'User Login'}
                        </span>
                        {mode === 'admin' && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              conv.status === 'Selesai'
                                ? 'bg-slate-200 text-slate-700'
                                : answered
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {conv.status === 'Selesai'
                              ? 'Selesai'
                              : answered
                                ? 'Sudah Dibalas'
                                : 'Belum Dibalas'}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 truncate text-[11px] font-semibold text-violet-700">
                        {conv.topik}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {lastMsg ? lastMsg.isi : 'Belum ada pesan. Mulai percakapan...'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Ruang Percakapan */}
          <div
            className={`min-w-0 flex-col md:col-span-8 ${
              mobileShowThread ? 'flex' : 'hidden md:flex'
            }`}
          >
            {selectedConv ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-3 sm:gap-3 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden"
                      aria-label="Kembali ke daftar chat"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-extrabold text-slate-900">
                          {mode === 'user'
                            ? 'Administrator AmikomClaim'
                            : selectedConv.userNama}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            selectedConv.tipePengirim === 'tamu'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-violet-100 text-violet-900'
                          }`}
                        >
                          {selectedConv.tipePengirim === 'tamu'
                            ? 'Pengunjung Publik'
                            : 'User Terdaftar'}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                        <span className="font-semibold text-violet-800">
                          Topik: {selectedConv.topik}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {getPosLabel(selectedConv.titikPengambilanId)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {mode === 'admin' && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateConversationStatus(
                          selectedConv.id,
                          selectedConv.status === 'Selesai' ? 'Terbuka' : 'Selesai'
                        )
                      }
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                        selectedConv.status === 'Selesai'
                          ? 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      {selectedConv.status === 'Selesai' ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Buka Kembali
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Tandai Selesai
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="max-h-[340px] flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-4">
                  {selectedConv.pesan.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center py-12 text-center text-slate-500">
                      <MessageSquare className="h-8 w-8 text-slate-300" />
                      <p className="mt-2 text-xs font-semibold">
                        Belum ada pesan. Tulis pesan untuk memulai percakapan.
                      </p>
                    </div>
                  ) : (
                    selectedConv.pesan.map((msg) => {
                      const isMine =
                        mode === 'user'
                          ? msg.pengirimPeran === 'mahasiswa'
                          : msg.pengirimPeran === 'admin';
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-2xs sm:text-sm ${
                              isMine
                                ? 'rounded-br-xs bg-violet-700 text-white'
                                : 'rounded-bl-xs border border-slate-200 bg-white text-slate-800'
                            }`}
                          >
                            <p className="mb-1 text-[10px] font-bold opacity-80">
                              {msg.pengirimNama}
                            </p>
                            <p>{msg.isi}</p>
                          </div>
                          <span className="mt-1 text-[10px] text-slate-400">
                            {formatTanggalWaktuIndonesia(msg.waktu)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <div className="border-t border-slate-200 bg-white p-3">
                  {sendError && (
                    <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{sendError}</span>
                    </div>
                  )}
                  {justSent && !sendError && (
                    <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                      <CheckCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>Pesan terkirim.</span>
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
                      placeholder={
                        mode === 'admin'
                          ? 'Tulis balasan Administrator...'
                          : 'Tulis pertanyaan kepada Administrator...'
                      }
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800 disabled:opacity-60"
                    >
                      {sending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      <span className="hidden sm:inline">Kirim</span>
                    </button>
                  </form>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
