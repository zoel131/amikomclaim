import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Info,
  MapPin,
  MessageSquare,
  Package,
  Send,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatTanggalWaktuIndonesia } from '../../utils/validators';
import { EmptyState } from '../common/EmptyState';

interface ChatPanelProps {
  mode: 'user' | 'petugas';
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ mode }) => {
  const {
    currentUser,
    conversations,
    items,
    claims,
    activeChatId,
    setActiveChatId,
    sendChatMessage,
    markConversationRead,
    getLocationById,
    pushToast,
  } = useApp();

  const [draft, setDraft] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const visibleConversations = useMemo(() => {
    if (!currentUser) return [];
    const list =
      mode === 'user'
        ? conversations.filter((c) => c.userId === currentUser.id)
        : conversations.filter(
            (c) =>
              !currentUser.titikPengambilanId ||
              c.titikPengambilanId === currentUser.titikPengambilanId
          );
    return [...list].sort((a, b) => b.diperbaruiPada.localeCompare(a.diperbaruiPada));
  }, [conversations, currentUser, mode]);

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
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConv) return;
    const res = sendChatMessage(selectedConv.id, draft);
    if (!res.ok && res.error) {
      pushToast('error', 'Gagal Mengirim Pesan', res.error);
      return;
    }
    setDraft('');
  };

  if (visibleConversations.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Percakapan"
        description={
          mode === 'user'
            ? 'Klik tombol "Chat Petugas Pos" pada detail barang atau klaim Anda untuk memulai percakapan dengan Petugas Pos.'
            : 'Belum ada pesan masuk dari User pada pos penugasan Anda.'
        }
      />
    );
  }

  const linkedItem = selectedConv
    ? items.find((i) => i.id === selectedConv.barangId)
    : undefined;
  const linkedClaim = selectedConv?.klaimId
    ? claims.find((c) => c.id === selectedConv.klaimId)
    : undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
        <span>
          Pesan tersimpan secara persisten pada sesi penyimpanan aplikasi dan terhubung dengan
          akun {mode === 'user' ? 'User Anda' : 'Petugas Pos'} serta barang terkait. (Sinkronisasi
          lintas perangkat real-time aktif setelah terhubung ke server/database bersama.)
        </span>
      </div>

      <div className="grid min-h-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs md:grid-cols-12">
        {/* Daftar Percakapan */}
        <aside
          className={`border-b border-slate-200 md:col-span-4 md:border-r md:border-b-0 ${
            mobileShowThread ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="text-xs font-extrabold tracking-wider text-slate-500 uppercase">
              Riwayat Percakapan ({visibleConversations.length})
            </h3>
          </div>
          <div className="max-h-[440px] divide-y divide-slate-100 overflow-y-auto">
            {visibleConversations.map((conv) => {
              const item = items.find((i) => i.id === conv.barangId);
              const unread =
                mode === 'user' ? conv.belumDibacaUser : conv.belumDibacaPetugas;
              const isSelected = selectedConv?.id === conv.id;
              const lastMsg = conv.pesan[conv.pesan.length - 1];

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelect(conv.id)}
                  className={`flex w-full items-start gap-3 p-3.5 text-left transition ${
                    isSelected ? 'bg-violet-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <img
                    src={item?.foto ?? '/images/item-earbuds.jpg'}
                    alt={item?.namaBarang ?? 'Barang'}
                    className="h-11 w-11 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {mode === 'user'
                          ? `Pos ${getLocationById(conv.titikPengambilanId).nama}`
                          : conv.userNama}
                      </p>
                      {unread > 0 && (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-extrabold text-white">
                          {unread}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] font-semibold text-violet-700">
                      {item?.namaBarang ?? 'Barang Temuan'}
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
          className={`flex flex-col md:col-span-8 ${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {selectedConv ? (
            <>
              {/* Header Thread */}
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 md:hidden"
                    aria-label="Kembali ke daftar chat"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-slate-900">
                      {mode === 'user'
                        ? `Petugas Pos ${getLocationById(selectedConv.titikPengambilanId).nama}`
                        : selectedConv.userNama}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1 font-semibold text-violet-800">
                        <Package className="h-3 w-3" />
                        {linkedItem?.namaBarang ?? 'Barang'} ({linkedItem?.kodeBarang})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {getLocationById(selectedConv.titikPengambilanId).nama}
                      </span>
                      {linkedClaim && (
                        <span className="rounded-md bg-violet-100 px-1.5 py-0.5 font-bold text-violet-900">
                          {linkedClaim.kodeKlaim}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Daftar Pesan */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/40 p-4 max-h-[340px]">
                {selectedConv.pesan.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-12 text-center text-slate-500">
                    <MessageSquare className="h-8 w-8 text-slate-300" />
                    <p className="mt-2 text-xs font-semibold">
                      Belum ada pesan. Kirim pesan pertama untuk memulai koordinasi.
                    </p>
                  </div>
                ) : (
                  selectedConv.pesan.map((msg) => {
                    const isMine = msg.pengirimId === currentUser?.id;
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

              {/* Form Kirim Pesan */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Tulis pesan terkait barang atau klaim..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-violet-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </form>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
