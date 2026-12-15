import { Globe, Plus, Save, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useHub, type SiteModalPrefill } from '../context/HubContext';
import { PORTAL_TRANSLATIONS } from '../i18n/portalTranslations';
import { EXTERNAL_SITE_KIND_LOCALIZED, pickText } from '../i18n/translations';
import type { ExternalSite, ExternalSiteCategory, ExternalSiteKind } from '../types/hub';
import { EXTERNAL_SITE_CATEGORIES, inferSiteCategory, normalizeExternalUrl } from '../utils/sites';
import { useModalFocus } from '../utils/useModalFocus';

interface AddSiteModalProps {
  open: boolean;
  onClose: () => void;
  defaultWorkspaceId?: string;
  defaultBoardId?: string;
  editingSite?: ExternalSite | null;
  prefill?: SiteModalPrefill;
}

const SITE_KINDS = Object.keys(EXTERNAL_SITE_KIND_LOCALIZED) as ExternalSiteKind[];

export function AddSiteModal({
  open,
  onClose,
  defaultWorkspaceId,
  defaultBoardId,
  editingSite,
  prefill,
}: AddSiteModalProps) {
  const { state, locale, dict, portalPrefs, addExternalSite, updateExternalSite } = useHub();
  const pt = PORTAL_TRANSLATIONS[locale];

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [kind, setKind] = useState<ExternalSiteKind>('reference');
  const [category, setCategory] = useState<ExternalSiteCategory>('personal');
  const [boardId, setBoardId] = useState(defaultBoardId ?? '');
  const [searchBang, setSearchBang] = useState('');
  const [searchTemplateUrl, setSearchTemplateUrl] = useState('');
  const [iconColor,setIconColor] = useState('');
  const [icon, setIcon] = useState('');
  const [description, setDescription] = useState('');
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId ?? '');
  const [pinned, setPinned] = useState(false);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [error, setError] = useState('');

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useModalFocus(open, onClose, nameInputRef);

  useEffect(() => {
    if (!open) return;
    if (editingSite) {
      setName(editingSite.name);
      setUrl(editingSite.url);
      setKind(editingSite.kind);
      setCategory(editingSite.category ?? inferSiteCategory(editingSite.kind));
      setBoardId(editingSite.boardId ?? '');
      setSearchBang(editingSite.searchBang ?? '');
      setSearchTemplateUrl(editingSite.searchTemplateUrl ?? '');
      setIconColor(editingSite.iconColor??'');
      setIcon(editingSite.icon ?? '');
      setDescription(editingSite.description ?? '');
      setWorkspaceId(editingSite.workspaceId ?? '');
      setPinned(Boolean(editingSite.pinned));
      setOpenInNewTab(editingSite.openInNewTab ?? portalPrefs.openLinksInNewTab);
    } else {
      setName(prefill?.name ?? '');
      setUrl(prefill?.url ?? '');
      setKind('reference');
      setCategory('personal');
      setBoardId(defaultBoardId ?? '');
      setSearchBang('');
      setSearchTemplateUrl('');
      setIconColor('');
      setIcon('');
      setDescription('');
      setWorkspaceId(defaultWorkspaceId ?? state.activeWorkspaceId ?? '');
      setPinned(Boolean(prefill));
      setOpenInNewTab(portalPrefs.openLinksInNewTab);
    }
    setError('');
  }, [open, editingSite, prefill, defaultWorkspaceId, defaultBoardId, state.activeWorkspaceId, portalPrefs.openLinksInNewTab]);

  if (!open) return null;

  const activeWorkspaces = state.workspaces.filter((w) => !w.archived);
  const isEditing = Boolean(editingSite);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeExternalUrl(url);
    if (!norm) {
      setError(dict.hub.siteUrlInvalidError);
      return;
    }

    const cleanBang = searchBang.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 16) || undefined;
    const cleanTemplate = searchTemplateUrl.trim() || undefined;

    if (editingSite) {
      updateExternalSite(editingSite.id, {
        name: name.trim() || norm.hostname,
        url: norm.url,
        kind,
        category,
        boardId: boardId || undefined,
        searchBang: cleanBang,
        searchTemplateUrl: cleanTemplate,
        iconColor:iconColor||undefined,
        icon: icon.trim().slice(0, 3),
        description: description.trim() || undefined,
        workspaceId: workspaceId || undefined,
        pinned,
        openInNewTab,
      });
      onClose();
      return;
    }

    const createdId = addExternalSite({
      name: name.trim() || norm.hostname,
      url: norm.url,
      kind,
      category,
      boardId: boardId || undefined,
      searchBang: cleanBang,
      searchTemplateUrl: cleanTemplate,
      iconColor:iconColor||undefined,
      icon: icon.trim().slice(0, 3) || undefined,
      description: description.trim() || undefined,
      workspaceId: workspaceId || undefined,
      pinned,
      openInNewTab,
    });
    if (!createdId) {
      setError(dict.hub.siteSaveFailedError);
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/40 dark:bg-black/65 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-site-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-lg rounded-xl border border-[#E2E6ED] dark:border-[#242C3D] bg-white dark:bg-[#121620] shadow-xl overflow-hidden focus:outline-none max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#E2E6ED] dark:border-[#242C3D]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#3B82F6]/15 dark:text-[#60A5FA] flex items-center justify-center">
              <Globe className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="add-site-modal-title"
                className="font-display text-base font-semibold text-[#111827] dark:text-[#F1F5F9]"
              >
                {isEditing ? pt.websites.editSite : dict.hub.siteModalTitle}
              </h2>
              <p className="text-xs text-[#526071] dark:text-[#94A3B8]">
                {dict.hub.siteModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.nav.close}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#526071] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {prefill?.notice && !isEditing && (
            <div
              role="status"
              className="px-3 py-2 rounded-lg border border-[#BFDBFE] dark:border-[#1E3A8A] bg-[#EFF6FF] dark:bg-[#172554]/50 text-xs text-[#1E40AF] dark:text-[#93C5FD]"
            >
              {prefill.notice}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="hub-site-name" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {dict.hub.siteNameLabel}
              </label>
              <input
                ref={nameInputRef}
                id="hub-site-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={dict.hub.siteNamePlaceholder}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm text-[#111827] dark:text-[#F1F5F9]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="hub-site-icon" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {pt.websites.iconLabel}
              </label>
              <div className="flex items-center gap-1">
              <input
                id="hub-site-icon"
                type="text"
                maxLength={3}
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder={pt.websites.iconPlaceholder}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm font-mono text-[#111827] dark:text-[#F1F5F9] min-w-0"
              />
              <input type="color" aria-label={pt.websites.iconLabel+' HEX'} value={iconColor||'#2563eb'} onChange={e=>setIconColor(e.target.value)}/>
              {iconColor&&<button type="button" aria-label={pt.customizeReset} onClick={()=>setIconColor('')}>×</button>}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="hub-site-url" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
              {dict.hub.siteUrlLabel}
            </label>
            <input
              id="hub-site-url"
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder="https://github.com"
              className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-sm font-mono text-[#111827] dark:text-[#F1F5F9]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="hub-site-category" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {pt.websites.categoryLabel}
              </label>
              <select
                id="hub-site-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExternalSiteCategory)}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-xs font-medium text-[#111827] dark:text-[#F1F5F9]"
              >
                {EXTERNAL_SITE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {pt.websites.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="hub-site-kind" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {dict.hub.siteKindLabel}
              </label>
              <select
                id="hub-site-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as ExternalSiteKind)}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-xs font-medium text-[#111827] dark:text-[#F1F5F9]"
              >
                {SITE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {pickText(EXTERNAL_SITE_KIND_LOCALIZED[k], locale)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="hub-site-desc" className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {dict.hub.siteDescLabel}
            </label>
            <input
              id="hub-site-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={dict.hub.siteDescPlaceholder}
              className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>

          {/* Collection Board + @shortcut bang */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="hub-site-board" className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {pt.ultimate.boardLabel}
              </label>
              <select
                id="hub-site-board"
                value={boardId}
                onChange={(e) => setBoardId(e.target.value)}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="">{pt.ultimate.boardNone}</option>
                <option value="daily">{pt.ultimate.boardDaily}</option>
                <option value="study">{pt.ultimate.boardStudy}</option>
                <option value="build">{pt.ultimate.boardBuild}</option>
                <option value="media">{pt.ultimate.boardMedia}</option>
                {(portalPrefs.customBoards ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="hub-site-bang" className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {pt.ultimate.siteBangLabel}
              </label>
              <input
                id="hub-site-bang"
                type="text"
                value={searchBang}
                onChange={(e) => setSearchBang(e.target.value)}
                placeholder={pt.ultimate.siteBangPlaceholder}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
          </div>

          {searchBang.trim() && (
            <div className="space-y-1">
              <label htmlFor="hub-site-template" className="block text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                {pt.ultimate.siteSearchTemplateLabel}
              </label>
              <input
                id="hub-site-template"
                type="text"
                value={searchTemplateUrl}
                onChange={(e) => setSearchTemplateUrl(e.target.value)}
                placeholder={pt.ultimate.siteSearchTemplatePlaceholder}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#262F3D] bg-[#F7F9FC] dark:bg-[#0D1117] text-xs font-mono text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {pt.ultimate.siteBangHint}
              </p>
            </div>
          )}

          {activeWorkspaces.length > 0 && (
            <div className="space-y-1">
              <label htmlFor="hub-site-desk" className="block text-xs font-medium text-[#111827] dark:text-[#F1F5F9]">
                {dict.hub.siteDeskLabel}
              </label>
              <select
                id="hub-site-desk"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="w-full px-3 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] bg-[#F5F7FA] dark:bg-[#181E2B] text-xs text-[#111827] dark:text-[#F1F5F9]"
              >
                <option value="">{dict.hub.siteDeskGeneralOption}</option>
                {activeWorkspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#111827] dark:text-[#F1F5F9] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8] rounded"
              />
              <span>{pt.websites.pinnedOnRibbon}</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-[#111827] dark:text-[#F1F5F9] cursor-pointer">
              <input
                type="checkbox"
                checked={openInNewTab}
                onChange={(e) => setOpenInNewTab(e.target.checked)}
                className="w-4 h-4 accent-[#1D4ED8] rounded"
              />
              <span>{pt.websites.openInNewTabLabel}</span>
            </label>
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-[#E2E6ED] dark:border-[#242C3D] text-xs font-medium text-[#526071] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] text-white text-xs font-medium cursor-pointer"
            >
              {isEditing ? (
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{isEditing ? dict.common.save : dict.hub.saveSiteBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
