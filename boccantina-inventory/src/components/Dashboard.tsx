import React, { useState } from 'react';
import { InventoryItem, CategoryType } from '../types';
import { AlertTriangle, Plus, Minus, Search, RefreshCw, Layers, Sparkles, Filter, CheckCircle2, TrendingDown } from 'lucide-react';

interface DashboardProps {
  items: InventoryItem[];
  onUpdateStock: (itemId: string, newStock: number) => void;
  onAddOrderRequest: (item: Partial<InventoryItem>) => void;
}

export default function Dashboard({ items, onUpdateStock, onAddOrderRequest }: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'ALL'>('ALL');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncedTimer, setSyncedTimer] = useState<string | null>(new Date().toLocaleTimeString());

  // Trigger manual cloud sync feedback
  const triggerSync = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncedTimer(new Date().toLocaleTimeString());
    }, 900);
  };

  // Categories list
  const categories: (CategoryType | 'ALL')[] = [
    'ALL',
    'DRY',
    'BREAD',
    'VERDURAS',
    'BEVERAGES',
    'BEER',
    'WINE',
    'PAPER',
    'JANITORIAL'
  ];

  // Filtering items
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Items displaying alerts (currentStock < minThreshold)
  const alertItems = items.filter(item => item.currentStock < item.minThreshold);

  // Overall financial summary
  const totalExpenditure = items.reduce((sum, item) => sum + item.totalCost, 0);
  const totalItemsCount = items.length;
  // Low stock ratio
  const lowStockRatio = (alertItems.length / totalItemsCount * 100).toFixed(0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Real-time sync tracker header banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-white border border-brand-sand shadow-sm">
        <div>
          <h2 className="text-xl font-serif font-bold text-brand-espresso flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand-wine" />
            Boccantina Live System
          </h2>
          <p className="text-xs text-brand-espresso/60 mt-1">
            Real-time wireless stock count and supply alert logs.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end text-right">
            <span className="text-[10px] text-brand-espresso/45 font-mono">CLOUD SYNCHRONIZATION STATUS</span>
            <span className="text-xs text-brand-sage flex items-center gap-1 font-mono font-medium">
              <span className="w-2 h-2 rounded-full bg-brand-sage animate-pulse"></span>
              Synchronized ({syncedTimer})
            </span>
          </div>
          <button
            onClick={triggerSync}
            disabled={isSyncing}
            className="p-2.5 bg-brand-linen hover:bg-brand-wine/10 text-brand-espresso border border-brand-sand hover:text-brand-wine rounded-lg transition-all group active:scale-95 cursor-pointer"
            title="Force Cloud Sync"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-brand-wine' : ''}`} />
          </button>
        </div>
      </div>

      {/* Dashboard quick key KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total stock Items */}
        <div className="p-4 rounded-xl bg-white border border-brand-sand shadow-sm flex items-center gap-4">
          <div className="p-3 bg-brand-linen text-brand-espresso rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-brand-espresso/50 tracking-wider font-semibold uppercase">TOTAL SKU TRACKED</span>
            <span className="font-serif text-2xl font-bold text-brand-espresso">{totalItemsCount}</span>
          </div>
        </div>

        {/* Low Stock count alert */}
        <div className="p-4 rounded-xl bg-white border border-brand-sand shadow-sm flex items-center gap-4">
          <div className={`p-3 rounded-xl ${alertItems.length > 0 ? 'bg-brand-wine/10 text-brand-wine' : 'bg-brand-linen text-brand-espresso/60'}`}>
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="block text-[10px] text-brand-espresso/50 tracking-wider font-semibold uppercase">AUTOGEN ALERTS</span>
            <span className={`font-serif text-2xl font-bold ${alertItems.length > 0 ? 'text-brand-wine' : 'text-brand-espresso/70'}`}>
              {alertItems.length}
            </span>
          </div>
        </div>

        {/* Low stock percentage bar */}
        <div className="p-4 rounded-xl bg-white border border-brand-sand shadow-sm flex items-center gap-4">
          <div className={`p-3 rounded-xl ${alertItems.length > 5 ? 'bg-brand-wine/15 text-brand-wine' : 'bg-brand-linen text-brand-sage'}`}>
            <TrendingDown className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <span className="block text-[10px] text-brand-espresso/50 tracking-wider font-semibold uppercase">DEPLETION RATIO</span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-serif text-xl font-bold text-brand-espresso">{lowStockRatio}%</span>
              <div className="flex-1 h-1.5 bg-brand-linen rounded-full overflow-hidden">
                <div 
                  className={`h-full ${alertItems.length > 5 ? 'bg-brand-wine' : 'bg-brand-sage'}`} 
                  style={{ width: `${Math.min(100, alertItems.length * 4)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Overall Total Value */}
        <div className="p-4 rounded-xl bg-white border border-brand-sand shadow-sm flex items-center gap-4">
          <div className="p-3 bg-brand-wine/10 text-brand-wine rounded-xl border border-brand-wine/10">
            <span className="font-serif text-base font-bold">$</span>
          </div>
          <div>
            <span className="block text-[10px] text-brand-espresso/50 tracking-wider font-semibold uppercase">WEEKLY VALUE USED</span>
            <span className="font-serif text-xl font-bold text-brand-wine">
              ${totalExpenditure.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left side: real-time stock adjuster list */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 rounded-xl bg-white border border-brand-sand shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-base font-serif font-bold text-brand-espresso">
                Real-Time Stock Adjustments
              </h3>
              <p className="text-[11px] text-brand-espresso/60 font-sans italic">
                Tap + / - to record additions/withdrawals during active service.
              </p>
            </div>

            {/* Filters panel */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-espresso/40" />
                <input
                  type="text"
                  placeholder="Searching item name or code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-brand-linen/40 border border-brand-sand text-brand-espresso placeholder:text-brand-espresso/35 rounded-lg text-xs font-sans focus:outline-none focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20"
                />
              </div>
              <div className="flex items-center gap-1.5 bg-brand-linen/40 border border-brand-sand p-1 rounded-lg">
                <Filter className="w-3.5 h-3.5 text-brand-espresso/40 ml-2" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as CategoryType | 'ALL')}
                  className="bg-transparent text-brand-espresso text-xs py-1 pr-6 pl-1 focus:outline-none focus:ring-0 border-none rounded cursor-pointer font-medium uppercase"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat} className="bg-white text-brand-espresso">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Adjustments Inventory grid */}
            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {filteredItems.length === 0 ? (
                <div className="p-8 text-center text-brand-espresso/50 text-xs font-sans">
                  No stock items found matching filters.
                </div>
              ) : (
                filteredItems.map(item => {
                  const isLow = item.currentStock < item.minThreshold;
                  return (
                    <div 
                      key={item.id}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                        isLow 
                          ? 'bg-brand-wine/5 border-brand-wine/20 hover:bg-brand-wine/10' 
                          : 'bg-brand-cream border-brand-sand/55 hover:bg-white hover:shadow-xs'
                      }`}
                    >
                      <div className="min-w-0 pr-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-sans font-semibold text-xs text-brand-espresso truncate">
                            {item.name}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded font-mono bg-brand-linen/80 text-brand-espresso/70 border border-brand-sand/40">
                            {item.pack}
                          </span>
                          {isLow && (
                            <span className="text-[8px] font-mono font-bold tracking-wider px-1.5 py-0.5 bg-brand-wine text-white rounded flex items-center gap-0.5 uppercase">
                              <AlertTriangle className="w-2.5 h-2.5" /> Low
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-brand-espresso/50 font-mono">
                          <span>Code: {item.code}</span>
                          <span>•</span>
                          <span className="text-brand-wine uppercase font-medium">{item.category}</span>
                        </div>
                      </div>

                      {/* Stock Adjuster interaction widgets */}
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => onUpdateStock(item.id, Math.max(0, item.currentStock - 1))}
                          className="p-1 px-2.5 bg-brand-linen hover:bg-brand-sand border border-brand-sand text-brand-espresso rounded-lg active:scale-90 transition-all font-bold cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <div className="flex flex-col items-center justify-center min-w-[48px] text-center">
                          <span className={`text-sm font-bold font-mono ${isLow ? 'text-brand-wine' : 'text-brand-espresso'}`}>
                            {item.currentStock}
                          </span>
                          <span className="text-[8px] font-mono text-brand-espresso/40 uppercase">
                            Min: {item.minThreshold}
                          </span>
                        </div>
                        <button
                          onClick={() => onUpdateStock(item.id, item.currentStock + 1)}
                          className="p-1 px-2.5 bg-brand-linen hover:bg-brand-wine/10 border border-brand-sand text-brand-wine rounded-lg active:scale-90 transition-all font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right side: automated reorder alerts */}
        <div className="space-y-4">
          <div className="p-5 rounded-xl bg-white border border-brand-sand shadow-sm flex flex-col h-full min-h-[400px]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-brand-sand">
              <h3 className="text-base font-serif font-bold text-brand-espresso flex items-center gap-1.5">
                <AlertTriangle className="w-4.5 h-4.5 text-brand-wine" />
                Automated Alerts
              </h3>
              <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-brand-wine/10 text-brand-wine border border-brand-wine/20">
                STOCK CRITICAL
              </span>
            </div>

            <p className="text-[10px] text-brand-espresso/60 font-sans mb-4">
              Below critical threshold. Surcharges avoided with timely ordering.
            </p>

            <div className="flex-1 space-y-3 overflow-y-auto max-h-[480px] pr-1">
              {alertItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 rounded-xl border border-dashed border-brand-sand p-6 text-center text-brand-espresso/50">
                  <CheckCircle2 className="w-8 h-8 text-brand-sage mb-2" />
                  <p className="text-xs font-sans font-medium text-brand-espresso">All levels secure</p>
                  <p className="text-[10px] text-brand-espresso/40 mt-1">No automated supply orders triggered.</p>
                </div>
              ) : (
                alertItems.map(item => {
                  const neededAmount = Math.max(5, (item.minThreshold * 3) - item.currentStock);
                  return (
                    <div 
                      key={item.id}
                      className="p-3 bg-brand-cream border border-brand-sand rounded-lg space-y-3 transition-colors hover:border-brand-wine/40"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-sans font-bold text-brand-espresso uppercase">
                            {item.name}
                          </p>
                          <p className="text-[10px] font-mono text-brand-espresso/50 mt-0.5 uppercase">
                            Cat: {item.category} • Pack: {item.pack}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-brand-wine bg-brand-wine/10 px-2 py-0.5 rounded border border-brand-wine/10">
                          {item.currentStock} / {item.minThreshold} left
                        </span>
                      </div>

                      {/* Recommend and Quick Add Supply Form Trigger */}
                      <div className="flex items-center justify-between pt-1.5 border-t border-brand-sand">
                        <span className="text-[10px] font-sans text-brand-espresso/60">
                          Suggested order: <strong className="text-brand-espresso">{neededAmount} {item.pack}</strong>
                        </span>
                        <button
                          onClick={() => onAddOrderRequest({
                            id: item.id,
                            name: item.name,
                            category: item.category,
                            pack: item.pack,
                            costPerUnit: item.costPerUnit,
                            begin: neededAmount // pass suggested count to input form
                          })}
                          className="text-[10px] font-mono px-2.5 py-1.5 bg-brand-wine text-white hover:bg-brand-espresso font-semibold rounded-md transition-all flex items-center gap-1 active:scale-95 cursor-pointer"
                        >
                          Fill Supply Form
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
