'use client';
import { AdminFilters, BulkEditor } from '@/components/AdminCatalogTools';
import { adminCatalog, type Filters } from '@/lib/adminCatalog';
import { seasonOptions } from '@/lib/catalogSeasons';
import type { Sort } from '@/lib/shirtFilters';
import { productTitle } from '@/lib/productTitle';

import { displaySizes } from '@/lib/shirtSizes';
import { finishDraft, watchDrafts } from '@/lib/preorderDrafts';
import { preorderPrice } from '@/lib/preorderPricing';
import leagueClubs from '@/data/league-clubs.json';
import React, { useState } from 'react';
import SeasonPicker from '@/components/SeasonPicker';
import CatalogPhotoPicker from '@/components/CatalogPhotoPicker';
import CatalogPhoto from '@/components/CatalogPhoto';
import StockQuantityControl from '@/components/StockQuantityControl';
import CouponsPanel from '@/components/CouponsPanel';
import OrdersPanel from '@/components/OrdersPanel';
import CustomersPanel from '@/components/CustomersPanel';
import SizeChartEditor from '@/components/SizeChartEditor';
import { productUrl } from '@/utils/productUrl';
import Link from 'next/link';
import { useStore } from '@/contexts/StoreContext';
import { Product, Category } from '@/types';
import {
  PlusCircle, 
  Settings, 
  Package, 
  Trash2, 
  Edit3, 
  Search, 
  Check, 
  AlertCircle, 
  LogOut, 
  Save, 
  X, 
  Download, 
  RotateCcw,
  Eye,
  Trophy,
  Globe2,
  Image as ImageIcon
} from 'lucide-react';

const DEFAULT_SEASON = '2026/27';
const formatPrice = (value: number) => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const parsePrice = (text: string) => Number(text.replaceAll('.', '').replace(',', '.'));
function maskPrice(text: string) {
  const digits = text.replace(/\D/g, '');
  return digits ? formatPrice(Number(digits) / 100) : '';
}

function priceInput(set: (text: string) => void) {
  return {
    inputMode: 'numeric' as const,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.currentTarget.value;
      const deleting = (e.nativeEvent as InputEvent).inputType?.startsWith('delete');
      set(deleting && !/[1-9]/.test(raw) ? '' : maskPrice(raw));
    },
  };
}
const uniformNames: Record<Product['type'], string> = {
  home: 'I', away: 'II', third: 'III', special: 'Edição especial', retro: 'Retrô', training: 'Treino',
};



