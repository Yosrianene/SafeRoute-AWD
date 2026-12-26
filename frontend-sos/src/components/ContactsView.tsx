import React from 'react';
import {
  Phone,
  PhoneCall,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { EmergencyContact } from '../types/sos';

interface ContactsViewProps {
  contacts: EmergencyContact[];
  globalSearch: string;
  onOpenAddModal: () => void;
  onDeleteContact: (id: number) => Promise<void>;
  onTestNotifyContact: (contact: EmergencyContact) => void;
}

const BANNER_THEMES = [
  'from-slate-800 via-teal-900 to-emerald-800',
  'from-sky-700 via-cyan-600 to-teal-500',
  'from-emerald-800 via-teal-700 to-cyan-600',
  'from-indigo-800 via-blue-700 to-sky-600',
];

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  globalSearch,
  onOpenAddModal,
  onDeleteContact,
  onTestNotifyContact,
}) => {
  const q = globalSearch.trim().toLowerCase();
  const filtered = contacts.filter(
    (c) =>
      !q ||
      c.nom.toLowerCase().includes(q) ||
      c.telephone.toLowerCase().includes(q) ||
      (c.relation || '').toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      {/* Header Row — Exact Screenshot 2 "Mes Trajets & Lieux Favoris" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[21px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            <span>Mes Contacts d&apos;Urgence Favoris</span>
          </h1>
          <p className="text-[12.5px] text-slate-500 mt-0.5">
            Retrouvez vos proches prévenus automatiquement en 1 clic dès le déclenchement d&apos;un SOS.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold shadow-sm shadow-emerald-500/25 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un contact d&apos;urgence</span>
        </button>
      </div>

      {/* Cards Grid — Exact Screenshot 2 visual layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((contact, idx) => {
          const gradient = BANNER_THEMES[idx % BANNER_THEMES.length];
          const initials = contact.nom
            .split(' ')
            .map((p) => p[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);

          return (
            <div
              key={contact.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-all overflow-hidden flex flex-col"
            >
              {/* Scenic Gradient Top Banner with dark "★ Prioritaire" pill (Screenshot 2 signature!) */}
              <div className={`relative h-[126px] bg-gradient-to-br ${gradient} p-4 flex items-end justify-between overflow-hidden`}>
                {/* Subtle decorative geometric pattern */}
                <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-xl" />
                <div className="absolute left-8 -bottom-10 w-32 h-32 rounded-full bg-emerald-300/15 blur-xl" />

                <div className="relative z-10 w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white font-extrabold text-[15px] flex items-center justify-center shadow-sm">
                  {initials}
                </div>

                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/75 backdrop-blur-sm text-amber-300 text-[10.5px] font-bold inline-flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>Favori #{idx + 1}</span>
                </span>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3.5">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-wider uppercase text-sky-600">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>CONTACT D&apos;URGENCE • {contact.relation || 'PROCHE'}</span>
                  </div>

                  <h3 className="text-[16px] font-extrabold text-slate-900 leading-snug">
                    {contact.nom}
                  </h3>

                  <p className="text-[12px] text-slate-400 font-medium">
                    Utilisateur #{contact.userId} → Notification automatique SMS &amp; Appel
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11.5px] text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {contact.telephone}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-100 text-sky-600 font-semibold text-[10.5px]">
                      <ShieldCheck className="w-3 h-3" />
                      Notifié sur SOS
                    </span>
                  </div>
                </div>

                {/* Actions Row — Full-width Emerald CTA + Soft Pink Delete Button */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onTestNotifyContact(contact)}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>Prévenir ce contact</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteContact(contact.id)}
                    title="Supprimer ce contact d'urgence"
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-500 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <p className="text-[14px] font-semibold text-slate-700">
              Aucun contact d&apos;urgence configuré.
            </p>
            <p className="text-[12.5px] text-slate-400">
              Ajoutez vos proches pour qu&apos;ils soient alertés automatiquement en cas de SOS.
            </p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter mon premier contact</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
