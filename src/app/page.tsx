'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, PackageSearch, MapPin, Trash2, Plus, Minus, Search, ListPlus, X, FileSpreadsheet, CheckSquare, Square, Edit2, Camera as CameraIcon, Box } from 'lucide-react';
import * as XLSX from 'xlsx';

type Product = {
  id: number; name: string; location: string; sn: string | null; quantity: number; belongsTo: string; isBatch: boolean;
};

type Camera = {
  id: number; name: string; brand: string; location: string; type: string; sn: string | null;
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<'supplies' | 'cameras'>('supplies');
  const [products, setProducts] = useState<Product[]>([]);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados Suprimentos
  const [formData, setFormData] = useState({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
  const [isMultiple, setIsMultiple] = useState(false);
  const [snList, setSnList] = useState<string[]>(['']);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Estados Câmeras
  const [cameraForm, setCameraForm] = useState({ name: '', brand: '', location: '', type: 'PTZ', sn: '' });
  const [editingCameraId, setEditingCameraId] = useState<number | null>(null);

  const [modalGroupKey, setModalGroupKey] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [pRes, cRes] = await Promise.all([fetch('/api/products'), fetch('/api/cameras')]);
    const pData = await pRes.json();
    const cData = await cRes.json();
    if (Array.isArray(pData)) setProducts(pData);
    if (Array.isArray(cData)) setCameras(cData);
  };

  // --- Lógica Suprimentos ---
  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setFormData({ name: product.name, location: product.location, sn: product.sn || '', quantity: product.quantity, belongsTo: product.belongsTo });
    setIsMultiple(product.isBatch);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
    setIsMultiple(false);
  };

  const cancelCameraEditing = () => {
    setEditingCameraId(null);
    setCameraForm({ name: '', brand: '', location: '', type: 'PTZ', sn: '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingId ? `/api/products/${editingId}` : '/api/products';
    await fetch(url, {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...formData, isMultiple, snList }),
    });
    setFormData({ name: '', location: 'Galpão', sn: '', quantity: 0, belongsTo: '' });
    setIsMultiple(false); setSnList(['']); setEditingId(null);
    fetchData();
  };

  // --- Lógica Câmeras ---
  const startEditingCamera = (camera: Camera) => {
    setEditingCameraId(camera.id);
    setCameraForm({ name: camera.name, brand: camera.brand, location: camera.location, type: camera.type, sn: camera.sn || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCameraSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCameraId ? `/api/cameras/${editingCameraId}` : '/api/cameras';
    await fetch(url, {
      method: editingCameraId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cameraForm),
    });
    setCameraForm({ name: '', brand: '', location: '', type: 'PTZ', sn: '' });
    setEditingCameraId(null);
    fetchData();
  };

  const deleteCamera = async (id: number) => {
    if (!confirm('Deseja excluir esta câmera?')) return;
    await fetch(`/api/cameras/${id}`, { method: 'DELETE' });
    fetchData();
  };

  // --- Utilitários ---
  const exportToExcel = () => {
    const data = products.filter(p => selectedIds.includes(p.id)).map(p => ({
      "Nome do Produto": p.name, "Localização": p.location, "Pertence a": p.belongsTo, "SN": p.sn || "N/A"
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "VISA");
    XLSX.writeFile(wb, `Relatorio_VISA_${new Date().toLocaleDateString()}.xlsx`);
  };

  const toggleSelectGroup = (itemIds: number[]) => {
    const allSelected = itemIds.every(id => selectedIds.includes(id));
    setSelectedIds(allSelected ? selectedIds.filter(id => !itemIds.includes(id)) : [...new Set([...selectedIds, ...itemIds])]);
  };

  const updateQuantity = async (id: number, currentQty: number, change: number) => {
    const newQty = Math.max(0, currentQty + change);
    setProducts(products.map(p => p.id === id ? { ...p, quantity: newQty } : p));
    await fetch(`/api/products/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quantity: newQty }) });
  };

  const deleteProduct = async (id: number) => {
    if (!modalGroupKey && !confirm('Tem certeza?')) return;
    setProducts(products.filter(p => p.id !== id));
    setSelectedIds(selectedIds.filter(sid => sid !== id));
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
  };

  const updateSnField = (index: number, value: string) => {
    const newList = [...snList]; newList[index] = value; setSnList(newList);
  };

  const getStatusBadge = (qty: number) => {
    if (qty === 0) return <span className="flex items-center gap-1 text-red-400 bg-red-950/50 border border-red-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><AlertTriangle size={12} /> Em falta</span>;
    if (qty <= 5) return <span className="flex items-center gap-1 text-amber-400 bg-amber-950/50 border border-amber-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><AlertTriangle size={12} /> Baixo Estoque</span>;
    return <span className="flex items-center gap-1 text-emerald-400 bg-emerald-950/50 border border-emerald-900 px-2 py-1 rounded-md text-[10px] sm:text-xs font-bold w-max"><CheckCircle size={12} /> Ok</span>;
  };

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.belongsTo.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredCameras = cameras.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.location.toLowerCase().includes(searchTerm.toLowerCase()));

  const groupedProducts = Object.values(filteredProducts.reduce((acc, p) => {
    const key = `${p.name}___${p.location}___${p.belongsTo}___${p.isBatch}`;
    if (!acc[key]) acc[key] = { key, ...p, totalQuantity: 0, items: [] };
    acc[key].totalQuantity += p.quantity; acc[key].items.push(p);
    return acc;
  }, {} as any));

  const activeModalGroup = modalGroupKey ? (groupedProducts.find((g: any) => g.key === modalGroupKey) as any) : null;

  return (
    <main className="min-h-screen bg-neutral-950 p-4 sm:p-8 text-neutral-200 selection:bg-amber-500 pb-20">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Cabeçalho */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-neutral-800 pb-6 gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <PackageSearch className="text-amber-500 w-10 h-10" />
              <h1 className="text-4xl font-extrabold text-amber-500 tracking-wider">E.N.W.</h1>
            </div>
            <p className="text-neutral-400 text-sm tracking-widest uppercase">Eyes NWhere</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-neutral-900 p-1 rounded-xl border border-neutral-800">
              <button onClick={() => setActiveTab('supplies')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'supplies' ? 'bg-amber-500 text-black shadow-lg' : 'text-neutral-500 hover:text-neutral-300'}`}><Box size={18} /> Estoque</button>
              <button onClick={() => setActiveTab('cameras')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'cameras' ? 'bg-amber-500 text-black shadow-lg' : 'text-neutral-500 hover:text-neutral-300'}`}><CameraIcon size={18} /> Câmeras</button>
            </div>
            {selectedIds.length > 0 && activeTab === 'supplies' && (
              <button onClick={exportToExcel} className="animate-bounce-subtle flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-5 rounded-xl shadow-lg transition-all"><FileSpreadsheet size={20} /> Exportar ({selectedIds.length})</button>
            )}
          </div>
        </header>

        {/* Busca */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-neutral-500" size={20} />
          <input type="text" placeholder={`Buscar em ${activeTab === 'supplies' ? 'estoque' : 'câmeras'}...`} className="bg-neutral-900 border border-neutral-800 w-full pl-12 p-3.5 rounded-2xl outline-none focus:ring-1 focus:ring-amber-500 text-white transition-all shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>

        {/* CONTEÚDO ESTOQUE */}
        {activeTab === 'supplies' && (
          <div className="space-y-8">
            <section className={`p-6 rounded-2xl border transition-all duration-300 ${editingId ? 'bg-neutral-900 border-amber-500 ring-1 ring-amber-500/20 shadow-2xl' : 'bg-neutral-900 border-neutral-800 shadow-xl'}`}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white">{editingId ? 'Editar Suprimento' : 'Novo Suprimento'}</h2>
                {!editingId && (
                  <label className="flex items-center gap-2 text-sm text-amber-500 font-bold cursor-pointer bg-neutral-950 px-4 py-2 rounded-xl border border-amber-900/50 hover:bg-neutral-800 transition-colors"><input type="checkbox" checked={isMultiple} onChange={(e) => setIsMultiple(e.target.checked)} className="accent-amber-500 w-4 h-4" /> Vários do mesmo</label>
                )}
              </div>
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-6 items-end">
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Nome do Produto *</label>
                  <input required className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none focus:ring-1 focus:ring-amber-500" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Localização</label>
                  <select className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}>
                    <option value="Galpão">Galpão</option><option value="Escritório">Escritório</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Pertence a</label>
                  <input required placeholder="Ex: Matriz..." className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none focus:ring-1 focus:ring-amber-500" value={formData.belongsTo} onChange={(e) => setFormData({ ...formData, belongsTo: e.target.value })} />
                </div>
                {!isMultiple ? (
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-black uppercase text-neutral-500 ml-1">Quantidade</label>
                    <input type="number" className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none focus:ring-1 focus:ring-amber-500" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })} />
                  </div>
                ) : (
                  <div className="sm:col-span-4 flex flex-wrap gap-4">
                    {snList.map((sn, index) => (
                      <div key={index} className="flex gap-2">
                        <input required placeholder={`SN ${index + 1}`} className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none w-48" value={sn} onChange={(e) => updateSnField(index, e.target.value)} />
                        {index === snList.length - 1 && <button type="button" onClick={() => setSnList([...snList, ''])} className="bg-neutral-800 text-amber-500 p-3 rounded-xl"><Plus size={20} /></button>}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 sm:col-span-4">
                  {editingId && <button type="button" onClick={cancelEditing} className="flex-1 bg-neutral-800 text-white font-bold p-3.5 rounded-xl">Cancelar</button>}
                  <button type="submit" className="flex-[2] bg-amber-500 text-black font-black p-3.5 rounded-xl shadow-lg">{editingId ? 'Salvar Alterações' : 'Adicionar ao Sistema'}</button>
                </div>
              </form>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groupedProducts.map((group: any) => {
                const groupIds = group.items.map((i: any) => i.id);
                const isSelected = groupIds.every((id: number) => selectedIds.includes(id));
                return (
                  <div key={group.key} className={`bg-neutral-900 border transition-all duration-300 p-5 rounded-2xl flex flex-col gap-4 relative shadow-lg ${isSelected ? 'border-amber-500 scale-[1.02] shadow-[0_0_20px_rgba(245,158,11,0.15)]' : 'border-neutral-800 hover:border-neutral-700'}`}>
                    <button onClick={() => toggleSelectGroup(groupIds)} className={`absolute top-4 right-4 p-1 rounded-md transition-colors ${isSelected ? 'text-amber-500' : 'text-neutral-700 hover:text-neutral-500'}`}>{isSelected ? <CheckSquare size={26} /> : <Square size={26} />}</button>
                    <div className="flex justify-between items-start gap-2 pr-10"><h3 className="font-bold text-lg text-white leading-tight break-words flex-1">{group.name}</h3>{getStatusBadge(group.totalQuantity)}</div>
                    <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/50 text-xs flex items-center gap-2"><MapPin size={16} className="text-amber-500" /> <span className="font-bold text-neutral-300">{group.belongsTo}</span></div>
                    <div className="flex justify-between items-end mt-auto"><span className="bg-neutral-800 px-3 py-1 rounded-lg text-[10px] font-black uppercase text-neutral-400 border border-neutral-700">{group.location}</span><div className="text-right leading-none"><span className="text-[10px] text-neutral-600 font-bold mb-1 block">TOTAL</span><span className="text-3xl font-black text-amber-500">{group.totalQuantity}</span></div></div>
                    {group.isBatch ? (
                      <button onClick={() => setModalGroupKey(group.key)} className="mt-2 py-3 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 rounded-xl text-xs font-bold text-amber-500 flex items-center justify-center gap-2 transition-all"><ListPlus size={16} /> Detalhes do Lote</button>
                    ) : (
                      <div className="flex justify-between items-center mt-2 pt-4 border-t border-neutral-800/50">
                        <div className="flex gap-1"><button onClick={() => deleteProduct(group.items[0].id)} className="text-neutral-600 hover:text-red-500 p-2 transition-colors"><Trash2 size={20} /></button><button onClick={() => startEditing(group.items[0])} className="text-neutral-600 hover:text-amber-500 p-2 transition-colors"><Edit2 size={20} /></button></div>
                        <div className="flex items-center gap-3 bg-neutral-950 p-1 rounded-xl border border-neutral-800 shadow-inner">
                          <button onClick={() => updateQuantity(group.items[0].id, group.items[0].quantity, -1)} className="p-2 hover:text-amber-500 transition-colors"><Minus size={18} /></button>
                          <span className="text-lg font-black text-amber-500 w-6 text-center">{group.items[0].quantity}</span>
                          <button onClick={() => updateQuantity(group.items[0].id, group.items[0].quantity, 1)} className="p-2 hover:text-amber-500 transition-colors"><Plus size={18} /></button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- ABA CÂMERAS --- */}
        {activeTab === 'cameras' && (
          <div className="space-y-8">
            <section className={`p-6 rounded-2xl border transition-all duration-300 ${editingCameraId ? 'bg-neutral-900 border-amber-500' : 'bg-neutral-900 border-neutral-800 shadow-xl'}`}>
              <h2 className="text-xl font-bold text-white mb-6">{editingCameraId ? 'Editar Câmera' : 'Relacionar Nova Câmera'}</h2>
              <form onSubmit={handleCameraSubmit} className="grid grid-cols-1 sm:grid-cols-5 gap-6 items-end">
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Nome / Ponto *</label>
                  <input required placeholder="Ex: Câm 01" className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none focus:ring-1 focus:ring-amber-500" value={cameraForm.name} onChange={(e) => setCameraForm({ ...cameraForm, name: e.target.value })} />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Marca *</label>
                  <input required placeholder="Ex: Intelbras" className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none" value={cameraForm.brand} onChange={(e) => setCameraForm({ ...cameraForm, brand: e.target.value })} />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Tipo *</label>
                  <select className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none" value={cameraForm.type} onChange={(e) => setCameraForm({ ...cameraForm, type: e.target.value })}>
                    <option value="PTZ">PTZ (Móvel)</option><option value="PCL">PCL (Fixa)</option><option value="PP">PP (Panorâmica)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">SN</label>
                  <input placeholder="Serial" className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none" value={cameraForm.sn} onChange={(e) => setCameraForm({ ...cameraForm, sn: e.target.value })} />
                </div>
                <div className="flex flex-col gap-2 sm:col-span-4">
                  <label className="text-xs font-black uppercase text-neutral-500 ml-1">Localização *</label>
                  <input required placeholder="Endereço ou Ponto" className="bg-neutral-950 border border-neutral-800 rounded-xl p-3 text-white outline-none" value={cameraForm.location} onChange={(e) => setCameraForm({ ...cameraForm, location: e.target.value })} />
                </div>
                <div className="flex gap-2">
                  {editingCameraId && <button type="button" onClick={cancelCameraEditing} className="bg-neutral-800 p-3 rounded-xl font-bold">Cancelar</button>}
                  <button type="submit" className="bg-amber-500 text-black font-black p-3.5 rounded-xl flex-1">{editingCameraId ? 'Salvar' : 'Cadastrar'}</button>
                </div>
              </form>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCameras.map(camera => (
                <div key={camera.id} className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex flex-col gap-4 shadow-lg hover:border-amber-500/30 transition-all">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="bg-amber-500/10 text-amber-500 text-[10px] font-black px-2 py-0.5 rounded border border-amber-500/20 mb-2 inline-block uppercase">{camera.type}</span>
                      <h3 className="font-bold text-white text-lg leading-tight">{camera.name}</h3>
                      <p className="text-xs text-neutral-500 uppercase font-bold tracking-tighter mt-1">{camera.brand}</p>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => startEditingCamera(camera)} className="text-neutral-600 hover:text-amber-500 p-2"><Edit2 size={20} /></button>
                      <button onClick={() => deleteCamera(camera.id)} className="text-neutral-600 hover:text-red-500 p-2"><Trash2 size={20} /></button>
                    </div>
                  </div>
                  <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800/50 text-xs flex items-center gap-2"><MapPin size={16} className="text-amber-500" /> {camera.location}</div>
                  {camera.sn && <div className="text-[10px] font-mono text-neutral-600 uppercase pl-1 tracking-widest">SN: {camera.sn}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* MODAL DETALHES ESTOQUE */}
      {activeModalGroup && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-neutral-800 flex justify-between bg-neutral-900/50 backdrop-blur-md">
              <h3 className="text-xl font-bold text-white">{activeModalGroup.name}</h3>
              <button onClick={() => setModalGroupKey(null)} className="p-2 text-neutral-400 hover:bg-neutral-800 rounded-xl transition-colors"><X size={26} /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 bg-neutral-900">
              {activeModalGroup.items.map((item: any) => (
                <div key={item.id} className="flex justify-between items-center p-4 bg-neutral-950 rounded-xl border border-neutral-800/50 hover:border-amber-500/50 transition-all shadow-inner">
                  <p className="text-sm font-black text-amber-500 font-mono tracking-wider">SN: {item.sn || '---'}</p>
                  <div className="flex gap-1">
                    <button onClick={() => { setModalGroupKey(null); startEditing(item); }} className="p-2 text-neutral-500 hover:text-amber-500 transition-colors"><Edit2 size={20} /></button>
                    <button onClick={() => deleteProduct(item.id)} className="p-2 text-neutral-500 hover:text-red-500 transition-colors"><Trash2 size={20} /></button>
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