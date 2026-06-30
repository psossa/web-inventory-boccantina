import React, { useState, useEffect } from 'react';
import { InventoryItem, CategoryType, OrderRequest } from '../types';
import { ShoppingCart, Package, DollarSign, Calendar, MessageSquare, AlertCircle, Sparkles, CheckCircle } from 'lucide-react';

interface OrderFormProps {
  inventoryItems: InventoryItem[];
  prefilledItem: Partial<InventoryItem> | null;
  onSubmitOrder: (order: Omit<OrderRequest, 'id' | 'createdAt'>) => void;
  onClearPrefill: () => void;
}

export default function OrderForm({ inventoryItems, prefilledItem, onSubmitOrder, onClearPrefill }: OrderFormProps) {
  const [category, setCategory] = useState<CategoryType>('DRY');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [customItemName, setCustomItemName] = useState('');
  const [quantity, setQuantity] = useState<number>(5);
  const [pack, setPack] = useState('CS');
  const [pricePerUnit, setPricePerUnit] = useState<number>(20);
  const [urgency, setUrgency] = useState<'low' | 'medium' | 'high'>('medium');
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Available categories list
  const categories: CategoryType[] = [
    'DRY',
    'BREAD',
    'VERDURAS',
    'BEVERAGES',
    'BEER',
    'WINE',
    'PAPER',
    'JANITORIAL'
  ];

  // Sync pre-filled items coming from automated alerts
  useEffect(() => {
    if (prefilledItem) {
      if (prefilledItem.category) {
        setCategory(prefilledItem.category);
      }
      
      const foundItem = inventoryItems.find(i => i.name === prefilledItem.name) || inventoryItems.find(i => i.id === prefilledItem.id);
      if (foundItem) {
        setSelectedProductId(foundItem.id);
        setCustomItemName(foundItem.name);
        setPack(foundItem.pack);
        setPricePerUnit(foundItem.costPerUnit);
      } else if (prefilledItem.name) {
        setCustomItemName(prefilledItem.name);
        setPack(prefilledItem.pack || 'CS');
        setPricePerUnit(prefilledItem.costPerUnit || 20);
      }
      
      if (prefilledItem.begin) {
        setQuantity(prefilledItem.begin); // uses "begin" as quantity value
      }
      
      setUrgency('high');
      setNotes(`Automated reorder triggered due to low warehouse level. Target critical alert replenishment.`);
    }
  }, [prefilledItem, inventoryItems]);

  // Filter products by category
  const productsInCategory = inventoryItems.filter(item => item.category === category);

  // Auto fill product stats when selected
  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    if (id === 'custom') {
      setCustomItemName('');
      setPack('EA');
      setPricePerUnit(15.00);
    } else {
      const match = inventoryItems.find(item => item.id === id);
      if (match) {
        setCustomItemName(match.name);
        setPack(match.pack);
        setPricePerUnit(match.costPerUnit);
      }
    }
  };

  // Switch category, reset selected product
  const handleCategoryChange = (cat: CategoryType) => {
    setCategory(cat);
    setSelectedProductId('');
    setCustomItemName('');
    setPack('CS');
    setPricePerUnit(20);
  };

  const currentTotal = quantity * pricePerUnit;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customItemName.trim()) {
      return;
    }

    onSubmitOrder({
      itemName: customItemName,
      category,
      quantity,
      pack,
      costPerUnit: pricePerUnit,
      totalCost: Number(currentTotal.toFixed(2)),
      urgency,
      status: 'pending', // place in pending column first
      notes
    });

    setIsSubmitted(true);
    
    // Clear state
    setCustomItemName('');
    setSelectedProductId('');
    setQuantity(5);
    setNotes('');
    onClearPrefill();

    setTimeout(() => {
      setIsSubmitted(false);
    }, 4000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
      {/* Left side: Form */}
      <div className="lg:col-span-2 p-6 rounded-xl bg-white border border-brand-sand shadow-sm space-y-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-base font-serif font-bold text-brand-espresso flex items-center gap-2">
              <ShoppingCart className="w-4.5 h-4.5 text-brand-wine" />
              Weekly Supply Request Form
            </h3>
            <p className="text-xs text-brand-espresso/60 mt-1">
              Select categorized inventory templates or define bespoke items needed for the cellar or kitchen.
            </p>
          </div>
          {prefilledItem && (
            <button
              onClick={onClearPrefill}
              className="px-2.5 py-1 text-[10px] font-mono text-brand-espresso/70 hover:text-brand-wine border border-brand-sand rounded bg-brand-linen active:scale-95 transition-all cursor-pointer"
            >
              Cancel Autofill
            </button>
          )}
        </div>

        {isSubmitted && (
          <div className="p-4 bg-brand-sage/15 border border-brand-sage/30 text-brand-espresso rounded-xl flex items-center gap-3 font-sans">
            <CheckCircle className="w-5 h-5 shrink-0 text-brand-sage" />
            <div>
              <p className="text-xs font-semibold text-brand-espresso">Supply Order Submitted Successfully!</p>
              <p className="text-[10px] text-brand-espresso/60 mt-1">
                Order logged into real-time database and added to manager oversight Kanban board.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category dropdown selector */}
            <div className="space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                1. Product Category
              </label>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as CategoryType)}
                className="w-full px-4 py-3 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20 text-brand-espresso rounded-lg focus:outline-none transition-all cursor-pointer font-sans"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat} className="bg-white text-brand-espresso uppercase">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Template selector */}
            <div className="space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                2. Sourced Template / Item Lookup
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full px-4 py-3 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20 text-brand-espresso rounded-lg focus:outline-none transition-all cursor-pointer font-sans"
              >
                <option value="" className="text-brand-espresso/40">-- Choose warehouse template --</option>
                {productsInCategory.map(product => (
                  <option key={product.id} value={product.id} className="bg-white text-brand-espresso">
                    {product.name} ({product.pack})
                  </option>
                ))}
                <option value="custom" className="text-brand-wine font-semibold">+ Custom Bespoke Item</option>
              </select>
            </div>
          </div>

          {/* Bespoke Input Name */}
          <div className="space-y-1.5">
            <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
              3. Item Name To Be Printed
            </label>
            <input
              type="text"
              required
              value={customItemName}
              onChange={(e) => setCustomItemName(e.target.value)}
              placeholder="e.g. Italian Premium Saffron Spices"
              className="w-full px-4 py-3 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20 text-brand-espresso rounded-lg focus:outline-none transition-all font-sans"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Quantity */}
            <div className="space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                4. Request Quantity
              </label>
              <div className="flex rounded-lg overflow-hidden border border-brand-sand bg-brand-linen/40">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 bg-brand-linen hover:bg-brand-sand text-brand-espresso hover:text-brand-wine font-bold active:scale-95 transition-all cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full text-center py-2 bg-transparent text-brand-espresso focus:outline-none font-bold font-mono"
                />
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 bg-brand-linen hover:bg-brand-sand text-brand-espresso hover:text-brand-wine font-bold active:scale-95 transition-all cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Packaging units */}
            <div className="space-y-1.5">
              <label className="block text-brand-wine font-mono text-[10px] tracking-wider uppercase flex items-center gap-1">
                <Package className="w-3 h-3" /> Pack Units
              </label>
              <input
                type="text"
                required
                value={pack}
                onChange={(e) => setPack(e.target.value)}
                placeholder="e.g. CS (24) or CS or GAL"
                className="w-full px-4 py-2.5 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20 text-brand-espresso rounded-lg focus:outline-none transition-all font-sans"
              />
            </div>

            {/* Unit Price */}
            <div className="space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                Price Per Pack Unit ($)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-brand-espresso/45" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={pricePerUnit}
                  onChange={(e) => setPricePerUnit(Number(e.target.value))}
                  placeholder="24.50"
                  className="w-full pl-8 pr-4 py-2.5 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-wine/20 text-brand-espresso rounded-lg focus:outline-none transition-all font-mono font-bold"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Urgency select buttons */}
            <div className="md:col-span-1 space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                Urgency Flag
              </label>
              <div className="flex gap-1.5 bg-brand-linen/40 p-1.5 rounded-lg border border-brand-sand">
                {(['low', 'medium', 'high'] as const).map(u => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUrgency(u)}
                    className={`flex-1 py-1 px-1 rounded text-[9px] font-mono font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                      urgency === u
                        ? u === 'high' 
                          ? 'bg-brand-wine text-white shadow-sm' 
                          : u === 'medium'
                            ? 'bg-brand-sand text-brand-espresso shadow-sm'
                            : 'bg-brand-espresso/20 text-brand-espresso'
                        : 'bg-transparent text-brand-espresso/40 hover:text-brand-wine'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom order notes */}
            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-brand-espresso/60 font-mono text-[10px] tracking-wider uppercase">
                Custom Instructions / Justification
              </label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-3.5 h-3.5 text-brand-espresso/40" />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Need it before Saturday wine tasting, thank you."
                  className="w-full pl-8 pr-4 py-2.5 bg-brand-linen/40 border border-brand-sand focus:border-brand-wine focus:ring-1 focus:ring-brand-[#a63d40]/25 text-brand-espresso rounded-lg focus:outline-none font-sans"
                />
              </div>
            </div>
          </div>

          {/* Form Submit button */}
          <button
            type="submit"
            className="w-full py-3 bg-brand-wine text-white hover:bg-brand-espresso font-serif font-bold rounded-xl shadow-md hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            <ShoppingCart className="w-4 h-4" />
            File Supply Order • Sub-Total: ${currentTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </button>
        </form>
      </div>

      {/* Right side: Summary invoice mockup */}
      <div className="p-6 rounded-xl bg-white border border-brand-sand shadow-sm space-y-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-brand-sand">
            <h4 className="text-xs font-serif font-bold text-brand-espresso uppercase tracking-widest">
              Live Order Projection
            </h4>
            <Sparkles className="w-3.5 h-3.5 text-brand-wine animate-pulse" />
          </div>

          <p className="text-[10px] text-brand-espresso/60 font-sans py-3">
            Real-time projection calculated strictly based on unit cost times bulk pack dimensions.
          </p>

          <div className="space-y-3 bg-brand-linen/80 p-4 rounded-xl border border-brand-sand">
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-brand-espresso/50 font-mono uppercase">ITEM TO ACQUIRE</span>
              <span className="text-brand-espresso font-bold truncate max-w-[130px]" title={customItemName || 'No Item Specifics'}>
                {customItemName || 'Not selected'}
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-brand-espresso/50 font-mono uppercase">CATEGORY PATH</span>
              <span className="text-white font-bold bg-brand-wine px-2 py-0.5 rounded text-[9px] uppercase tracking-wider">
                {category}
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-brand-espresso/50 font-mono uppercase">BULK DIMENSION</span>
              <span className="text-brand-espresso font-bold">
                {quantity} × [{pack}]
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-brand-espresso/50 font-mono uppercase">UNIT UNITARY COST</span>
              <span className="text-brand-espresso font-bold font-mono">
                ${pricePerUnit.toFixed(2)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-brand-sand flex justify-between items-end">
              <span className="text-brand-espresso/50 font-mono text-[10px] uppercase">NET PROJECTED EXPENSE</span>
              <span className="text-lg font-serif font-bold text-brand-wine">
                ${currentTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        <div className="p-3 bg-brand-wine/5 rounded-xl border border-brand-wine/10 mt-6 md:mt-0 flex gap-2.5">
          <AlertCircle className="w-4 h-4 text-brand-wine shrink-0 mt-0.5" />
          <p className="text-[9px] text-brand-wine/90 font-sans leading-relaxed">
            All submitted requests will instantly flash on the Manager dashboard list & progression boards for live status updates from suppliers.
          </p>
        </div>
      </div>
    </div>
  );
}