const PRESET_SAMPLE_IMAGES = [
  { label: 'Camisa Vermelha / Preta', url: 'https://images.unsplash.com/photo-1577223625816-7546f13df25d?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camisa Branca / Escura', url: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camisa Verde Esmeralda', url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camisa Vermelho Vivo', url: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camisa Azul Celeste', url: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=800&q=80' },
  { label: 'Camisa Amarela Canarinho', url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80' },
];

export default function AdminDashboardPage() {
  const { 
    products,
    stock,
    setStockQuantity,
    addProduct, 
    updateProduct,
    updateProducts,
    deleteProduct, 
    resetToDefaultProducts, 
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    resetToDefaultCategories,
    isAdmin, 
    adminUser,
    logout, 
    storeConfig, 
    updateStoreConfig 
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'customers' | 'products' | 'new_product' | 'categories' | 'settings' | 'sizes' | 'coupons'>('products');
  const [filters, setFilters] = useState<Filters>({});
  const [sort, setSort] = useState<Sort>('season');
  const [selection, setSelection] = useState(new Set<string>());
  const [filterSearch, setFilterSearch] = useState('');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [catalogView, setCatalogView] = useState<'live' | 'missing' | 'review'>('live');
  const pendingOnly = catalogView !== 'live';
  const [drafts, setDrafts] = useState<Product[]>([]);
  const [draftError, setDraftError] = useState(false);
  const [editingDraft, setEditingDraft] = useState(false);
  const [page, setPage] = useState(0);
  React.useEffect(() => {
    if (!isAdmin) return;
    return watchDrafts(items => { setDrafts(items); setDraftError(false); }, () => setDraftError(true));
  }, [isAdmin]);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Form states for New / Edit Product
  const [name, setName] = useState('');
  const [manualClub, setManualClub] = useState(false);
  const [team, setTeam] = useState('');
  const [category, setCategory] = useState<'championship' | 'national'>('championship');
  const [subcategory, setSubcategory] = useState('brasileirao');
  const [type, setType] = useState<Product['type']>('home');
  const [season, setSeason] = useState(DEFAULT_SEASON);
  const clubDivisions = category === 'championship' ? (leagueClubs as Record<string, string[][]>)[subcategory] : undefined;
  const [gender, setGender] = useState<'Masculino' | 'Feminino' | ''>('Masculino');
  const [version, setVersion] = useState<'torcedor' | 'jogador'>('torcedor');
  const [isReadyDelivery, setIsReadyDelivery] = useState(true);
  const [price, setPrice] = useState('159,90');
  const [premiumSpecial, setPremiumSpecial] = useState(false);
  const [originalPrice, setOriginalPrice] = useState('');
  const [description, setDescription] = useState('');
  const [sizes, setSizes] = useState<string[]>(['P', 'M', 'G', 'GG']);
  const [imageUrl, setImageUrl] = useState('');
  const [imageList, setImageList] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoFormKey, setPhotoFormKey] = useState(0);
  const [inStock, setInStock] = useState(true);
  const [featured, setFeatured] = useState(true);
  const [isNew, setIsNew] = useState(false);
  const [hasPatchOption, setHasPatchOption] = useState(true);
  const [patchPrice, setPatchPrice] = useState('15.00');
  const [hasCustomizationOption, setHasCustomizationOption] = useState(false);
  const [customizationPrice, setCustomizationPrice] = useState('20.00');

  // Form states for New / Edit Category
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catType, setCatType] = useState<'championship' | 'national'>('championship');
  const [catCountry, setCatCountry] = useState('');
  const [catContinent, setCatContinent] = useState('América do Sul');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [uploadingCategory, setUploadingCategory] = useState(false);
  const [categoryFormKey, setCategoryFormKey] = useState(0);

  // Store settings form
  const [configStoreName, setConfigStoreName] = useState(storeConfig.storeName);
  const [configWhatsapp, setConfigWhatsapp] = useState(storeConfig.whatsappNumber);
  const [configInstagram, setConfigInstagram] = useState(storeConfig.instagram || '');
  const [heroTitle, setHeroTitle] = useState(storeConfig.heroTitle);
  const [footerDescription, setFooterDescription] = useState(storeConfig.footerDescription);
  const [faqTitle, setFaqTitle] = useState(storeConfig.faqTitle);
  const [faqItems, setFaqItems] = useState(storeConfig.faqItems);
  const [heroDescription, setHeroDescription] = useState(storeConfig.heroDescription);
  const [configBanner, setConfigBanner] = useState(storeConfig.bannerText);
  const [configPixKey, setConfigPixKey] = useState(storeConfig.pixKey || '');
  React.useEffect(() => {
    setConfigStoreName(storeConfig.storeName);
    setConfigWhatsapp(storeConfig.whatsappNumber);
    setConfigInstagram(storeConfig.instagram || '');
    setHeroTitle(storeConfig.heroTitle);
    setHeroDescription(storeConfig.heroDescription);
    setFooterDescription(storeConfig.footerDescription);
    setFaqTitle(storeConfig.faqTitle);
    setFaqItems(storeConfig.faqItems);
    setConfigBanner(storeConfig.bannerText);
    setConfigPixKey(storeConfig.pixKey || '');
  }, [storeConfig]);

  const reportFailure = () => alert('Não foi possível salvar no Firebase. Verifique sua conexão e sua permissão de administrador.');

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="bg-[#1e2021] border border-[#333537] p-5 sm:p-8 text-center max-w-md w-full shadow-2xl">
          <div className="w-16 h-16 bg-[#0c0e10] border border-[#333537] text-[#FFD900] flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} />
          </div>
          <h1 className="text-xl font-bold uppercase text-white font-headline-sm mb-1">Acesso Restrito</h1>
          <p className="text-xs text-[#c6c9ac] mb-6 font-mono">
            Você precisa estar autenticado como administrador para acessar o painel.
          </p>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#FFD900] text-[#121415] font-black text-xs uppercase tracking-wider hover:bg-white transition-all shadow"
          >
            Fazer Login no Painel
          </Link>
        </div>
      </div>
    );
  }

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleToggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleAddImageUrl = () => {
    const url = imageUrl.trim();
    if (url) {
      setImageList((prev) => prev.includes(url) ? prev : [...prev, url]);
      setImageUrl('');
    }
  };

  const handleRemoveImageUrl = (index: number) => {
    setImageList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetPresetImage = (url: string) => {
    setImageList((prev) => prev.includes(url) ? prev : [...prev, url]);
  };

  const resetProductForm = () => {
    setEditingDraft(false);
    setPhotoFormKey((key) => key + 1);
    setEditingProductId(null);
    setName('');
    setManualClub(false);
    setTeam('');
    setCategory('championship');
    setSubcategory('brasileirao');
    setType('home');
    setSeason(DEFAULT_SEASON);
    setGender('Masculino');
    setVersion('torcedor');
    setIsReadyDelivery(true);
    setPrice('159,90');
    setPremiumSpecial(false);
    setOriginalPrice('');
    setDescription('');
    setSizes(['P', 'M', 'G', 'GG']);
    setImageUrl('');
    setImageList([]);
    setInStock(true);
    setFeatured(false);
    setIsNew(false);
    setHasPatchOption(true);
    setPatchPrice('15.00');
    setHasCustomizationOption(false);
    setCustomizationPrice('20.00');
  };

  const startEditProduct = (prod: Product) => {
    setEditingDraft(pendingOnly);
    setEditingProductId(prod.id);
    const generated = [prod.team, uniformNames[prod.type], prod.season].join(' ');
    const baseName = prod.gender === 'Feminino' ? prod.name.replace(/ · Feminina$/, '') : prod.name;
    setName(baseName === generated ? '' : baseName);
    setManualClub(false);
    setTeam(prod.team);
    setCategory(prod.category);
    setSubcategory(prod.subcategory);
    setType(prod.type);
    setSeason(prod.season || DEFAULT_SEASON);
    setGender(prod.gender ?? '');
    setVersion(prod.version || 'torcedor');
    setIsReadyDelivery(prod.isReadyDelivery ?? true);
    setPrice(formatPrice(prod.price));
    setPremiumSpecial(!!prod.premiumSpecial);
    setOriginalPrice(prod.originalPrice == null ? '' : formatPrice(prod.originalPrice));
    setDescription(prod.description || '');
    setSizes(prod.sizes || ['P', 'M', 'G', 'GG']);
    setImageList(prod.images || []);
    setInStock(prod.inStock);
    setFeatured(prod.featured);
    setIsNew(prod.isNew);
    setHasPatchOption(prod.hasPatchOption ?? true);
    setPatchPrice((prod.patchPrice ?? 15).toString());
    setHasCustomizationOption(prod.hasCustomizationOption ?? true);
    setCustomizationPrice((prod.customizationPrice ?? 20).toString());
    setActiveTab('new_product');
  };

  function chooseCategory(kind: Product['category'], slug?: string) {
    const choice = categories.find(c => c.type === kind && (slug === undefined || c.slug === slug));
    setCategory(kind);
    setSubcategory(choice?.slug ?? '');
    setTeam(kind === 'national' ? choice?.name ?? '' : '');
    setManualClub(false);
  }

  const availableSizes = isReadyDelivery ? sizes : displaySizes(sizes);
  const automaticName = team.trim() ? [team.trim(), uniformNames[type], season].join(' ') : '';

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhoto) return;

    if (!team.trim()) {
      alert('Informe o time, clube ou seleção.');
      return;
    }

    if (!availableSizes.length) { alert('Selecione pelo menos um tamanho disponível.'); return; }
    const parsedPrice = isReadyDelivery ? parsePrice(price) : preorderPrice(type, version, premiumSpecial);
    const parsedOriginalPrice = originalPrice ? parsePrice(originalPrice) : undefined;
    const pendingPhoto = imageUrl.trim();
    const images = pendingPhoto && !imageList.includes(pendingPhoto) ? [...imageList, pendingPhoto] : imageList;

    const productPayload = {
      name: productTitle({ name: name.trim() || automaticName, gender: gender || undefined }),
      team: team.trim(),
      category,
      subcategory,
      price: parsedPrice,
      premiumSpecial: type === 'special' && premiumSpecial,
      originalPrice: parsedOriginalPrice,
      description: description.trim() || `Camisa ${team} temporada ${season}. Confeccionada com materiais de alta qualidade e respirabilidade.`,
      images,
      sizes: availableSizes,
      type,
      season,
      version,
      ...(gender && { gender }),
      isReadyDelivery,
      inStock,
      featured,
      isNew,
      hasPatchOption,
      patchPrice: parseFloat(patchPrice) || 15,
      hasCustomizationOption,
      customizationPrice: parseFloat(customizationPrice) || 20,
    };

    if (editingProductId && editingDraft) {
      if (!images.length) { alert('Adicione uma foto antes de publicar a camisa.'); return; }
      await finishDraft(editingProductId, productPayload);
      showNotification('Camisa publicada na loja!');
    } else if (editingProductId) {
      await updateProduct(editingProductId, productPayload);
      showNotification('Camisa atualizada com sucesso!');
    } else {
      await addProduct(productPayload);
      showNotification('Nova camisa cadastrada com sucesso!');
    }

    resetProductForm();
    setActiveTab('products');
  };

  // Category handlers
  const resetCategoryForm = () => {
    setCategoryFormKey(key => key + 1);
    setEditingCategoryId(null);
    setCatName('');
    setCatSlug('');
    setCatType('championship');
    setCatCountry('');
    setCatContinent('América do Sul');
    setCatImageUrl('');
  };

  const startEditCategory = (cat: Category) => {
    setCategoryFormKey(key => key + 1);
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatType(cat.type);
    setCatCountry(cat.country || '');
    setCatContinent(cat.continent || 'América do Sul');
    setCatImageUrl(cat.imageUrl || '');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingCategory) return;
    if (!catName.trim() || !catSlug.trim()) {
      alert('Informe o nome e o slug da categoria!');
      return;
    }

    const catPayload = {
      name: catName.trim(),
      slug: catSlug.trim().toLowerCase().replace(/[^a-z0-9]/g, '-'),
      type: catType,
      country: catCountry.trim() || undefined,
      continent: catContinent.trim() || undefined,
      imageUrl: catImageUrl.trim() || undefined,
    };

    if (editingCategoryId) {
      await updateCategory(editingCategoryId, catPayload);
      showNotification('Categoria/Campeonato atualizado!');
    } else {
      await addCategory(catPayload);
      showNotification('Nova categoria/campeonato cadastrado!');
    }

    resetCategoryForm();
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const questions = faqItems.map(({ question, answer }) => ({ question: question.trim(), answer: answer.trim() }));
    if ((questions.length && !faqTitle.trim()) || questions.some(item => !item.question || !item.answer)) {
      alert('Preencha o título, as perguntas e as respostas ou remova os itens vazios.');
      return;
    }

    await updateStoreConfig({
      storeName: configStoreName,
      whatsappNumber: configWhatsapp,
      instagram: configInstagram,
      bannerText: configBanner.trim(),
      heroTitle: heroTitle.trim(),
      heroDescription: heroDescription.trim(),
      footerDescription: footerDescription.trim(),
      faqTitle: faqTitle.trim(),
      faqItems: questions,
      pixKey: configPixKey,
    });
    showNotification('Configurações da loja salvas com sucesso!');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(products, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `catalogo-jopi-sport-shop-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const withPhotos = drafts.filter(draft => draft.images.length > 0);
  const withoutPhotos = drafts.filter(draft => !draft.images.length);
  const listed = catalogView === 'live' ? products : catalogView === 'review' ? withPhotos : withoutPhotos;
  const { groups, result: filteredProducts } = adminCatalog(listed, categories, filters, filterSearch, sort);
  function changeFilters(next: Filters) {
    if (next.team !== filters.team && next.season?.length) {
      const available = seasonOptions(next.team?.length ? listed.filter(p=>next.team?.includes(p.team)) : listed);
      next = { ...next, season: next.season.filter(s=>s==='older' ? available.hasOlder : available.recent.includes(s)) };
    }
    setFilters(next); setPage(0); setSelection(new Set());
  }
  function resetFilters() {
    changeFilters({}); setFilterSearch(''); setSort('season');
  }
  const pages = Math.ceil(filteredProducts.length / 24);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const rows = filteredProducts.slice(currentPage * 24, currentPage * 24 + 24);
  const selectedIds = new Set(filteredProducts.filter(p=>selection.has(p.id)).map(p=>p.id));
  const allOnPage = rows.length > 0 && rows.every(p=>selectedIds.has(p.id));
  function toggleRows(items: Product[], checked: boolean) {
    const next = new Set(selectedIds);
    for (const item of items) {
      if (checked) next.add(item.id); else next.delete(item.id);
    }
    setSelection(next);
  }

  return (
    <div className="bg-[#F4F5F7] page-spacing">
      <div className="max-w-7xl mx-auto px-4 lg:px-12">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <div className="inline-flex items-center gap-2 bg-[#FFD900] text-black px-3 py-0.5 rounded text-xs font-black uppercase mb-1">
              PAINEL ADMIN JOPI SPORT SHOP
            </div>
            <h1 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-black">
              Gestão da Loja &amp; Catálogo
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {adminUser && (
              <div className="flex items-center gap-2 bg-white border border-neutral-300 rounded-lg px-3 py-1.5 shadow-sm">
                {adminUser.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={adminUser.picture}
                    alt={adminUser.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#FFD900]"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-black text-[#FFD900] font-black text-xs flex items-center justify-center">
                    {adminUser.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="text-left leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-black">{adminUser.name}</span>
                    {adminUser.loginMethod === 'google' && (
                      <span className="bg-[#4285F4]/15 text-[#1a73e8] text-[9px] font-black uppercase px-1.5 py-0.5 rounded border border-[#4285F4]/30">
                        Google
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-neutral-500 font-mono block truncate max-w-[170px]">
                    {adminUser.email}
                  </span>
                </div>
              </div>
            )}

            <Link
              href="/"
              className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-black text-xs font-black uppercase flex items-center gap-1.5 transition"
            >
              <Eye size={15} /> Ver Loja
            </Link>
            <button
              onClick={logout}
              className="px-4 py-2 rounded-lg bg-black text-[#FFD900] hover:bg-neutral-800 text-xs font-black uppercase flex items-center gap-1.5 transition"
              title="Desconectar do painel"
            >
              <LogOut size={15} /> Sair
            </button>
          </div>
        </div>

        {successMessage && (
          <div className="mt-4 p-4 bg-[#FFFBE6] border-2 border-[#FFD900] text-black text-xs font-black uppercase rounded-xl flex items-center gap-2">
            <Check size={18} className="text-black stroke-[3]" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap border-b border-neutral-300 mt-6 gap-2 sm:gap-4">
          <button className={'py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase border-b-2 ' + (activeTab === 'orders' ? 'border-black' : 'border-transparent')} onClick={() => setActiveTab('orders')}>Pedidos</button>
          <button className={'py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase border-b-2 ' + (activeTab === 'customers' ? 'border-black' : 'border-transparent')} onClick={() => setActiveTab('customers')}>Clientes</button>
          <button className={'py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase border-b-2 ' + (activeTab === 'coupons' ? 'border-black' : 'border-transparent')} onClick={() => setActiveTab('coupons')}>Cupons</button>
          <button
            onClick={() => {
              setActiveTab('products');
              resetProductForm();
            }}
            className={`py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'products'
                ? 'border-black text-black'
                : 'border-transparent hover:bg-[#ffe64d]'
            }`}
          >
            <Package size={16} />
            <span>Gerenciar Camisas ({products.length})</span>
          </button>

          <button
            onClick={() => { resetProductForm(); setActiveTab('new_product'); }}
            className={`py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'new_product'
                ? 'border-black text-black'
                : 'border-transparent hover:bg-[#ffe64d]'
            }`}
          >
            <PlusCircle size={16} />
            <span>Cadastrar Nova Camisa</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-black text-black'
                : 'border-transparent hover:bg-[#ffe64d]'
            }`}
          >
            <Trophy size={16} />
            <span>Categorias &amp; Bandeiras ({categories.length})</span>
          </button>

          <button className={'py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase border-b-2 ' + (activeTab === 'sizes' ? 'border-black' : 'border-transparent')} onClick={() => setActiveTab('sizes')}>Tabela de medidas</button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`py-3 px-4 rounded-t bg-[#FFD900] text-black text-xs font-black uppercase tracking-wider flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'settings'
                ? 'border-black text-black'
                : 'border-transparent hover:bg-[#ffe64d]'
            }`}
          >
            <Settings size={16} />
            <span>Configurações &amp; WhatsApp</span>
          </button>
        </div>

        {activeTab === 'coupons' && <CouponsPanel />}
        {activeTab === 'orders' && <OrdersPanel />}
        {activeTab === 'customers' && <CustomersPanel />}
        {activeTab === 'sizes' && <SizeChartEditor />}
        {/* TAB 1: PRODUCT LIST */}
        {activeTab === 'products' && (
          <div className="mt-6 space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm">
                <span className="text-[10px] text-neutral-500 font-black uppercase">Total de Camisas</span>
                <div className="text-2xl font-black text-black mt-1">{products.length}</div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm">
                <span className="text-[10px] text-neutral-500 font-black uppercase">Pronta Entrega</span>
                <div className="text-2xl font-black text-[#008A3E] mt-1">
                  {products.filter((p) => p.isReadyDelivery).length}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm">
                <span className="text-[10px] text-neutral-500 font-black uppercase">Versão Jogador</span>
                <div className="text-2xl font-black text-black mt-1">
                  {products.filter((p) => p.version === 'jogador').length}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm">
                <span className="text-[10px] text-neutral-500 font-black uppercase">Preço Médio</span>
                <div className="text-2xl font-black text-black mt-1">
                  R$ {formatPrice(products.reduce((acc, p) => acc + p.price, 0) / (products.length || 1))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-black">
              <button type="button" aria-pressed={!pendingOnly} onClick={() => { setCatalogView('live'); resetFilters(); }}
                className="rounded-lg border bg-white px-4 py-3 aria-pressed:bg-[#FFD900]">Na loja ({products.length})</button>
              <button type="button" aria-pressed={catalogView === 'missing'} onClick={() => { setCatalogView('missing'); resetFilters(); }}
                className="rounded-lg border bg-white px-4 py-3 aria-pressed:bg-[#FFD900]">Pendentes de foto ({withoutPhotos.length})</button>
              <button type="button" aria-pressed={catalogView === 'review'} onClick={() => { setCatalogView('review'); resetFilters(); }}
                className="rounded-lg border bg-white px-4 py-3 aria-pressed:bg-[#FFD900]">Revisar fotos ({withPhotos.length})</button>
              {pendingOnly && <p className="w-full font-normal">{catalogView === 'review'
                ? 'Estas camisas ainda não estão na loja. Confira a foto, a temporada e a versão antes de publicar.'
                : 'Adicione a foto e salve para publicar.'}</p>}
              {draftError && <p role="alert">Não foi possível consultar as camisas pendentes. Recarregue a página.</p>}
            </div>
            {/* Filter and Add */}
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Buscar camisa por nome, time ou liga..."
                  value={filterSearch}
                  onChange={(e) => { setFilterSearch(e.target.value); changeFilters(filters); }}
                  className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-4 py-2 pl-10 text-xs text-black focus:outline-none focus:border-black font-medium"
                />
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              </div>

              <button
                onClick={() => {
                  resetProductForm();
                  setActiveTab('new_product');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#FFD900] hover:bg-[#E6C300] text-black font-black text-xs uppercase flex items-center justify-center gap-1.5 transition"
              >
                <PlusCircle size={15} />
                <span>CADASTRAR CAMISA</span>
              </button>
            </div>

            <AdminFilters key={catalogView} groups={groups} filters={filters} change={changeFilters} reset={resetFilters}
              sort={sort} reorder={value=>{setSort(value);setPage(0);}} />
            <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 text-xs text-black">
              <div className="flex flex-wrap items-center gap-3">
                <strong aria-live="polite">{filteredProducts.length} {filteredProducts.length===1?'resultado':'resultados'}{!pendingOnly && ' · '+selectedIds.size+(selectedIds.size===1?' selecionada':' selecionadas')}</strong>
                {!pendingOnly && rows.length>0 && <>
                  <label className="flex min-h-10 cursor-pointer items-center gap-2">
                    <input type="checkbox" className="size-4 accent-black" checked={allOnPage}
                      ref={box=>{if(box) box.indeterminate=!allOnPage && rows.some(p=>selectedIds.has(p.id));}}
                      onChange={e=>toggleRows(rows,e.target.checked)}/>Selecionar página ({rows.length})
                  </label>
                  <button type="button" className="min-h-10 cursor-pointer rounded-md bg-black px-3 font-bold text-white disabled:opacity-50"
                    disabled={selectedIds.size===filteredProducts.length} onClick={()=>toggleRows(filteredProducts,true)}>
                    Selecionar todos os resultados ({filteredProducts.length})
                  </button>
                </>}
              </div>
              {!pendingOnly && selectedIds.size>0 && <BulkEditor count={selectedIds.size}
                clear={()=>setSelection(new Set())} save={async changes=>{
                  await updateProducts(selectedIds,changes);
                  setSelection(new Set());
                  showNotification('Alterações salvas em '+selectedIds.size+(selectedIds.size===1?' camisa.':' camisas.'));
                }}/>}
            </div>
            {pages > 1 && <div className="flex items-center justify-end gap-3 text-xs text-black">
              <button disabled={!currentPage} onClick={() => setPage(currentPage - 1)} className="rounded border bg-white p-3 disabled:opacity-40">Anterior</button>
              <span>Página {currentPage + 1} de {pages}</span>
              <button disabled={currentPage + 1 >= pages} onClick={() => setPage(currentPage + 1)} className="rounded border bg-white p-3 disabled:opacity-40">Próxima</button>
            </div>}
            {/* Table */}
            <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-neutral-100 border-b border-neutral-200 text-neutral-700 uppercase font-black text-[11px]">
                      <th className="p-3.5">Camisa</th>
                      <th className="p-3.5">Versão</th>
                      <th className="p-3.5">Disponibilidade</th>
                      <th className="p-3.5">Preço</th>
                      {!pendingOnly && <th className="p-3.5">Estoque</th>}
                      {!pendingOnly && <th className="p-3.5">Destaque</th>}
                      <th className="p-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {rows.map((prod) => (
                      <tr key={prod.id} className={!pendingOnly && selectedIds.has(prod.id) ? "bg-amber-50" : "hover:bg-neutral-50 transition"}>
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            {!pendingOnly && <input type="checkbox" aria-label={'Selecionar '+productTitle(prod)+' '+prod.version}
                              checked={selectedIds.has(prod.id)} onChange={e=>toggleRows([prod],e.target.checked)}
                              className="size-4 shrink-0 cursor-pointer accent-black" />}
                            <div className="w-12 h-12 rounded-lg bg-[#F8F9FA] overflow-hidden shrink-0 border border-neutral-200 flex items-center justify-center">
                              {prod.images && prod.images.length > 0 ? (
                                <CatalogPhoto src={prod.images[0]} alt={productTitle(prod)} loading="lazy" className="w-full h-full object-cover" />
                              ) : (
                                <ImageIcon aria-label="Sem foto" size={20} className="text-neutral-400" />
                              )}
                            </div>
                            <div>
                              <div className="font-black text-black uppercase">{productTitle(prod)}</div>
                              {pendingOnly && <button type="button" onClick={() => startEditProduct(prod)}
                                className="mt-1 cursor-pointer whitespace-nowrap rounded bg-[#FFD900] px-3 py-2 font-bold text-black">{prod.images.length ? 'Revisar camisa' : 'Adicionar foto'}</button>}
                              <div className="text-[11px] text-neutral-500 font-medium">
                                {prod.team} • {prod.season}
                                {!pendingOnly && <div className="mt-1 flex flex-wrap gap-x-2">
                                  {!prod.inStock && <span className="font-bold text-red-700">Venda desativada</span>}
                                  {prod.isNew && <span>Lançamento</span>}
                                  {prod.hasCustomizationOption !== false && <span>Personalizável</span>}
                                </div>}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-3.5">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded border ${
                            prod.version === 'jogador'
                              ? 'bg-black text-[#FFD900] border-black'
                              : 'bg-neutral-100 text-neutral-800 border-neutral-300'
                          }`}>
                            {prod.version === 'jogador' ? 'Jogador' : 'Torcedor'}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <button
                            disabled={pendingOnly}
                            onClick={() => updateProduct(prod.id, { isReadyDelivery: !prod.isReadyDelivery }).catch(reportFailure)}
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded transition ${
                              prod.isReadyDelivery
                                ? 'bg-[#E8F8EE] text-[#008A3E]'
                                : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {prod.isReadyDelivery ? 'Pronta Entrega' : 'Sob Encomenda'}
                          </button>
                        </td>

                        <td className="p-3.5 font-black text-black">
                          R$ {formatPrice(prod.price)}
                          {prod.originalPrice != null && prod.originalPrice > prod.price && (
                            <div className="text-[10px] text-neutral-400 line-through">
                              R$ {formatPrice(prod.originalPrice)}
                            </div>
                          )}
                        </td>

                        {!pendingOnly && <><td className="p-3.5">
                          <StockQuantityControl
                            key={`${prod.id}:${stock[prod.id] ?? 0}`}
                            quantity={stock[prod.id] ?? 0}
                            onChange={(expected, next) => setStockQuantity(prod.id, expected, next)}
                          />
                        </td>

                        <td className="p-3.5">
                          <button
                            onClick={() => updateProduct(prod.id, { featured: !prod.featured }).catch(reportFailure)}
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded transition ${
                              prod.featured
                                ? 'bg-[#FFD900] text-black font-black'
                                : 'bg-neutral-100 text-neutral-400'
                            }`}
                          >
                            {prod.featured ? 'Destaque' : 'Normal'}
                          </button>
                        </td></>}

                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {!pendingOnly && <Link
                              href={productUrl(prod.id)}
                              className="p-1.5 rounded text-neutral-500 hover:text-black hover:bg-neutral-100 transition"
                              title="Ver na loja"
                            >
                              <Eye size={15} />
                            </Link>}
                            <button
                              onClick={() => startEditProduct(prod)}
                              className="p-1.5 rounded text-black hover:bg-neutral-100 transition"
                              title="Editar"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Deseja excluir "${productTitle(prod)}"?`)) {
                                  await (pendingOnly ? finishDraft(prod.id) : deleteProduct(prod.id)).then(() => showNotification('Camisa excluída com sucesso!')).catch(reportFailure);
                                }
                              }}
                              className="p-1.5 rounded text-red-600 hover:bg-red-50 transition"
                              title="Excluir"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: REGISTER / EDIT FORM */}
        {activeTab === 'new_product' && (
          <div className="mt-6">
            <form onSubmit={e => handleSaveProduct(e).catch(reportFailure)} className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h2 className="text-base font-black uppercase text-black">
                  {editingProductId ? 'Editar Manto' : 'Cadastrar Novo Manto'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs font-bold text-neutral-500 hover:text-black flex items-center gap-1"
                  >
                    <X size={13} /> Cancelar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Nome da camisa (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder={automaticName ? productTitle({ name: automaticName, gender: gender || undefined }) : "Gerado pelo clube, tipo e temporada"}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-bold text-black focus:outline-none focus:border-black uppercase" />
                </div>

                {/* Versão: Torcedor ou Jogador */}
                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Versão da Camisa:*
                  </label>
                  <select
                    value={version}
                    onChange={(e) => setVersion(e.target.value as Product['version'])}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-black text-black focus:outline-none focus:border-black"
                  >
                    <option value="torcedor">Versão Torcedor (Padrão)</option>
                    <option value="jogador">Versão Jogador (Slim Fit / Termocolada)</option>
                  </select>
                </div>

                <label className="block text-[11px] font-black uppercase text-neutral-700">
                  Gênero
                  <select
                    value={gender}
                    required={!editingProductId}
                    onChange={event => setGender(event.target.value as typeof gender)}
                    className="mt-1 block w-full rounded-lg border border-neutral-300 bg-[#F8F9FA] px-3.5 py-2 text-xs font-black text-black focus:border-black focus:outline-none"
                  >
                    <option value="" disabled>Selecione o gênero</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Feminino">Feminina</option>
                  </select>
                </label>

                {/* Disponibilidade: Pronta Entrega vs Sob Encomenda */}
                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Disponibilidade:*
                  </label>
                  <select
                    value={isReadyDelivery ? 'ready' : 'order'}
                    onChange={(e) => setIsReadyDelivery(e.target.value === 'ready')}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-black text-black focus:outline-none focus:border-black"
                  >
                    <option value="ready">Pronta Entrega Imediata</option>
                    <option value="order">Sob Encomenda</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Categoria:
                  </label>
                  <select
                    value={category}
                    onChange={e => chooseCategory(e.target.value as Product['category'])}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black font-bold"
                  >
                    <option value="championship">Campeonatos / Clubes</option>
                    <option value="national">Seleções Mundiais</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Liga ou País:*
                  </label>
                  <select
                    value={subcategory}
                    onChange={e => chooseCategory(category, e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black font-bold"
                  >
                    {categories
                      .filter((c) => c.type === category)
                      .map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="product-team" className="block mb-1 text-[11px] font-black uppercase text-neutral-700">Time / Clube / Seleção:*</label>
                  {clubDivisions && <select id="product-team" required value={manualClub ? '__other' : team}
                    onChange={event => {
                      const other = event.target.value === '__other';
                      setManualClub(other);
                      setTeam(other ? '' : event.target.value);
                    }}
                    className="w-full rounded-lg border border-neutral-300 bg-[#F8F9FA] px-3.5 py-2 text-xs font-bold text-black">
                    <option value="" disabled>Selecione o clube</option>
                    {team && !manualClub && !clubDivisions.flat().includes(team) && <option value={team}>{team}</option>}
                    {clubDivisions.map((clubs, index) => <optgroup key={index} label={index === 0 ? 'Primeira divisão' : 'Segunda divisão'}>
                      {clubs.map(club => <option key={club} value={club}>{club}</option>)}
                    </optgroup>)}
                    <option value="__other">Outro clube</option>
                  </select>}
                  {(!clubDivisions || manualClub) && <input id={clubDivisions ? 'other-club' : 'product-team'} aria-label="Nome do clube ou seleção"
                    value={team} required onChange={event => setTeam(event.target.value)} placeholder="Nome do clube ou seleção"
                    className="w-full rounded-lg border border-neutral-300 bg-[#F8F9FA] px-3.5 py-2 text-xs font-bold text-black" />}
                </div>
                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Tipo de Camisa:
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as Product['type'])}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  >
                    <option value="home">Titular (I)</option>
                    <option value="away">Reserva (II)</option>
                    <option value="third">3º Uniforme (III)</option>
                    <option value="special">Edição especial</option>
                    <option value="retro">Retrô</option>
                    <option value="training">Treino</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="product-season" className="text-[11px] font-black uppercase text-neutral-700 block mb-1">Temporada / Ano</label>
                  <SeasonPicker value={season} onChange={setSeason} />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Preço de Venda (R$):*
                  </label>
                  <input
                    type="text"
                    value={isReadyDelivery ? price : formatPrice(preorderPrice(type, version, premiumSpecial))}
                    readOnly={!isReadyDelivery}
                    aria-label="Preço de venda"
                    {...(isReadyDelivery ? priceInput(setPrice) : {})}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-black text-black focus:outline-none focus:border-black"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="original-price" className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Preço Original (R$) - Para desconto:
                  </label>
                  <input
                    id="original-price"
                    type="text"
                    placeholder="Ex: 219,90 (opcional)"
                    value={originalPrice}
                    aria-label="Preço original"
                    {...priceInput(setOriginalPrice)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                  {originalPrice && parsePrice(originalPrice) <= (isReadyDelivery ? parsePrice(price) : preorderPrice(type, version, premiumSpecial)) && (
                    <p className="mt-1 text-xs text-neutral-700">Para exibir o desconto, informe um preço original maior que o preço de venda.</p>
                  )}
                </div>
                {!isReadyDelivery && (
                  <p className="sm:col-span-full text-xs text-neutral-700" role="status">
                    Camisas Retrô e todas as versões Jogador custam R$ {formatPrice(preorderPrice('retro', version))}.
                    As demais camisas Torcedor custam R$ {formatPrice(preorderPrice('special', 'torcedor'))}, salvo edições especiais marcadas abaixo.
                  </p>
                )}
                {!isReadyDelivery && type === 'special' && version === 'torcedor' && (
                  <label className="sm:col-span-full flex items-center gap-2 text-sm text-neutral-800">
                    <input type="checkbox" checked={premiumSpecial} onChange={event => setPremiumSpecial(event.target.checked)} />
                    Usar R$ 189,90 nesta edição especial
                  </label>
                )}
              </div>

              {/* Sizes */}
              <div>
                <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1.5">
                  {isReadyDelivery ? 'Tamanhos disponíveis' : 'Todos os tamanhos disponíveis sob encomenda'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {displaySizes(sizes).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      disabled={!isReadyDelivery}
                      onClick={() => handleToggleSize(sz)}
                      className={`px-3 py-1 rounded-lg text-xs font-black border transition ${
                        availableSizes.includes(sz)
                          ? 'bg-black text-[#FFD900] border-black'
                          : 'bg-white text-neutral-700 border-neutral-300'
                      }`}
                    >
                      {sz} {availableSizes.includes(sz) ? '✓' : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Images */}
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                <CatalogPhotoPicker key={`${photoFormKey}:${editingProductId ?? 'new'}`} onSelect={handleSetPresetImage} setUploading={setUploadingPhoto} />
                <label htmlFor="product-photo-url" className="text-[11px] font-black uppercase text-neutral-700 block">
                  Link externo da foto
                </label>
                <div className="flex gap-2">
                  <input
                    id="product-photo-url"
                    type="url"
                    placeholder="Cole o link da foto (ex: https://...)"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="px-4 py-2 bg-black text-[#FFD900] text-xs font-black uppercase rounded-lg hover:bg-neutral-800 transition"
                  >
                    Adicionar Imagem
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="text-[10px] text-neutral-500 font-bold block w-full mb-0.5">
                    Fotos de exemplo prontas:
                  </span>
                  {PRESET_SAMPLE_IMAGES.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSetPresetImage(preset.url)}
                      className="text-[10px] bg-neutral-100 hover:bg-neutral-200 text-black px-2 py-0.5 rounded border border-neutral-200 font-bold"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>

                {imageList.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
                    {imageList.map((url, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden border border-neutral-300 group">
                        <CatalogPhoto src={url} alt={`Foto ${i + 1} da camisa`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveImageUrl(i)}
                          className="absolute top-1 right-1 bg-black text-[#FFD900] w-5 h-5 rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-neutral-100">
                <label className="flex items-center gap-2 p-2.5 bg-[#F8F9FA] rounded-lg border border-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="rounded text-black"
                  />
                  <span className="text-xs font-bold text-black">Venda habilitada</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 bg-[#F8F9FA] rounded-lg border border-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="rounded text-black"
                  />
                  <span className="text-xs font-bold text-black">Destaque na Home</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 bg-[#F8F9FA] rounded-lg border border-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNew}
                    onChange={(e) => setIsNew(e.target.checked)}
                    className="rounded text-black"
                  />
                  <span className="text-xs font-bold text-black">Exibir em Lançamentos</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 bg-[#F8F9FA] rounded-lg border border-neutral-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasCustomizationOption}
                    onChange={(e) => setHasCustomizationOption(e.target.checked)}
                    className="rounded text-black"
                  />
                  <span className="text-xs font-bold text-black">Personalizar Nome/Nº</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => {
                    resetProductForm();
                    setActiveTab('products');
                  }}
                  className="px-5 py-2.5 rounded-lg border border-neutral-300 text-neutral-700 text-xs font-bold hover:bg-neutral-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className="px-6 py-2.5 rounded-lg bg-[#FFD900] hover:bg-[#E6C300] text-black text-xs font-black uppercase shadow"
                >
                  {editingDraft ? 'Salvar e publicar camisa' : editingProductId ? 'Salvar Alterações' : 'Cadastrar Camisa'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 3: CATEGORIES & LOGOS/FLAGS MANAGEMENT */}
        {activeTab === 'categories' && (
          <div className="mt-6 space-y-6">
            
            {/* Category Form */}
            <form onSubmit={e => handleSaveCategory(e).catch(reportFailure)} className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <h2 className="text-base font-black uppercase text-black">
                  {editingCategoryId ? 'Editar Categoria / Campeonato' : 'Cadastrar Nova Categoria / Campeonato'}
                </h2>
                {editingCategoryId && (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    className="text-xs font-bold text-neutral-500 hover:text-black flex items-center gap-1"
                  >
                    <X size={13} /> Cancelar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Nome da Categoria:*
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Premier League ou Brasil"
                    value={catName}
                    onChange={(e) => {
                      setCatName(e.target.value);
                      if (!editingCategoryId) {
                        setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
                      }
                    }}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3 py-2 text-xs font-bold text-black focus:outline-none focus:border-black"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Slug (Identificador na URL):*
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: premier-league"
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'))}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3 py-2 text-xs font-bold text-black focus:outline-none focus:border-black"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Tipo:*
                  </label>
                  <select
                    value={catType}
                    onChange={(e) => setCatType(e.target.value as any)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3 py-2 text-xs font-bold text-black focus:outline-none focus:border-black"
                  >
                    <option value="championship">Campeonato / Liga de Clubes</option>
                    <option value="national">Seleção Mundial</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    País (opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Inglaterra, Brasil, Espanha..."
                    value={catCountry}
                    onChange={(e) => setCatCountry(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Continente:
                  </label>
                  <select
                    value={catContinent}
                    onChange={(e) => setCatContinent(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3 py-2 text-xs text-black focus:outline-none focus:border-black font-bold"
                  >
                    <option value="América do Sul">América do Sul</option>
                    <option value="Europa">Europa</option>
                    <option value="Ásia">Ásia</option>
                    <option value="África">África</option>
                    <option value="América do Norte">América do Norte</option>
                  </select>
                </div>

                <div>
                  <CatalogPhotoPicker key={categoryFormKey} category onSelect={setCatImageUrl} setUploading={setUploadingCategory} />
                </div>
              </div>

              {/* Image Preview */}
              {catImageUrl && (
                <div className="flex items-center gap-3 p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-surface-container flex items-center justify-center p-1">
                    <CatalogPhoto src={catImageUrl} alt="Prévia" className="w-full h-full object-contain rounded" />
                  </div>
                  <span className="text-xs text-neutral-600 font-medium">Prévia do logo ou da bandeira</span>
                  <button type="button" disabled={uploadingCategory} className="ml-auto text-xs font-bold text-red-700"
                    onClick={() => { setCatImageUrl(''); setCategoryFormKey(key => key + 1); }}>Remover imagem</button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={uploadingCategory}
                  className="px-6 py-2.5 rounded-lg bg-[#FFD900] hover:bg-[#E6C300] text-black text-xs font-black uppercase shadow disabled:opacity-50"
                >
                  {editingCategoryId ? 'Salvar Categoria' : 'Cadastrar Categoria'}
                </button>
              </div>
            </form>

            {/* Categories List Table */}
            <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
              <div className="p-4 bg-neutral-100 border-b border-neutral-200 flex items-center justify-between">
                <h3 className="text-xs font-black uppercase text-black">
                  Todas as Categorias Cadastradas ({categories.length})
                </h3>
                <button
                  onClick={async () => {
                    if (confirm('Restaurar as categorias originais?')) {
                      await resetToDefaultCategories().then(() => showNotification('Categorias restauradas!')).catch(reportFailure);
                    }
                  }}
                  className="text-[11px] text-neutral-600 hover:text-black font-bold uppercase underline"
                >
                  Restaurar Padrão
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 uppercase font-bold text-[10px]">
                      <th className="p-3">Logo / Bandeira</th>
                      <th className="p-3">Nome</th>
                      <th className="p-3">Slug (URL)</th>
                      <th className="p-3">Tipo</th>
                      <th className="p-3">País / Continente</th>
                      <th className="p-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {categories.map((c) => (
                      <tr key={c.id} className="hover:bg-neutral-50">
                        <td className="p-3">
                          <div className="w-10 h-10 rounded-lg overflow-hidden bg-surface-container flex items-center justify-center p-0.5">
                            {c.imageUrl ? (
                              <CatalogPhoto src={c.imageUrl} alt={c.name} loading="lazy" className="w-full h-full object-contain rounded" />
                            ) : (
                              <span className="text-[9px] font-bold text-neutral-500 uppercase">Sem foto</span>
                            )}
                          </div>
                        </td>

                        <td className="p-3 font-black text-black uppercase">{c.name}</td>
                        <td className="p-3 font-mono text-neutral-500 text-[11px]">{c.slug}</td>
                        <td className="p-3">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                            c.type === 'championship' ? 'bg-[#FFFBE6] text-black' : 'bg-neutral-200 text-neutral-800'
                          }`}>
                            {c.type === 'championship' ? 'Campeonato' : 'Seleção'}
                          </span>
                        </td>
                        <td className="p-3 text-neutral-600">{c.country || c.continent}</td>

                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => startEditCategory(c)}
                              className="p-1.5 rounded text-black hover:bg-neutral-100 transition"
                              title="Editar Categoria"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Deseja excluir a categoria "${c.name}"?`)) {
                                  await deleteCategory(c.id).then(() => showNotification('Categoria excluída!')).catch(reportFailure);
                                }
                              }}
                              className="p-1.5 rounded text-red-600 hover:bg-red-50 transition"
                              title="Excluir Categoria"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: STORE SETTINGS */}
        {activeTab === 'settings' && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <form onSubmit={e => handleSaveConfig(e).catch(reportFailure)} className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm space-y-4">
                <h2 className="text-base font-black uppercase text-black pb-3 border-b border-neutral-100">
                  Configurações Gerais &amp; WhatsApp
                </h2>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Nome da Loja:
                  </label>
                  <input
                    type="text"
                    value={configStoreName}
                    onChange={(e) => setConfigStoreName(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-bold text-black focus:outline-none focus:border-black"
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    WhatsApp de Encomendas (DDI + DDD + Número):*
                  </label>
                  <input
                    type="text"
                    value={configWhatsapp}
                    onChange={(e) => setConfigWhatsapp(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs font-black text-black focus:outline-none focus:border-black"
                    required
                  />
                  <p className="text-[10px] text-neutral-400 mt-1">
                    Exemplo: 5511999999999 (sem traços ou parênteses)
                  </p>
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Instagram:
                  </label>
                  <input
                    type="text"
                    value={configInstagram}
                    onChange={(e) => setConfigInstagram(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Frase da faixa superior
                  </label>
                  <input
                    type="text"
                    aria-label="Frase da faixa superior" value={configBanner}
                    onChange={(e) => setConfigBanner(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                </div>

                <label className="block text-xs font-bold text-neutral-700">Título do banner principal
                  <textarea required rows={2} value={heroTitle} onChange={e => setHeroTitle(e.target.value)} className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 text-black" />
                </label>
                <label className="block text-xs font-bold text-neutral-700">Descrição do banner principal
                  <textarea rows={3} value={heroDescription} onChange={e => setHeroDescription(e.target.value)} className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 text-black" />
                </label>
                <label className="block text-xs font-bold text-neutral-700">Descrição do rodapé
                  <textarea rows={3} value={footerDescription} onChange={e => setFooterDescription(e.target.value)} className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 text-black" />
                </label>

                <div>
                  <label className="text-[11px] font-black uppercase text-neutral-700 block mb-1">
                    Chave Pix para Recebimento:
                  </label>
                  <input
                    type="text"
                    value={configPixKey}
                    onChange={(e) => setConfigPixKey(e.target.value)}
                    className="w-full bg-[#F8F9FA] border border-neutral-300 rounded-lg px-3.5 py-2 text-xs text-black focus:outline-none focus:border-black"
                  />
                </div>

                <fieldset className="min-w-0 space-y-4 border-t border-neutral-200 pt-4 text-xs font-bold text-neutral-700">
                  <legend className="pr-3 font-black uppercase text-black">Perguntas frequentes</legend>
                  <p className="font-normal">Esta seção aparece antes do rodapé da página inicial. Remova todas as perguntas para ocultá-la.</p>
                  <label className="block">Título da seção
                    <input required={faqItems.length > 0} maxLength={120} value={faqTitle} onChange={e => setFaqTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 text-black" />
                  </label>
                  {faqItems.map((item, index) => (
                    <div key={index} className="space-y-3 rounded-lg border border-neutral-200 p-3">
                      <label className="block">Pergunta {index + 1}
                        <input required maxLength={240} value={item.question}
                          onChange={e => setFaqItems(faqItems.map((row, i) => i === index ? { ...row, question: e.target.value } : row))}
                          className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 text-black" />
                      </label>
                      <label className="block">Resposta {index + 1}
                        <textarea required rows={3} maxLength={2000} value={item.answer}
                          onChange={e => setFaqItems(faqItems.map((row, i) => i === index ? { ...row, answer: e.target.value } : row))}
                          className="mt-1 w-full rounded-lg border bg-neutral-50 p-3 font-normal text-black" />
                      </label>
                      <button type="button" className="cursor-pointer text-red-700 hover:underline"
                        onClick={() => setFaqItems(faqItems.filter((_, i) => i !== index))}>Remover pergunta {index + 1}</button>
                    </div>
                  ))}
                  <button type="button" className="cursor-pointer rounded-lg bg-black px-4 py-2.5 text-[#FFD900]"
                    onClick={() => setFaqItems([...faqItems, { question: '', answer: '' }])}>+ Adicionar pergunta</button>
                </fieldset>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-lg bg-[#FFD900] hover:bg-[#E6C300] text-black text-xs font-black uppercase shadow"
                  >
                    Salvar Configurações
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 shadow-sm space-y-3">
                <h3 className="text-xs font-black uppercase text-black pb-2 border-b border-neutral-100">
                  Backup &amp; Catálogo
                </h3>
                <button
                  type="button"
                  onClick={handleExportJSON}
                  className="w-full py-2 px-3 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-black text-xs font-bold uppercase transition"
                >
                  Exportar Catálogo (JSON)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (confirm('Restaurar o catálogo padrão de demonstração?')) {
                      await resetToDefaultProducts().then(() => showNotification('Catálogo restaurado com sucesso!')).catch(reportFailure);
                    }
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black text-xs font-bold uppercase transition"
                >
                  Restaurar Camisas Padrão
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
