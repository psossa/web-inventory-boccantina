import React, { useState } from 'react';
import { InventoryItem, CategoryType } from '../types';
import { FileDown, RefreshCw, Calculator, Edit, Save, Undo, Share2 } from 'lucide-react';

interface InventorySheetProps {
  items: InventoryItem[];
  onUpdateFullItem: (updatedItem: InventoryItem) => void;
  onResetSheet: () => void;
}

export default function InventorySheet({ items, onUpdateFullItem, onResetSheet }: InventorySheetProps) {
  const [activeTab, setActiveTab ] = useState<CategoryType>('DRY');
  const [isEditingCell, setIsEditingCell] = useState<string | null>(null);

  const tabs: CategoryType[] = [
    'DRY',
    'BREAD',
    'VERDURAS',
    'BEVERAGES',
    'BEER',
    'WINE',
    'PAPER',
    'JANITORIAL'
  ];

  // Filter items in the current active tab category
  const categoriedItems = items.filter(item => item.category === activeTab);

  // Recalculate helper for complete row logic
  const handleCellChange = (item: InventoryItem, field: keyof InventoryItem, value: number) => {
    let updated = { ...item, [field]: value };

    // Calculate sum of daily logs (or received additions)
    const dailySum = 
      (Number(updated.mon) || 0) + 
      (Number(updated.tue) || 0) + 
      (Number(updated.wed) || 0) + 
      (Number(updated.thu) || 0) + 
      (Number(updated.fri) || 0) + 
      (Number(updated.sat) || 0);

    // Standard formula: USED = BEGIN + DailyLogs - END
    const beginVal = Number(updated.begin) || 0;
    const endVal = Number(updated.end) || 0;
    
    // Calculate total units USED
    const usedUnits = Math.max(0, beginVal + dailySum - endVal);
    updated.used = usedUnits;

    // Recalculate TOTAL COST
    updated.totalCost = Number((usedUnits * (updated.costPerUnit || 0)).toFixed(2));
    
    // Also synch real-time count
    updated.currentStock = endVal;

    onUpdateFullItem(updated);
  };

  // Export CSV representation of the active tab sheet
  const exportToCSV = () => {
    const headers = ['Category', 'Product Name', 'Pack', 'Code', 'Begin', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'END', 'Used', 'Cost Per Unit', 'Total Cost'];
    const rows = items.map(item => [
      item.category,
      item.name,
      item.pack,
      item.code,
      item.begin,
      item.mon,
      item.tue,
      item.wed,
      item.thu,
      item.fri,
      item.sat,
      item.end,
      item.used,
      item.costPerUnit,
      item.totalCost
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `boccantina_inventory_week3_${activeTab}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamic values of the active category
  const categoryTotalUsed = categoriedItems.reduce((acc, current) => acc + current.used, 0);
  const categoryTotalCost = categoriedItems.reduce((acc, current) => acc + current.totalCost, 0);

  // Overall sums across everything
  const overallTotalCost = items.reduce((acc, current) => acc + current.totalCost, 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Category Selection Tabs Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-brand-sand">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider rounded-lg transition-all whitespace-nowrap cursor-pointer border ${
                activeTab === tab
                  ? 'bg-brand-wine text-white border-brand-wine shadow-sm'
                  : 'bg-white text-brand-espresso/70 border-brand-sand hover:bg-brand-linen hover:text-brand-espresso'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportToCSV}
            className="px-3 py-2 bg-brand-espresso hover:bg-brand-wine text-white rounded-lg text-xs font-mono flex items-center gap-1.5 border border-brand-sand active:scale-95 transition-all cursor-pointer shadow-xs"
          >
            <FileDown className="w-3.5 h-3.5" />
            EXPORT TAB CSV
          </button>
          <button
            onClick={onResetSheet}
            className="px-3 py-2 bg-white hover:bg-[#a63d40]/10 text-brand-espresso/60 hover:text-brand-wine rounded-lg text-xs font-mono flex items-center gap-1.5 border border-brand-sand active:scale-95 transition-all cursor-pointer"
            title="Reset Stock Sheets to Defaults"
          >
            <Undo className="w-3.5 h-3.5" />
            RESET
          </button>
        </div>
      </div>

      {/* Main Grid Card representation */}
      <div className="p-6 rounded-xl bg-white border border-brand-sand shadow-sm overflow-hidden space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h3 className="text-base font-serif font-bold text-brand-espresso flex items-center gap-2">
              <Calculator className="w-4.5 h-4.5 text-brand-wine" />
              Boccantina Stock-taking Grid: Week 3
            </h3>
            <p className="text-xs text-brand-espresso/60 mt-1">
              Select any numerical cell and enter updated values. Formulas calculate totals instantly.
            </p>
          </div>
          {/* Quick summary strip */}
          <div className="flex items-center gap-4 bg-brand-linen/80 px-4 py-2.5 rounded-xl border border-brand-sand">
            <div className="text-right">
              <span className="block text-[9px] text-brand-espresso/50 font-mono uppercase">Category Total Spending</span>
              <span className="font-mono text-xs font-bold text-brand-wine">
                ${categoryTotalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="h-6 w-[1px] bg-brand-sand"></div>
            <div className="text-right">
              <span className="block text-[9px] text-brand-espresso/50 font-mono uppercase">All categories combined</span>
              <span className="font-mono text-xs font-bold text-brand-espresso">
                ${overallTotalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Outer block scroll for spreadsheet columns */}
        <div className="overflow-x-auto rounded-xl border border-brand-sand scrollbar-thin scrollbar-thumb-brand-sand scrollbar-track-transparent">
          <table className="w-full text-left border-collapse font-sans">
            <thead>
              <tr className="bg-brand-cream border-b border-brand-sand text-[10px] text-brand-espresso/70 uppercase tracking-wider font-mono">
                <th className="p-3 pl-4 font-bold text-brand-espresso min-w-[200px]">Product Name</th>
                <th className="p-3 text-center font-semibold">Pack</th>
                <th className="p-3 text-center font-semibold">Code</th>
                <th className="p-3 text-right font-bold bg-brand-linen/40 text-brand-wine">Begin</th>
                <th className="p-2 text-center font-semibold border-l border-brand-sand/40">MON</th>
                <th className="p-2 text-center font-semibold">TUE</th>
                <th className="p-2 text-center font-semibold">WED</th>
                <th className="p-2 text-center font-semibold">THU</th>
                <th className="p-2 text-center font-semibold">FRI</th>
                <th className="p-2 text-center font-semibold border-r border-brand-sand/40">SAT</th>
                <th className="p-3 text-right font-semibold bg-brand-linen/40 text-brand-espresso">END</th>
                <th className="p-3 text-right font-bold text-brand-wine bg-brand-wine/5">Used</th>
                <th className="p-3 text-right font-semibold">Unit Cost</th>
                <th className="p-3 pr-4 text-right font-bold text-brand-wine bg-brand-wine/5">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-sand text-xs font-mono">
              {categoriedItems.map(item => (
                <tr 
                  key={item.id} 
                  className="hover:bg-brand-linen/40 transition-colors"
                >
                  {/* Name */}
                  <td className="p-3 pl-4 font-sans text-brand-espresso font-semibold">
                    {item.name}
                  </td>
                  {/* Pack */}
                  <td className="p-3 text-center text-brand-espresso/70">
                    <span className="px-1.5 py-0.5 rounded bg-brand-linen text-[10px] border border-brand-sand/40">
                      {item.pack}
                    </span>
                  </td>
                  {/* Code */}
                  <td className="p-3 text-center text-brand-espresso/60 text-[10px]">
                    {item.code}
                  </td>
                  
                  {/* BEGIN editable count */}
                  <td className="p-1 bg-brand-cream text-right">
                    <input
                      type="number"
                      min="0"
                      value={item.begin}
                      onChange={(e) => handleCellChange(item, 'begin', Number(e.target.value))}
                      className="w-16 px-1.5 py-1 text-right bg-transparent text-brand-wine font-bold focus:bg-brand-linen focus:outline-none rounded transition-all focus:ring-1 focus:ring-brand-wine/50 border-none"
                    />
                  </td>

                  {/* Daily logs (additions/usages during the week) */}
                  <td className="p-1 border-l border-brand-sand align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.mon}
                      onChange={(e) => handleCellChange(item, 'mon', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>
                  <td className="p-1 align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.tue}
                      onChange={(e) => handleCellChange(item, 'tue', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>
                  <td className="p-1 align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.wed}
                      onChange={(e) => handleCellChange(item, 'wed', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>
                  <td className="p-1 align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.thu}
                      onChange={(e) => handleCellChange(item, 'thu', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>
                  <td className="p-1 align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.fri}
                      onChange={(e) => handleCellChange(item, 'fri', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>
                  <td className="p-1 border-r border-brand-sand align-middle">
                    <input
                      type="number"
                      min="0"
                      value={item.sat}
                      onChange={(e) => handleCellChange(item, 'sat', Number(e.target.value))}
                      className="w-12 px-1 py-1 text-center bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>

                  {/* END editable count */}
                  <td className="p-1 bg-brand-cream text-right">
                    <input
                      type="number"
                      min="0"
                      value={item.end}
                      onChange={(e) => handleCellChange(item, 'end', Number(e.target.value))}
                      className="w-14 px-1.5 py-1 text-right bg-transparent text-brand-espresso font-semibold focus:bg-brand-linen focus:outline-none rounded border-none"
                    />
                  </td>

                  {/* USED (Formula computed: BEGIN + Days - END) */}
                  <td className="p-3 text-right bg-brand-wine/5 text-brand-espresso font-bold">
                    {item.used}
                  </td>

                  {/* Cost per unit */}
                  <td className="p-1 text-right font-sans">
                    <div className="flex items-center justify-end">
                      <span className="text-brand-espresso/50 mr-0.5">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.costPerUnit}
                        onChange={(e) => handleCellChange(item, 'costPerUnit', Number(e.target.value))}
                        className="w-16 px-1 py-1 text-right bg-transparent text-brand-espresso focus:bg-brand-linen focus:outline-none rounded border-none font-mono"
                      />
                    </div>
                  </td>

                  {/* Total Cost (Formula computed: USED * CostPerUnit) */}
                  <td className="p-3 pr-4 text-right bg-brand-wine/5 text-brand-wine font-bold text-xs">
                    ${item.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dynamic excel bottom category total strips */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-brand-sand">
          <div className="p-4 rounded-xl bg-brand-cream border border-brand-sand flex justify-between items-center">
            <span className="text-xs text-brand-espresso/60 font-mono">Category Volume Handled:</span>
            <span className="text-xs font-mono font-bold text-brand-espresso">{categoryTotalUsed} UNITS USED</span>
          </div>
          <div className="p-4 rounded-xl bg-brand-cream border border-brand-sand flex justify-between items-center">
            <span className="text-xs text-brand-espresso/60 font-mono uppercase">Category Net Cost:</span>
            <span className="text-sm font-sans font-bold text-brand-wine">
              ${categoryTotalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
