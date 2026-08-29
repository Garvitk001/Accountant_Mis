import React, { useState, useEffect } from 'react';
import { X, Building2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Client } from '../../types';
import { clientsApi } from '../../services/api';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  clientToEdit?: Client | null;
}

export const ClientModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  clientToEdit,
}) => {
  const [businessName, setBusinessName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (clientToEdit) {
      setBusinessName(clientToEdit.business_name);
      setTradeName(clientToEdit.trade_name || '');
      setGstin(clientToEdit.gstin || '');
      setPan(clientToEdit.pan || '');
      setContactPerson(clientToEdit.contact_person || '');
      setPhone(clientToEdit.phone || '');
      setEmail(clientToEdit.email || '');
      setIsActive(clientToEdit.is_active);
    } else {
      setBusinessName('');
      setTradeName('');
      setGstin('');
      setPan('');
      setContactPerson('');
      setPhone('');
      setEmail('');
      setIsActive(true);
    }
    setError(null);
  }, [clientToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setError('Business Name is required');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (clientToEdit) {
        await clientsApi.updateClient(clientToEdit.id, {
          business_name: businessName.trim(),
          trade_name: tradeName.trim() || undefined,
          gstin: gstin.trim().toUpperCase() || undefined,
          pan: pan.trim().toUpperCase() || undefined,
          contact_person: contactPerson.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          is_active: isActive,
        });
      } else {
        await clientsApi.createClient({
          business_name: businessName.trim(),
          trade_name: tradeName.trim() || undefined,
          gstin: gstin.trim().toUpperCase() || undefined,
          pan: pan.trim().toUpperCase() || undefined,
          contact_person: contactPerson.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          is_active: isActive,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to save client details');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-8">
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-brand-100 flex items-center justify-center text-brand-600">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">
                {clientToEdit ? 'Edit Client Details' : 'Enroll New Client'}
              </h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Manage business registration, GSTIN, PAN, and primary contact information.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 font-bold text-sm flex items-center gap-3 shadow-2xs">
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Business Name */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Legal Business / Entity Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Apex Infotech Solutions Pvt Ltd"
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
            />
          </div>

          {/* Trade Name */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Trade Name / Firm Brand (Optional)
            </label>
            <input
              type="text"
              value={tradeName}
              onChange={(e) => setTradeName(e.target.value)}
              placeholder="e.g. Apex Cloud Services"
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-semibold shadow-2xs"
            />
          </div>

          {/* GSTIN and PAN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                GSTIN (15-Character)
              </label>
              <input
                type="text"
                maxLength={15}
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
                placeholder="27AABCA1234F1Z5"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-brand-800 focus:outline-none focus:border-brand-500 focus:bg-white font-mono font-black shadow-2xs uppercase"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                PAN (10-Character)
              </label>
              <input
                type="text"
                maxLength={10}
                value={pan}
                onChange={(e) => setPan(e.target.value.toUpperCase())}
                placeholder="AABCA1234F"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-base text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-mono font-black shadow-2xs uppercase"
              />
            </div>
          </div>

          {/* Contact Person & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                Key Contact Person
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g. Vikram Malhotra (Director)"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-bold shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
                Phone Number (WhatsApp / Mobile)
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 11223"
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-mono font-bold shadow-2xs"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-extrabold uppercase tracking-wider text-slate-800 mb-2">
              Official Accounts / Tax Billing Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="accounts@apexcloud.io"
              className="w-full bg-slate-50 border border-slate-300 rounded-2xl px-4 py-3.5 text-sm text-slate-900 focus:outline-none focus:border-brand-500 focus:bg-white font-medium shadow-2xs"
            />
          </div>

          {/* Active status */}
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <input
              type="checkbox"
              id="isActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-5 h-5 rounded-lg text-brand-600 bg-white border-slate-300 focus:ring-brand-500 cursor-pointer"
            />
            <label htmlFor="isActive" className="text-sm text-slate-900 font-extrabold cursor-pointer">
              Active Client Account (Available for Compliance Filings)
            </label>
          </div>

          {/* Footer actions */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-black text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-2"
            >
              {isLoading ? 'Saving...' : clientToEdit ? 'Save Changes' : 'Enroll Client'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
