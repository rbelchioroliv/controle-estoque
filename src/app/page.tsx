// src/app/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, PackageSearch, MapPin, Trash2, Plus, Minus, Search, ListPlus, X, FileSpreadsheet, CheckSquare, Square, Edit2 } from 'lucide-react';
import * as XLSX from 'xlsx';

type Product = {
  id: number;
  name: string;
  location: string;
  sn: string | null;
  quantity: number;
  belongsTo: string;
  isBatch: boolean;
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
  const [isMultiple, setIsMultiple] = useState(false);
  const [snList, setSnList] = useState<string[]>(['']);
  const [modalGroupKey, setModalGroupKey] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // ESTADO DE EDIÇÃO
  const [editingId, setEditingId] = useState<number | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (Array.isArray(data)) setProducts(data);
    } catch (error) {
      setProducts([]);
    }
  };

  // Carregar dados no formulário para editar
  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setFormData({
      name: product.name,
      location: product.location,
      sn: product.sn || '',
      quantity: product.quantity,
      belongsTo: product.belongsTo
    });
    setIsMultiple(product.isBatch);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
    setIsMultiple(false);
  };

  const exportToExcel = () => {
    const dataToExport = products
      .filter(p => selectedIds.includes(p.id))
      .map(p => ({
        "Nome do Produto": p.name,
        "Localização": p.location,
        "Pertence a": p.belongsTo,
        "SN": p.sn || "N/A"
      }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Estoque V.I.S.A");
    XLSX.writeFile(workbook, `Relatorio_VISA_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  const toggleSelectGroup = (itemIds: number[]) => {
    const allInGroupSelected = itemIds.every(id => selectedIds.includes(id));
    if (allInGroupSelected) {
      setSelectedIds(selectedIds.filter(id => !itemIds.includes(id)));
    } else {
      setSelectedIds([...new Set([...selectedIds, ...itemIds])]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const url = editingId ? `/api/products/${editingId}` : '/api/products';
    const method = editingId ? 'PUT' : 'POST';

    await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, isMultiple, snList }),
    });

    setFormData({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
    setIsMultiple(false);
    setSnList(['']);
    setEditingId(null);
    fetchProducts();
  };

  const updateQuantity = async (id: number, currentQty: number, change: number) => {
    const newQty = currentQty + change;
    if (newQty < 0) return;
    setProducts(products.map(p => p.id === id ? { ...p, quantity: newQty } : p));
    await fetch(`/api/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: newQty }),
    });
  };

  const deleteProduct = async (id: number) => {
    if (!modalGroupKey && !confirm('Tem certeza?')) return;
    setProducts(products.filter(p => p.id !== id));
    setSelectedIds(selectedIds.filter(sid => sid !== id));
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
  };

  const addSnField = () => setSnList([...snList, '']);
  const updateSnField = (index: number, value: string) => {
    const newList = [...snList];
    newList[index] = value;
    setSnList(newList);
  };

  const getStatusBadge = (qty: number) => {
    if (qty === 0) return <span className="flex items-center gap-1 text-red-400 bg-red-950/50 border border-red-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><AlertTriangle size={12} /> Em falta</span>;
    if (qty <= 5) return <span className="flex items-center gap-1 text-amber-400 bg-amber-950/50 border border-amber-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><AlertTriangle size={12} /> Baixo Estoque</span>;
    return <span className="flex items-center gap-1 text-emerald-400 bg-emerald-950/50 border border-emerald-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><CheckCircle size={12} /> Ok</span>;
  };

  const filteredProducts = products.filter(p => {
    const term = searchTerm.toLowerCase();
    return p.name.toLowerCase().includes(term) || (p.sn && p.sn.toLowerCase().includes(term)) || p.location.toLowerCase().includes(term) || p.belongsTo.toLowerCase().includes(term);
  });

  const groupedMap = filteredProducts.reduce((acc, p) => {
    const key = `${p.name}___${p.location}___${p.belongsTo}___${p.isBatch}`;
    if (!acc[key]) acc[key] = { key, name: p.name, location: p.location, belongsTo: p.belongsTo, isBatch: p.isBatch, totalQuantity: 0, items: [] };
    acc[key].totalQuantity += p.quantity;
    acc[key].items.push(p);
    return acc;
  }, {} as Record<string, { key: string, name: string, location: string, belongsTo: string, isBatch: boolean, totalQuantity: number, items: Product[] }>);

  const groupedProducts = Object.values(groupedMap);
  const activeModalGroup = modalGroupKey ? groupedMap[modalGroupKey] : null;

  return (
    <main className="min-h-screen bg-neutral-950 p-4 sm:p-8 text-neutral-200 selection:bg-amber-500 selection:text-neutral-950 pb-20">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">

        {/* Cabeçalho */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-neutral-800 pb-4 sm:pb-6 pt-2 sm:pt-0 gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 sm:gap-3">
              <PackageSearch className="text-amber-500 w-8 h-8 sm:w-10 sm:h-10" />
              <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-500 tracking-wider">E.N.W.</h1>
            </div>
            <p className="text-neutral-400 text-xs sm:text-sm tracking-widest uppercase mt-1">
              Eyes NWhere
            </p>
          </div>

          {selectedIds.length > 0 && (
            <button onClick={exportToExcel} className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-4 rounded-lg transition-all shadow-lg active:scale-95">
              <FileSpreadsheet size={20} />
              <span>Exportar ({selectedIds.length}) para Excel</span>
            </button>
          )}
        </header>

        {/* Formulário de Cadastro / Edição */}
        <section className={`p-4 sm:p-6 rounded-xl shadow-lg border transition-all ${editingId ? 'bg-neutral-900 border-amber-500/50 ring-1 ring-amber-500/10' : 'bg-neutral-900 border-neutral-800'}`}>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-white">{editingId ? 'Editar Suprimento' : 'Novo Suprimento'}</h2>
            {!editingId && (
              <label className="flex items-center gap-2 text-sm text-amber-500 font-medium cursor-pointer bg-neutral-950 px-3 py-1.5 rounded-lg border border-amber-900/50 hover:bg-neutral-800 transition-colors">
                <input type="checkbox" checked={isMultiple} onChange={(e) => setIsMultiple(e.target.checked)} className="accent-amber-500 w-4 h-4 cursor-pointer" />
                Vários do mesmo
              </label>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row sm:flex-wrap gap-4 items-start">
            <div className="flex flex-col gap-1 w-full sm:flex-1 min-w-[200px]">
              <label className="text-xs sm:text-sm font-medium text-neutral-400">Nome do Produto *</label>
              <input required type="text" className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="flex flex-col gap-1 w-full sm:w-auto min-w-[140px]">
              <label className="text-xs sm:text-sm font-medium text-neutral-400">Localização *</label>
              <select className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}>
                <option value="Galpão">Galpão</option>
                <option value="Escritório">Escritório</option>
              </select>
            </div>
            <div className="flex flex-col gap-1 w-full sm:flex-1 min-w-[150px]">
              <label className="text-xs sm:text-sm font-medium text-neutral-400">Pertence a *</label>
              <input required type="text" placeholder="Ex: Matriz..." className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full" value={formData.belongsTo} onChange={(e) => setFormData({ ...formData, belongsTo: e.target.value })} />
            </div>
            {!isMultiple ? (
              <>
                <div className="flex flex-col gap-1 w-full sm:flex-1 min-w-[120px]">
                  <label className="text-xs sm:text-sm font-medium text-neutral-400">SN / ID</label>
                  <input type="text" placeholder="Opcional" className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full" value={formData.sn} onChange={(e) => setFormData({ ...formData, sn: e.target.value })} />
                </div>
                <div className="flex flex-col gap-1 w-full sm:w-20">
                  <label className="text-xs sm:text-sm font-medium text-neutral-400">Qtd</label>
                  <input type="number" min="0" className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })} />
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <label className="text-xs sm:text-sm font-medium text-neutral-400">Números de Série</label>
                {snList.map((sn, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <input type="text" required className="bg-neutral-950 border border-neutral-800 rounded-lg p-3 sm:p-2 outline-none focus:ring-1 focus:ring-amber-500 text-white w-full sm:w-48" value={sn} onChange={(e) => updateSnField(index, e.target.value)} />
                    {index === snList.length - 1 && (
                      <button type="button" onClick={addSnField} className="bg-neutral-800 hover:bg-amber-500 hover:text-neutral-950 text-neutral-400 p-2 rounded-lg transition-colors"><Plus size={18} /></button>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <div className="flex gap-2 w-full sm:w-auto mt-auto">
              {editingId && (
                <button type="button" onClick={cancelEditing} className="bg-neutral-800 text-neutral-400 font-bold p-3 rounded-lg hover:bg-neutral-700 h-[46px] px-4 transition-colors">Cancelar</button>
              )}
              <button type="submit" className="bg-amber-500 text-neutral-950 font-bold p-3 rounded-lg hover:bg-amber-400 w-full sm:w-auto h-[46px] transition-colors flex-1">
                {editingId ? 'Salvar Alterações' : 'Adicionar'}
              </button>
            </div>
          </form>
        </section>

        {/* Lista e Filtro */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 px-1">
            <h2 className="text-lg sm:text-xl font-semibold text-white">Itens no Estoque</h2>
            <div className="relative w-full sm:w-72">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-neutral-500" />
              </div>
              <input type="text" placeholder="Buscar..." className="bg-neutral-900 border border-neutral-800 rounded-lg py-2 pl-10 pr-3 w-full outline-none focus:ring-1 focus:ring-amber-500 text-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupedProducts.map((group) => {
              const groupIds = group.items.map(i => i.id);
              const isSelected = groupIds.every(id => selectedIds.includes(id));

              return (
                <div key={group.key} className={`bg-neutral-900 border transition-all p-4 sm:p-5 rounded-xl flex flex-col gap-3 shadow-lg relative ${isSelected ? 'border-amber-500 ring-1 ring-amber-500/50' : 'border-neutral-800'}`}>

                  <button onClick={() => toggleSelectGroup(groupIds)} className={`absolute top-4 right-4 p-1 rounded-md transition-colors ${isSelected ? 'text-amber-500' : 'text-neutral-600 hover:text-neutral-400'}`}>
                    {isSelected ? <CheckSquare size={24} /> : <Square size={24} />}
                  </button>

                  <div className="flex justify-between items-start gap-2 pr-10">
                    <h3 className="font-bold text-base sm:text-lg text-white leading-tight break-words flex-1">{group.name}</h3>
                    <div className="shrink-0 mt-1">{getStatusBadge(group.totalQuantity)}</div>
                  </div>

                  <div className="flex flex-col gap-1.5 bg-neutral-950 p-2.5 rounded-md border border-neutral-800/50">
                    <div className="flex items-center gap-1.5 text-xs text-amber-500 font-medium"><MapPin size={14} /> <span>{group.belongsTo}</span></div>
                    {!group.isBatch && group.items[0].sn && <div className="text-xs text-neutral-500 font-mono mt-1 pt-1 border-t border-neutral-800">SN: {group.items[0].sn}</div>}
                  </div>

                  <div className="flex justify-between items-end mt-1">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider border bg-neutral-950 border-neutral-700 text-neutral-400">{group.location}</span>
                    <div className="flex flex-col items-end leading-none"><span className="text-[10px] text-neutral-500 mb-1 font-bold">TOTAL</span><span className="text-2xl sm:text-3xl font-black text-amber-500">{group.totalQuantity}</span></div>
                  </div>

                  {group.isBatch ? (
                    <button onClick={() => setModalGroupKey(group.key)} className="mt-3 w-full py-2 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-lg text-sm font-medium text-amber-500 flex items-center justify-center gap-2 transition-colors"><ListPlus size={16} /> Ver itens e dar baixa</button>
                  ) : (
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-neutral-800/50">
                      <div className="flex gap-1">
                        <button onClick={() => deleteProduct(group.items[0].id)} className="text-neutral-500 hover:text-red-400 p-2 transition-colors"><Trash2 size={18} /></button>
                        {/* BOTÃO EDITAR */}
                        <button onClick={() => startEditing(group.items[0])} className="text-neutral-500 hover:text-amber-500 p-2 transition-colors"><Edit2 size={18} /></button>
                      </div>
                      <div className="flex items-center gap-2 bg-neutral-950 rounded-lg p-1 border border-neutral-800">
                        <button onClick={() => updateQuantity(group.items[0].id, group.items[0].quantity, -1)} disabled={group.items[0].quantity === 0} className="text-neutral-400 hover:text-amber-500 p-1.5 disabled:opacity-30"><Minus size={18} /></button>
                        <span className="text-base font-bold w-8 text-center text-amber-500">{group.items[0].quantity}</span>
                        <button onClick={() => updateQuantity(group.items[0].id, group.items[0].quantity, 1)} className="text-neutral-400 hover:text-amber-500 p-1.5"><Plus size={18} /></button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {activeModalGroup && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl">
            <div className="p-5 border-b border-neutral-800 flex justify-between">
              <h3 className="text-xl font-bold text-white">{activeModalGroup.name}</h3>
              <button onClick={() => setModalGroupKey(null)} className="p-2 text-neutral-400 hover:bg-neutral-800 rounded-lg transition-colors"><X size={24} /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3">
              {activeModalGroup.items.map(item => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-neutral-950 rounded-lg border border-neutral-800/50 hover:border-neutral-700 transition-colors">
                  <p className="text-sm font-bold text-amber-500 font-mono">SN: {item.sn || 'Sem SN'}</p>
                  <div className="flex gap-1">
                    {/* BOTÃO EDITAR NO MODAL */}
                    <button onClick={() => { setModalGroupKey(null); startEditing(item); }} className="p-2 text-neutral-500 hover:text-amber-500 transition-colors"><Edit2 size={18} /></button>
                    <button onClick={() => deleteProduct(item.id)} className="p-2 text-neutral-500 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}