import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Plus,
  RefreshCw,
  Phone,
  Mail,
  User as UserIcon,
  Edit2,
  Trash2,
  ArrowRight,
  ShieldAlert,
  Search,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Client } from '../types';
import { clientsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface Props {
  onOpenNewClient: () => void;
  onEditClient: (client: Client) => void;
  onSelectClient: (client: Client) => void;
  searchQuery: string;
}

export const ClientDirectory: React.FC<Props> = ({
  onOpenNewClient,
  onEditClient,
  onSelectClient,
  searchQuery: globalSearchQuery,
}) => {
  const { isAdmin } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [localSearch, setLocalSearch] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<string>('active');
  const [isLoading, setIsLoading] = useState(true);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchClients = async () => {
    setIsLoading(true);
    try {
      const params: any = {};
      if (globalSearchQuery) params.search = globalSearchQuery;
      if (activeFilter === 'active') params.is_active = true;
      if (activeFilter === 'inactive') params.is_active = false;

      const data = await clientsApi.getClients(params.is_active);
      setClients(data);
    } catch (err) {
      console.error('Failed to load clients:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [globalSearchQuery, activeFilter]);

  // Real-time instant search matching Business Name, Trade Name, GSTIN, PAN, and Contact Person
  const filteredClients = useMemo(() => {
    const q = (localSearch || globalSearchQuery || '').trim().toLowerCase();
    if (!q) return clients;

    return clients.filter((c) => {
      const bName = (c.business_name || '').toLowerCase();
      const tName = (c.trade_name || '').toLowerCase();
      const gstin = (c.gstin || '').toLowerCase();
      const pan = (c.pan || '').toLowerCase();
      const contact = (c.contact_person || '').toLowerCase();
      const phone = (c.phone || '').toLowerCase();
      const email = (c.email || '').toLowerCase();

      return (
        bName.includes(q) ||
        tName.includes(q) ||
        gstin.includes(q) ||
        pan.includes(q) ||
        contact.includes(q) ||
        phone.includes(q) ||
        email.includes(q)
      );
    });
  }, [clients, localSearch, globalSearchQuery]);

  const handleDeleteConfirm = async () => {
    if (!clientToDelete) return;
    setIsDeleting(true);
    try {
      await clientsApi.deleteClient(clientToDelete.id);
      setClientToDelete(null);
      fetchClients();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete client');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 w-full pb-10">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-7 rounded-3xl border border-slate-800 flex items-center justify-between gap-6 flex-wrap shadow-md">
        <div>
          <div className="flex items-center gap-2.5">
            <Building2 className="w-6 h-6 text-brand-400" />
            <h2 className="text-2xl font-black tracking-tight">
              {isAdmin ? 'Clients Directory & Management' : 'Clients Directory (Read-Only)'}
            </h2>
          </div>
          <p className="text-sm text-slate-300 font-medium mt-1">
            Maintain legal business profiles, GSTIN/PAN registrations, and statutory filing histories.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchClients}
            className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors border border-slate-700"
            title="Refresh Directory"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {isAdmin && (
            <button
              onClick={onOpenNewClient}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-extrabold shadow-lg shadow-brand-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Enroll New Client</span>
            </button>
          )}
        </div>
      </div>

      {/* Prominent Search & Filter Toolbar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Real-time Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search by Client Name, Trade / Firm Name, GSTIN, PAN, or Contact Person..."
            className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-brand-500 focus:bg-white font-bold transition-all shadow-2xs"
          />
          {localSearch && (
            <button
              onClick={() => setLocalSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-200/60 px-2 py-1 rounded-md"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <select
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3 text-sm text-slate-800 focus:outline-none focus:border-brand-500 font-bold shadow-2xs cursor-pointer"
          >
            <option value="all">All Clients (Active & Inactive)</option>
            <option value="active">Active Clients Only</option>
            <option value="inactive">Inactive Clients</option>
          </select>

          <span className="text-xs font-mono font-extrabold text-brand-800 bg-brand-50 px-3.5 py-3 rounded-2xl border border-brand-200 shrink-0">
            {filteredClients.length} found
          </span>
        </div>
      </div>

      {/* Grid of Client Cards */}
      {isLoading && clients.length === 0 ? (
        <div className="py-24 text-center">
          <div className="inline-block w-9 h-9 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-base text-slate-600 font-bold">Loading client records...</p>
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 py-20 text-center space-y-3 shadow-sm">
          <Building2 className="w-14 h-14 text-slate-400 mx-auto" />
          <h3 className="text-lg font-black text-slate-800">No clients match your search</h3>
          <p className="text-sm text-slate-500 font-medium max-w-sm mx-auto">
            Try searching with a different business name, trade name, 15-digit GSTIN, or PAN.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredClients.map((client) => (
            <div
              key={client.id}
              className="bg-white rounded-3xl border border-slate-200/90 p-6 space-y-5 shadow-sm hover:shadow-md transition-all relative group flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div
                    onClick={() => onSelectClient(client)}
                    className="cursor-pointer flex-1"
                  >
                    <h3 className="text-lg font-black text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-1">
                      {client.business_name}
                    </h3>
                    {client.trade_name && (
                      <p className="text-xs text-slate-500 font-bold mt-0.5">
                        Trade / Brand: <span className="text-slate-800">{client.trade_name}</span>
                      </p>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => onEditClient(client)}
                        className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                        title="Edit Client Details"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setClientToDelete(client)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Client"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Statutory Numbers */}
                <div className="grid grid-cols-2 gap-3 text-xs font-mono pt-3">
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-sans font-extrabold uppercase text-slate-500 block mb-1">
                      GSTIN (15-DIGIT)
                    </span>
                    <span className="text-brand-800 font-black truncate block text-xs">
                      {client.gstin || 'Not Registered'}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                    <span className="text-[10px] font-sans font-extrabold uppercase text-slate-500 block mb-1">
                      PAN (10-DIGIT)
                    </span>
                    <span className="text-indigo-800 font-black truncate block text-xs">
                      {client.pan || 'N/A'}
                    </span>
                  </div>
                </div>

                {/* Contact Info */}
                <div className="space-y-2 text-xs text-slate-600 pt-4 border-t border-slate-100 font-medium">
                  {client.contact_person && (
                    <div className="flex items-center gap-2 truncate">
                      <UserIcon className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="text-slate-900 font-bold">{client.contact_person}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-2 font-mono font-bold text-slate-700">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{client.phone}</span>
                    </div>
                  )}
                  {client.email && (
                    <div className="flex items-center gap-2 truncate text-slate-700">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span
                  className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                    client.is_active
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {client.is_active ? 'Active Client' : 'Inactive'}
                </span>

                <button
                  onClick={() => onSelectClient(client)}
                  className="inline-flex items-center gap-1.5 font-black text-brand-700 hover:text-brand-800 transition-colors text-xs bg-brand-50 hover:bg-brand-100 px-3.5 py-1.5 rounded-xl border border-brand-200 shadow-2xs"
                >
                  <span>Filing History</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Client Confirmation Modal */}
      {clientToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-7 space-y-5">
            <div className="flex items-center gap-3 text-rose-600">
              <ShieldAlert className="w-7 h-7 shrink-0" />
              <h3 className="text-lg font-black text-slate-900">Delete Client Record?</h3>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed font-medium">
              Are you sure you want to delete <strong className="text-slate-900 font-bold">{clientToDelete.business_name}</strong>?
              This will permanently remove the client and all associated recurring compliance tasks.
            </p>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setClientToDelete(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-sm transition-all"
              >
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
