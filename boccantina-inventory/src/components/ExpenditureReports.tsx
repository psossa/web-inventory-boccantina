import React, { useState, useMemo } from 'react';
import { MONTHLY_HISTORICAL_EXPENDITURES } from '../data/initialInventory';
import { CategoryType, InventoryItem, OrderRequest } from '../types';
import { 
  TrendingUp, 
  DollarSign, 
  ArrowUpRight, 
  BarChart3, 
  PieChart, 
  FileText, 
  Download, 
  ShieldAlert, 
  Sparkles, 
  Check, 
  Calendar, 
  Filter, 
  Search, 
  Printer, 
  TrendingDown, 
  Calculator, 
  X, 
  HelpCircle,
  FileSpreadsheet,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  TrendingUp as TrendUpIcon
} from 'lucide-react';

interface ExpenditureReportsProps {
  inventory: InventoryItem[];
  orders: OrderRequest[];
  currentWeekTotal: number;
  categoryTotals: { [key: string]: number };
}

interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  itemName: string;
  category: CategoryType;
  supplier: string;
  quantity: number;
  costPerUnit: number;
  totalCost: number;
  type: 'INVENTORY_CONSUMED' | 'RESTOCK_PURCHASE';
}

// Supplier database list mapped to item patterns
const ITEM_SUPPLIERS: Record<string, string> = {
  'TORK HAND CLEANER': 'Tork Professional',
  'BLEACH': 'Ecolab Inc.',
  'KEYSTONE CLEANER BOIL OUT': 'Ecolab Inc.',
  'KEYSTONE CLEANER FLOOR': 'Ecolab Inc.',
  'KEYSTONE CLEANER SURFACE': 'Ecolab Inc.',
  'RINSE AID': 'Ecolab Inc.',
  'KEYSTONE RINSE AID': 'Ecolab Inc.',
  'KEYSTONE PRESOAK': 'Ecolab Inc.',
  'KEYSTONE DETERG POT/PAN': 'Ecolab Inc.',
  'KEYSTONE SANITIZER': 'Ecolab Inc.',
  
  'Chianti Classico DOCG Riserva - Banfi': 'Banfi Cellars',
  'Pinot Grigio delle Venezie - Masi': 'Masi Agricola',
  'Valpolicella Ripasso Classico': 'Sartori Estates',
  'Brunello di Montalcino DOCG': 'Banfi Cellars',
  
  'Imperial Lager National Bottle': 'Cervecería Costa Rica',
  'Pilsen National Blonde Bottle': 'Cervecería Costa Rica',
  'Stella Artois Imported Lager': 'Stella Distributors',
  
  'San Pellegrino Carbonated Water': 'San Pellegrino S.p.A.',
  'Acqua Panna Still Water Premium': 'San Pellegrino S.p.A.',
  'Coca-Cola Zero Glass Bottles': 'Coca-Cola FEMSA',
  'Tonic Water Premium Fever-Tree': 'Fever-Tree Distributors',
  'Fresh Fruits Craft Puree Mix': 'Cartago Farms',
  
  'Boccantina Monogrammed Paper Napkins': 'EcoPack Solutions',
  'To-Go Eco Pizza Box Medium Craft': 'BioContainers Co',
  'Thermal Docket Receipt Rolls': 'EcoPack Solutions',
  'Premium Bio Takeaway Containers': 'BioContainers Co',
  
  'Extra Virgin Olive Oil Classico - Monini': 'Monini S.p.A.',
  'Caputo Semolina Pasta Flour Tipo 00': 'Caputo S.r.l.',
  'Mutti San Marzano Whole Peeled Tomato': 'Mutti S.r.l.',
  'Carnaroli Scotti Italian Risotto Rice': 'Riso Scotti',
  'Modena Gold Balsamic Vinegar Accordi': 'Modena Vinegar Co',
  'Gluten-Free Penne Rigate Rummo': 'Rummo S.p.A.',
  'Sicilian Whole Sea Salt Coarse': 'Sicilia Saline',
  'Urbani White Truffle Oil Drizzle': 'Urbani Truffles',
  'Pachino Dry Sun Tomatoes Vac-pack': 'Pachino Foods',
  'Black Truffle Paste Fine Sauce': 'Urbani Truffles',
  
  'Ciabatta Standard Dinner Loaves': 'Boccantina Bakery',
  'Focaccia Sheets Herb/Rosemary': 'Boccantina Bakery',
  
  'Fresh Roma Tomatoes Selection': 'Cartago Organic Farms',
  'Fresh Basil Genovese Premium Leaves': 'Cartago Organic Farms',
  'Arugula Pre-washed Crispy Green': 'Cartago Organic Farms',
  'Yellow Spanish Onion Clean Bulbs': 'Cartago Organic Farms'
};

const getSupplierOfItem = (itemName: string, category: string): string => {
  const normalized = itemName.trim();
  if (ITEM_SUPPLIERS[normalized]) {
    return ITEM_SUPPLIERS[normalized];
  }
  
  // Fuzzy match
  const match = Object.keys(ITEM_SUPPLIERS).find(key => normalized.toUpperCase().includes(key.toUpperCase()));
  if (match) return ITEM_SUPPLIERS[match];

  // Default by category
  switch (category) {
    case 'WINE': return 'Banfi Cellars';
    case 'BEER': return 'Cervecería Costa Rica';
    case 'JANITORIAL': return 'Ecolab Inc.';
    case 'PAPER': return 'EcoPack Solutions';
    case 'DRY': return 'Delitalia Costa Rica';
    case 'BREAD': return 'Boccantina Bakery';
    case 'VERDURAS': return 'Cartago Organic Farms';
    case 'BEVERAGES': return 'San Pellegrino S.p.A.';
    default: return 'General Supply Corp';
  }
};

export default function ExpenditureReports({ inventory, orders, currentWeekTotal, categoryTotals }: ExpenditureReportsProps) {
  // Date states default to June 2026 month-to-date range
  const [startDate, setStartDate] = useState<string>('2026-06-01');
  const [endDate, setEndDate] = useState<string>('2026-06-21');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  const [sortField, setSortField] = useState<keyof Transaction>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 8;

  const [hasExportedCsv, setHasExportedCsv] = useState<boolean>(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'projections' | 'history'>('dashboard');

  // --- Dynamic Transaction Builder ---
  const allTransactions = useMemo(() => {
    const list: Transaction[] = [];

    // 1) Seed historical transactions (Jan - May)
    const pastMonths = [
      { monthStr: '01', monthName: 'Jan 2026', totalDays: 31 },
      { monthStr: '02', monthName: 'Feb 2026', totalDays: 28 },
      { monthStr: '03', monthName: 'Mar 2026', totalDays: 31 },
      { monthStr: '04', monthName: 'Apr 2026', totalDays: 30 },
      { monthStr: '05', monthName: 'May 2026', totalDays: 31 },
    ];

    pastMonths.forEach((m, monthIdx) => {
      const parentTotals = MONTHLY_HISTORICAL_EXPENDITURES[monthIdx];
      if (!parentTotals) return;

      const catsConfig = [
        { key: 'food', mainCat: 'DRY' as CategoryType, items: ['Extra Virgin Olive Oil Classico - Monini', 'Caputo Semolina Pasta Flour Tipo 00', 'Mutti San Marzano Whole Peeled Tomato', 'Fresh Roma Tomatoes Selection'] },
        { key: 'beverages', mainCat: 'BEVERAGES' as CategoryType, items: ['San Pellegrino Carbonated Water', 'Acqua Panna Still Water Premium', 'Coca-Cola Zero Glass Bottles'] },
        { key: 'beer', mainCat: 'BEER' as CategoryType, items: ['Imperial Lager National Bottle', 'Pilsen National Blonde Bottle', 'Stella Artois Imported Lager'] },
        { key: 'wine', mainCat: 'WINE' as CategoryType, items: ['Chianti Classico DOCG Riserva - Banfi', 'Pinot Grigio delle Venezie - Masi', 'Valpolicella Ripasso Classico'] },
        { key: 'paper', mainCat: 'PAPER' as CategoryType, items: ['Boccantina Monogrammed Paper Napkins', 'To-Go Eco Pizza Box Medium Craft', 'Premium Bio Takeaway Containers'] },
        { key: 'janitorial', mainCat: 'JANITORIAL' as CategoryType, items: ['TORK HAND CLEANER', 'BLEACH', 'KEYSTONE CLEANER FLOOR'] }
      ];

      catsConfig.forEach(catMeta => {
        const value = parentTotals[catMeta.key as keyof typeof parentTotals] as number;
        if (!value) return;

        // Spread the historical sum into 3 realistic invoice vouchers
        const divisor = 3;
        const portion = Number((value / divisor).toFixed(2));

        for (let i = 0; i < divisor; i++) {
          const finalCost = i === divisor - 1 ? Number((value - (portion * (divisor - 1))).toFixed(2)) : portion;
          const dayNum = 4 + (i * 9);
          const dayString = dayNum < 10 ? `0${dayNum}` : `${dayNum}`;
          const finalDate = `2026-${m.monthStr}-${dayString}`;
          const designItemName = catMeta.items[i % catMeta.items.length];
          const supplier = getSupplierOfItem(designItemName, catMeta.mainCat);

          list.push({
            id: `TX-26${m.monthStr}${i}${monthIdx}${catMeta.mainCat.substring(0, 2)}`,
            date: finalDate,
            itemName: designItemName,
            category: catMeta.mainCat,
            supplier,
            quantity: Math.max(1, Math.round(finalCost / 20)),
            costPerUnit: Number((finalCost / Math.max(1, Math.round(finalCost / 20))).toFixed(2)),
            totalCost: finalCost,
            type: 'RESTOCK_PURCHASE'
          });
        }
      });
    });

    // 2) Generate live June 2026 transactions from structural inventory consumption (staggered June 5th, June 12th, and June 19th)
    inventory.forEach((item) => {
      if (item.used > 0) {
        const totalUsedCost = item.totalCost;
        const totalQty = item.used;

        // Split live usage into 3 days to simulate dynamic weekly burn lines
        const intervals = [
          { date: '2026-06-05', pct: 0.3 },
          { date: '2026-06-12', pct: 0.3 },
          { date: '2026-06-19', pct: 0.4 }
        ];

        intervals.forEach((interval, index) => {
          const qPart = Math.round(totalQty * interval.pct * 10) / 10;
          const cPart = Number((totalUsedCost * interval.pct).toFixed(2));

          if (cPart > 0) {
            list.push({
              id: `TX-2606-U${item.id}-${index}`,
              date: interval.date,
              itemName: item.name,
              category: item.category,
              supplier: getSupplierOfItem(item.name, item.category),
              quantity: qPart || 1,
              costPerUnit: item.costPerUnit,
              totalCost: cPart,
              type: 'INVENTORY_CONSUMED'
            });
          }
        });
      }
    });

    // 3) Generate items purchased via approved or received orders from the Operations Board
    orders.forEach((order) => {
      if (order.status === 'received' || order.status === 'approved') {
        const oDate = order.createdAt.substring(0, 10); // Extract YYYY-MM-DD
        list.push({
          id: `TX-LIVE-${order.id}`,
          date: oDate,
          itemName: order.itemName,
          category: order.category,
          supplier: getSupplierOfItem(order.itemName, order.category),
          quantity: order.quantity,
          costPerUnit: order.costPerUnit,
          totalCost: order.totalCost,
          type: 'RESTOCK_PURCHASE'
        });
      }
    });

    return list;
  }, [inventory, orders]);

  // Extract unique active suppliers for dropdown filter list
  const uniqueSuppliers = useMemo(() => {
    const set = new Set<string>();
    allTransactions.forEach(t => set.add(t.supplier));
    return Array.from(set).sort();
  }, [allTransactions]);

  // Handle Preset Ranges
  const handleRangePreset = (rangeType: 'week' | 'month' | 'quarter' | 'semester' | 'year' | 'may') => {
    setCurrentPage(1);
    switch (rangeType) {
      case 'week':
        setStartDate('2026-06-15');
        setEndDate('2026-06-21');
        break;
      case 'month':
        setStartDate('2026-06-01');
        setEndDate('2026-06-21');
        break;
      case 'may':
        setStartDate('2026-05-01');
        setEndDate('2026-05-31');
        break;
      case 'quarter':
        setStartDate('2026-04-01');
        setEndDate('2026-06-21');
        break;
      case 'semester':
        setStartDate('2026-01-01');
        setEndDate('2026-06-21');
        break;
      case 'year':
        setStartDate('2026-01-01');
        setEndDate('2026-12-31');
        break;
    }
  };

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return allTransactions.filter(item => {
      const matchDate = item.date >= startDate && item.date <= endDate;
      const matchCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchSup = selectedSupplier === 'ALL' || item.supplier === selectedSupplier;
      const matchSearch = searchQuery.trim() === '' || 
        item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.supplier.toLowerCase().includes(searchQuery.toLowerCase());
      
      return matchDate && matchCat && matchSup && matchSearch;
    });
  }, [allTransactions, startDate, endDate, selectedCategory, selectedSupplier, searchQuery]);

  // Re-sort data
  const sortedTransactions = useMemo(() => {
    const data = [...filteredTransactions];
    data.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (typeof valA === 'string') {
        const strA = (valA as string).toLowerCase();
        const strB = (valB as string).toLowerCase();
        return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
      } else {
        return sortDirection === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
      }
    });
    return data;
  }, [filteredTransactions, sortField, sortDirection]);

  // Paginated data representation
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedTransactions.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedTransactions, currentPage]);

  const totalPages = Math.max(1, Math.ceil(sortedTransactions.length / itemsPerPage));

  // --- Aggregate filtered statistics ---
  const summaryCost = useMemo(() => {
    return filteredTransactions.reduce((acc, t) => acc + t.totalCost, 0);
  }, [filteredTransactions]);

  const categoryAllocationsFiltered = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      map[t.category] = (map[t.category] || 0) + t.totalCost;
    });
    
    const colorsMap: Record<CategoryType, string> = {
      DRY: '#e5e0d8', // Sand
      BREAD: '#e5c158', // Wheat/Gold
      VERDURAS: '#5a5a40', // Sage
      BEVERAGES: '#f0d381', // Champagne gold
      BEER: '#886d1f', // Bronze/Amber
      WINE: '#a63d40', // Wine Red
      PAPER: '#b28e2b', // Kraft Paper
      JANITORIAL: '#2d2a26' // Charcoal Espresso
    };

    return Object.entries(map).map(([name, val]) => ({
      name,
      amount: val,
      color: colorsMap[name as CategoryType] || '#dfb445'
    })).sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  const supplierAllocationsFiltered = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      map[t.supplier] = (map[t.supplier] || 0) + t.totalCost;
    });
    return Object.entries(map).map(([name, val]) => ({
      name,
      amount: val
    })).sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  // Daily Trend calculation path
  const dailySpendPoints = useMemo(() => {
    const map: Record<string, number> = {};
    filteredTransactions.forEach(t => {
      map[t.date] = (map[t.date] || 0) + t.totalCost;
    });
    
    // Sort dates
    return Object.entries(map).map(([date, amount]) => ({
      date,
      amount
    })).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredTransactions]);

  // --- Cost Projections & ERP Forecasting calculations (CSV/Excel inspired) ---
  const forecastMetrics = useMemo(() => {
    // 1) Calculated historical elapsed days in range
    const startObj = new Date(startDate);
    const endObj = new Date(endDate);
    const msDiff = endObj.getTime() - startObj.getTime();
    const daysFiltered = Math.max(1, Math.round(msDiff / (1000 * 60 * 60 * 24)) + 1);

    // 2) Run Rate Run Velocity (Spent per operating day)
    const dailyVelocity = summaryCost / daysFiltered;
    const projected30Day = dailyVelocity * 30;

    // 3) Safety stock replenishment calculations (items below safety margins)
    const replenishmentList = inventory
      .filter(item => item.currentStock < item.minThreshold)
      .map(item => {
        const gap = item.minThreshold - item.currentStock;
        // Standard Excel stock restoration formulary: Target Stock = 2x min safety minus current
        const recommendQty = Math.max(item.minThreshold * 2 - item.currentStock, item.minThreshold);
        const refSupplier = getSupplierOfItem(item.name, item.category);
        const estReplenishmentCost = recommendQty * item.costPerUnit;

        return {
          item,
          gap,
          recommendQty,
          supplier: refSupplier,
          estReplenishmentCost
        };
      })
      .sort((a, b) => b.estReplenishmentCost - a.estReplenishmentCost);

    const safetyRestockBudgetRequired = replenishmentList.reduce((acc, r) => acc + r.estReplenishmentCost, 0);

    // 4) Seasonality Weighted Forecasting Multiplier
    // Historical Average growth shows standard +3.88% scaling
    const seasonalityGrowthFactor = 1.0388; 
    const forecastedSeasonalityTarget = projected30Day * seasonalityGrowthFactor;

    return {
      daysFiltered,
      dailyVelocity,
      projected30Day,
      replenishmentList,
      safetyRestockBudgetRequired,
      seasonalityMultiplier: 3.88,
      forecastedSeasonalityTarget
    };
  }, [inventory, startDate, endDate, summaryCost]);

  // Handle Sort
  const handleSort = (field: keyof Transaction) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
    setCurrentPage(1);
  };

  // Export Filtered Transactions to CSV
  const handleExportCsv = () => {
    const headers = ['Transaction ID', 'Date', 'Product Name', 'Category', 'Supplier', 'Quantity', 'Unit Cost', 'Total Cost', 'Transaction Type'];
    const rows = sortedTransactions.map(t => [
      t.id,
      t.date,
      `"${t.itemName.replace(/"/g, '""')}"`,
      t.category,
      `"${t.supplier.replace(/"/g, '""')}"`,
      t.quantity,
      t.costPerUnit.toFixed(2),
      t.totalCost.toFixed(2),
      t.type
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `boccantina_financial_ledger_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setHasExportedCsv(true);
    setTimeout(() => setHasExportedCsv(false), 3000);
  };

  // Toggle Printable Report Modal
  const handlePrintTrigger = () => {
    setIsPrintPreviewOpen(true);
  };

  return (
    <div className="space-y-6">
      
      {/* 1) Top Action Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-brand-sand shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-brand-wine/10 text-brand-wine rounded-lg shrink-0">
              <BarChart3 className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg font-serif font-bold text-brand-espresso">
                Wine Cantina Financial Ledger
              </h1>
              <p className="text-xs text-brand-espresso/60 font-sans mt-0.5">
                Audit historical cost points, review supplier expenditure ratios, and compute advanced inventory projections.
              </p>
            </div>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={handleExportCsv}
            className="flex-1 md:flex-none px-4 py-2 bg-brand-linen hover:bg-brand-sand text-brand-espresso text-xs font-mono font-bold rounded-lg border border-brand-sand flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {hasExportedCsv ? (
              <>
                <Check className="w-3.5 h-3.5 text-brand-sage animate-bounce" />
                <span>LEDGER DOWNLOADED</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>EXPORT CSV LEDGER</span>
              </>
            )}
          </button>
          
          <button
            onClick={handlePrintTrigger}
            className="flex-1 md:flex-none px-4 py-2 bg-brand-espresso hover:bg-brand-wine text-white text-xs font-mono font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transform active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#dfb445]" />
            <span>PRINT PDF STATEMENT</span>
          </button>
        </div>
      </div>

      {/* Nav Tabs */}
      <div className="border-b border-brand-sand flex overflow-x-auto whitespace-nowrap scrollbar-none gap-2">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`py-2 px-4 text-xs font-mono font-bold border-b-2 tracking-wider ${
            activeTab === 'dashboard'
              ? 'border-brand-wine text-brand-wine'
              : 'border-transparent text-brand-espresso/60 hover:text-brand-espresso'
          }`}
        >
          <PieChart className="w-3.5 h-3.5 inline-block mr-1.5 align-text-bottom" />
          Expenditure Controls & Auditing
        </button>
        <button
          onClick={() => setActiveTab('projections')}
          className={`py-2 px-4 text-xs font-mono font-bold border-b-2 tracking-wider ${
            activeTab === 'projections'
              ? 'border-brand-wine text-brand-wine'
              : 'border-transparent text-brand-espresso/60 hover:text-brand-espresso'
          }`}
        >
          <Calculator className="w-3.5 h-3.5 inline-block mr-1.5 align-text-bottom" />
          Cost Projection & ERP Forecasting
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`py-2 px-4 text-xs font-mono font-bold border-b-2 tracking-wider ${
            activeTab === 'history'
              ? 'border-brand-wine text-brand-wine'
              : 'border-transparent text-brand-espresso/60 hover:text-brand-espresso'
          }`}
        >
          <FileText className="w-3.5 h-3.5 inline-block mr-1.5 align-text-bottom" />
          Historical reference audits
        </button>
      </div>

      {activeTab === 'dashboard' && (
        <>
          {/* 2) Comprehensive Filtering Filters */}
          <div className="p-4 bg-white border border-brand-sand rounded-xl space-y-4">
            <div className="flex items-center justify-between border-b border-brand-sand/60 pb-2">
              <span className="text-xs font-mono tracking-wider font-bold text-brand-espresso flex items-center gap-1.5 uppercase">
                <Filter className="w-3.5 h-3.5 text-brand-wine" />
                Ledger Query Filters
              </span>
              <button
                onClick={() => {
                  setStartDate('2026-06-01');
                  setEndDate('2026-06-21');
                  setSelectedCategory('ALL');
                  setSelectedSupplier('ALL');
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="text-[10px] font-mono text-brand-wine hover:underline cursor-pointer"
              >
                RESET ALL FILTERS
              </button>
            </div>

            {/* Quick Presets row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono text-brand-espresso/50 font-bold uppercase mr-1">VOUCHER TEMPORAL PRESETS:</span>
              <button
                onClick={() => handleRangePreset('week')}
                className={`p-1.5 px-3 border border-brand-sand rounded-lg text-[10px] font-mono font-bold transition-all ${
                  startDate === '2026-06-15' && endDate === '2026-06-21'
                    ? 'bg-brand-wine text-white border-brand-wine'
                    : 'bg-brand-linen hover:bg-brand-sand text-brand-espresso/80'
                }`}
              >
                THIS W3 (JUN 15-21)
              </button>
              <button
                onClick={() => handleRangePreset('month')}
                className={`p-1.5 px-3 border border-brand-sand rounded-lg text-[10px] font-mono font-bold transition-all ${
                  startDate === '2026-06-01' && endDate === '2026-06-21'
                    ? 'bg-brand-wine text-white border-brand-wine'
                    : 'bg-brand-linen hover:bg-brand-sand text-brand-espresso/80'
                }`}
              >
                THIS MONTH (JUN 1-21)
              </button>
              <button
                onClick={() => handleRangePreset('may')}
                className={`p-1.5 px-3 border border-brand-sand rounded-lg text-[10px] font-mono font-bold transition-all ${
                  startDate === '2026-05-01' && endDate === '2026-05-31'
                    ? 'bg-brand-wine text-white border-brand-wine'
                    : 'bg-brand-linen hover:bg-brand-sand text-brand-espresso/80'
                }`}
              >
                MAY RECONCILED ARCHIVE
              </button>
              <button
                onClick={() => handleRangePreset('quarter')}
                className={`p-1.5 px-3 border border-brand-sand rounded-lg text-[10px] font-mono font-bold transition-all ${
                  startDate === '2026-04-01' && endDate === '2026-06-21'
                    ? 'bg-brand-wine text-white border-brand-wine'
                    : 'bg-brand-linen hover:bg-brand-sand text-brand-espresso/80'
                }`}
              >
                Q2 TO DATE
              </button>
              <button
                onClick={() => handleRangePreset('semester')}
                className={`p-1.5 px-3 border border-brand-sand rounded-lg text-[10px] font-mono font-bold transition-all ${
                  startDate === '2026-01-01' && endDate === '2026-06-21'
                    ? 'bg-brand-wine text-white border-brand-wine'
                    : 'bg-brand-linen hover:bg-brand-sand text-brand-espresso/80'
                }`}
              >
                H1 CUMULATIVE (6 MO)
              </button>
            </div>

            {/* Inputs grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* Start Date */}
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-brand-espresso/60 uppercase font-bold">START DATE:</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-brand-espresso/45" />
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-brand-linen border border-brand-sand rounded-lg pl-9 pr-3 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-brand-wine text-brand-espresso"
                  />
                </div>
              </div>

              {/* End Date */}
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-brand-espresso/60 uppercase font-bold">END DATE:</label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 absolute left-3 top-2.5 text-brand-espresso/45" />
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-brand-linen border border-brand-sand rounded-lg pl-9 pr-3 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-brand-wine text-brand-espresso"
                  />
                </div>
              </div>

              {/* Category selector */}
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-brand-espresso/60 uppercase font-bold">PRODUCT CATEGORY:</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-brand-linen border border-brand-sand rounded-lg px-3 py-1.5 text-xs font-mono font-medium focus:outline-none focus:ring-1 focus:ring-brand-wine text-brand-espresso"
                >
                  <option value="ALL">ALL CATEGORIES</option>
                  <option value="DRY">DRY STORAGE</option>
                  <option value="BREAD">BREAD STORAGE</option>
                  <option value="VERDURAS">VERDURAS (FRESCOS)</option>
                  <option value="BEVERAGES">BEVERAGES</option>
                  <option value="BEER">BEER CELLAR</option>
                  <option value="WINE">WINE CELLARS</option>
                  <option value="PAPER">PAPER & SUPPLY Wrap</option>
                  <option value="JANITORIAL">JANITORIAL CLEANSERS</option>
                </select>
              </div>

              {/* Supplier selector */}
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-brand-espresso/60 uppercase font-bold">SUPPLIER (VENDOR):</label>
                <select
                  value={selectedSupplier}
                  onChange={(e) => { setSelectedSupplier(e.target.value); setCurrentPage(1); }}
                  className="w-full bg-brand-linen border border-brand-sand rounded-lg px-3 py-1.5 text-xs font-mono font-medium focus:outline-none focus:ring-1 focus:ring-brand-wine text-brand-espresso"
                >
                  <option value="ALL">ALL SUPPLIERS ({uniqueSuppliers.length})</option>
                  {uniqueSuppliers.map(sup => (
                    <option key={sup} value={sup}>{sup.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              {/* Search keyword */}
              <div className="space-y-1">
                <label className="block text-[10px] font-mono text-brand-espresso/60 uppercase font-bold">SEARCH KEYWORD:</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-brand-espresso/45" />
                  <input
                    type="text"
                    placeholder="Search name, ID, or vendor..."
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                    className="w-full bg-brand-linen border border-brand-sand rounded-lg pl-9 pr-3 py-1.5 text-xs font-sans placeholder-brand-espresso/30 focus:outline-none focus:ring-1 focus:ring-brand-wine text-brand-espresso"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3) Cost Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Total Reconciled Cost */}
            <div className="p-5 bg-white border border-brand-sand rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono tracking-wider font-bold text-brand-espresso/55 uppercase">
                  SUM RECONCILED EXPENSE
                </span>
                <p className="text-2xl font-serif font-black text-brand-wine mt-1">
                  ${summaryCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-brand-espresso/60 mt-1">
                  Reconciliation of <strong className="font-bold text-brand-espresso">{filteredTransactions.length}</strong> ledger entries.
                </p>
              </div>
              <div className="p-3 bg-brand-wine/10 text-brand-wine rounded-xl">
                <DollarSign className="w-6 h-6" />
              </div>
            </div>

            {/* Daily Run Velocity */}
            <div className="p-5 bg-white border border-brand-sand rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono tracking-wider font-bold text-brand-espresso/55 uppercase">
                  OPERATIONAL RUN VELOCITY
                </span>
                <p className="text-2xl font-serif font-black text-brand-espresso mt-1">
                  ${forecastMetrics.dailyVelocity.toLocaleString('en-US', { maximumFractionDigits: 0 })}/day
                </p>
                <p className="text-[10px] text-brand-espresso/60 mt-1">
                  Based on <strong className="font-bold text-brand-espresso">{forecastMetrics.daysFiltered}</strong> operating days in range.
                </p>
              </div>
              <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
                <TrendingUp className="w-6 h-6" />
              </div>
            </div>

            {/* Supplier Coverage */}
            <div className="p-5 bg-white border border-brand-sand rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono tracking-wider font-bold text-brand-espresso/55 uppercase">
                  SUPPLIER NETWORK COUNT
                </span>
                <p className="text-2xl font-serif font-black text-brand-espresso mt-1">
                  {supplierAllocationsFiltered.length} Vendors
                </p>
                <p className="text-[10px] text-brand-espresso/60 mt-1">
                  Main supplier: <strong className="font-bold text-brand-wine">
                    {supplierAllocationsFiltered[0]?.name ? (supplierAllocationsFiltered[0].name.length > 20 ? supplierAllocationsFiltered[0].name.substring(0, 18) + '...' : supplierAllocationsFiltered[0].name) : 'N/A'}
                  </strong>
                </p>
              </div>
              <div className="p-3 bg-brand-sage/10 text-brand-sage rounded-xl">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
            </div>

            {/* Safety stock alerts projection replenishment forecast */}
            <div className="p-5 bg-white border border-brand-sand rounded-2xl shadow-xs flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono tracking-wider font-bold text-[#dfb445] bg-[#dfb445]/10 border border-[#dfb445]/20 px-2 py-0.5 rounded-full uppercase">
                  ★ ERP Safety replenishment
                </span>
                <p className="text-2xl font-serif font-black text-brand-espresso mt-1">
                  ${forecastMetrics.safetyRestockBudgetRequired.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
                <p className="text-[10px] text-brand-espresso/60 mt-1">
                  Cost to replenish <strong className="font-bold text-brand-wine">{forecastMetrics.replenishmentList.length}</strong> critical low stock items.
                </p>
              </div>
              <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
                <ShieldAlert className="w-5 h-5 animate-pulse" />
              </div>
            </div>

          </div>

          {/* 4) Dynamic Charts Division */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Donut Category Allocation */}
            <div className="p-6 bg-[#0d1017] border border-neutral-900 rounded-2xl shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-serif font-bold text-neutral-200 uppercase tracking-wide">
                      Category Cost Allocation
                    </h3>
                    <p className="text-[9px] text-neutral-400 font-mono mt-0.5">
                      RATIO RATINGS BY BUSINESS SEGMENTS
                    </p>
                  </div>
                  <PieChart className="w-4 h-4 text-[#dfb445]" />
                </div>

                {categoryAllocationsFiltered.length === 0 ? (
                  <div className="h-44 flex items-center justify-center text-xs font-mono text-neutral-500">
                    NO DATES RESOLVED IN THIS RANGE
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                    {/* SVG Donut */}
                    <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        {/* Compute dynamic SVG stroke percentages */}
                        {(() => {
                          let accumulated = 0;
                          return categoryAllocationsFiltered.map((cat, i) => {
                            const pct = cat.amount / summaryCost;
                            const strokeDash = pct * 251.2;
                            const offset = -accumulated;
                            accumulated += strokeDash;
                            return (
                              <circle 
                                key={cat.name}
                                cx="50" 
                                cy="50" 
                                r="40" 
                                fill="transparent" 
                                stroke={cat.color} 
                                strokeWidth="12" 
                                strokeDasharray={`${strokeDash} 251.2`} 
                                strokeDashoffset={offset} 
                              />
                            );
                          });
                        })()}
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center text-center">
                        <span className="text-[8px] text-neutral-500 font-mono">SUM COST</span>
                        <span className="text-xs font-serif font-bold text-neutral-200 leading-tight">
                          ${summaryCost.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                        </span>
                      </div>
                    </div>

                    {/* Compact Legend */}
                    <div className="flex-1 space-y-1.5 text-[9px] font-mono leading-none w-full max-h-48 overflow-y-auto pr-1">
                      {categoryAllocationsFiltered.map(cat => {
                        const pctStr = ((cat.amount / (summaryCost || 1)) * 100).toFixed(1);
                        return (
                          <div key={cat.name} className="flex items-center justify-between gap-2 p-1 rounded hover:bg-neutral-800/45 transition-colors">
                            <span className="flex items-center gap-1.5 truncate text-neutral-400">
                              <span className="w-2 h-2 rounded-full inline-block shrink-0" style={{ backgroundColor: cat.color }}></span>
                              <span className="truncate">{cat.name}</span>
                            </span>
                            <span className="text-neutral-200 font-bold ml-auto">
                              ${cat.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })} <strong className="text-neutral-500">({pctStr}%)</strong>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Proportional Supplier Expenditure Ranking */}
            <div className="p-6 bg-[#0d1017] border border-neutral-900 rounded-2xl shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-serif font-bold text-neutral-200 uppercase tracking-wide">
                    Top Supplier Expenditure
                  </h3>
                  <p className="text-[9px] text-neutral-400 font-mono mt-0.5">
                    ACQUISITIONS AND LOGS BY VENDOR INDEX
                  </p>
                </div>
                <BarChart3 className="w-4 h-4 text-[#dfb445]" />
              </div>

              {supplierAllocationsFiltered.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs font-mono text-neutral-500">
                  NO SUPPLIER TRANSACTIONS IN CURRENT FILTERS
                </div>
              ) : (
                <div className="space-y-3 py-1 text-[10px] font-mono">
                  {supplierAllocationsFiltered.slice(0, 5).map((sup, index) => {
                    const maxAmount = supplierAllocationsFiltered[0]?.amount || 1;
                    const percentOfMax = (sup.amount / maxAmount) * 100;
                    const pctOfTotal = ((sup.amount / summaryCost) * 100).toFixed(1);
                    return (
                      <div key={sup.name} className="space-y-1">
                        <div className="flex items-center justify-between text-neutral-300">
                          <span className="font-sans font-medium text-neutral-400 truncate max-w-[150px]">
                            {index + 1}. {sup.name}
                          </span>
                          <span className="font-bold">
                            ${sup.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })} 
                            <span className="text-neutral-500 text-[9px] ml-1">({pctOfTotal}%)</span>
                          </span>
                        </div>
                        {/* Standard responsive horizontal SVG bar */}
                        <div className="w-full bg-neutral-850 h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-[#dfb445] to-[#bfa136] h-full rounded-full transition-all duration-500"
                            style={{ width: `${percentOfMax}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {supplierAllocationsFiltered.length > 5 && (
                    <p className="text-[9px] text-neutral-500 text-right italic font-sans">
                      + {supplierAllocationsFiltered.length - 5} other suppliers in selection
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Daily Operational Burn Line Area Trend */}
            <div className="p-6 bg-[#0d1017] border border-neutral-900 rounded-2xl shadow-xl">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-sm font-serif font-bold text-neutral-200 uppercase tracking-wide">
                    Expenditure Burn Progression
                  </h3>
                  <p className="text-[9px] text-neutral-400 font-mono mt-0.5">
                    RECONCILED DAILY EXPENDITURES ($) IN TARGET RANGE
                  </p>
                </div>
                <TrendingUp className="w-4 h-4 text-[#dfb445]" />
              </div>

              {dailySpendPoints.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs font-mono text-neutral-500">
                  NO HISTORICAL PLOT POINTS IN FILTER
                </div>
              ) : (
                <div className="pt-2 relative">
                  {/* Dynamic SVG graph */}
                  <svg viewBox="0 0 500 200" className="w-full h-40 overflow-visible text-[#dfb445]">
                    {/* Grids */}
                    <line x1="40" y1="20" x2="480" y2="20" stroke="#1c1e28" strokeDasharray="3 3" />
                    <line x1="40" y1="70" x2="480" y2="70" stroke="#1c1e28" strokeDasharray="3 3" />
                    <line x1="40" y1="120" x2="480" y2="120" stroke="#1c1e28" strokeDasharray="3 3" />
                    <line x1="40" y1="170" x2="480" y2="170" stroke="#373d4e" strokeWidth="1" />

                    {/* Coordinates calculation */}
                    {(() => {
                      const maxDailyAmount = Math.max(...dailySpendPoints.map(p => p.amount)) || 1;
                      
                      const points = dailySpendPoints.map((pt, i) => {
                        const x = 40 + (i * (440 / Math.max(1, dailySpendPoints.length - 1)));
                        const y = 170 - (pt.amount / maxDailyAmount) * 130;
                        return { x, y, ...pt };
                      });

                      const pathStr = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
                      const areaStr = points.length > 0 
                        ? `${pathStr} L ${points[points.length - 1].x},170 L ${points[0].x},170 Z` 
                        : '';

                      return (
                        <>
                          {/* Gradient Fill */}
                          {areaStr && (
                            <path d={areaStr} fill="url(#lineGridDynamicGrad)" opacity="0.12" />
                          )}
                          
                          {/* Main stroke line */}
                          {pathStr && (
                            <path d={pathStr} fill="none" stroke="url(#goldGradientDynamic)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          )}

                          {/* Node markers (Render only up to 15 to prevent clutter) */}
                          {points.length <= 15 && points.map((p, i) => (
                            <g key={p.date} className="group">
                              <circle 
                                cx={p.x} 
                                cy={p.y} 
                                r="4" 
                                fill={i === points.length - 1 ? '#f0d381' : '#dfb445'} 
                                className="cursor-help hover:r-6 hover:fill-white font-mono" 
                              />
                              <text 
                                x={p.x} 
                                y={p.y - 10} 
                                fill="#8f9bb3" 
                                fontSize="7" 
                                textAnchor="middle" 
                                fontWeight="bold"
                                fontFamily="monospace"
                                className="opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900 pointer-events-none"
                              >
                                ${Math.round(p.amount)}
                              </text>
                            </g>
                          ))}

                          {/* Edge text bounds */}
                          {points.length > 0 && (
                            <>
                              <text x="40" y="185" fill="#58627a" fontSize="7" textAnchor="middle" fontFamily="monospace">
                                {new Date(points[0].date).toLocaleDateString(undefined, {month: 'numeric', day: 'numeric'})}
                              </text>
                              <text x="480" y="185" fill="#dfb445" fontSize="7" textAnchor="middle" fontWeight="bold" fontFamily="monospace">
                                {new Date(points[points.length - 1].date).toLocaleDateString(undefined, {month: 'numeric', day: 'numeric'})}
                              </text>
                              <text x="15" y="25" fill="#58627a" fontSize="7" textAnchor="middle" fontFamily="monospace">
                                ${Math.round(maxDailyAmount)}
                              </text>
                              <text x="15" y="170" fill="#58627a" fontSize="7" textAnchor="middle" fontFamily="monospace">
                                $0
                              </text>
                            </>
                          )}
                        </>
                      );
                    })()}

                    {/* Chart gradients */}
                    <defs>
                      <linearGradient id="lineGridDynamicGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#dfb445" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#dfb445" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="goldGradientDynamic" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#dfb445" />
                        <stop offset="100%" stopColor="#f0d381" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              )}
            </div>

          </div>

          {/* 5) Financial Ledger Spreadsheet (Sorted & Paginated) */}
          <div className="p-6 bg-white border border-brand-sand rounded-2xl shadow-sm overflow-hidden space-y-4">
            
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-serif font-bold text-brand-espresso">
                  Acquisitions Auditing Ledger
                </h3>
                <p className="text-xs text-brand-espresso/60 font-sans">
                  Double-click spreadsheet cell rows to view specific invoice vouchers. Tap columns to sort chronologically.
                </p>
              </div>
              <div className="text-xs font-mono font-bold text-brand-wine bg-brand-wine/10 border border-brand-wine/15 px-3 py-1.5 rounded-lg">
                FOUND: {sortedTransactions.length} VOUCHER LINES
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-brand-sand/60 scrollbar-thin">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-brand-linen border-b border-brand-sand text-[10px] text-brand-espresso/70 uppercase tracking-wider">
                    
                    <th 
                      onClick={() => handleSort('id')} 
                      className="p-3 pl-4 cursor-pointer hover:bg-brand-sand/40 transition-colors"
                    >
                      LEDGER ID {sortField === 'id' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>
                    
                    <th 
                      onClick={() => handleSort('date')} 
                      className="p-3 cursor-pointer hover:bg-brand-sand/40 transition-colors"
                    >
                      DATE {sortField === 'date' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>
                    
                    <th 
                      onClick={() => handleSort('itemName')} 
                      className="p-3 cursor-pointer hover:bg-brand-sand/40 transition-colors"
                    >
                      PRODUCT NAME {sortField === 'itemName' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>
                    
                    <th 
                      onClick={() => handleSort('category')} 
                      className="p-3 cursor-pointer hover:bg-brand-sand/40 transition-colors"
                    >
                      CATEGORY {sortField === 'category' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>
                    
                    <th 
                      onClick={() => handleSort('supplier')} 
                      className="p-3 cursor-pointer hover:bg-brand-sand/40 transition-colors"
                    >
                      SUPPLIER (VENDOR) {sortField === 'supplier' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>
                    
                    <th className="p-3 text-right">VOLUME</th>
                    <th className="p-3 text-right">UNIT COST</th>
                    
                    <th 
                      onClick={() => handleSort('totalCost')} 
                      className="p-3 pr-4 text-right cursor-pointer hover:bg-brand-sand/40 transition-colors text-brand-wine font-bold"
                    >
                      TOTAL EXPENSE {sortField === 'totalCost' && (sortDirection === 'asc' ? '▲' : '▼')}
                    </th>

                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-linen text-brand-espresso/80">
                  {paginatedTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-brand-espresso/50 font-sans">
                        No transactions found matching your filter parameters. Modify your date margins or keywords.
                      </td>
                    </tr>
                  ) : (
                    paginatedTransactions.map((tx) => (
                      <tr 
                        key={tx.id}
                        className="hover:bg-brand-cream/60 transition-colors"
                      >
                        <td className="p-3 pl-4 text-brand-espresso/50 font-mono text-[10px] uppercase">
                          {tx.id}
                        </td>
                        <td className="p-3 whitespace-nowrap text-[11px] font-sans text-brand-espresso/70">
                          {new Date(tx.date).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})}
                        </td>
                        <td className="p-3 font-sans font-bold text-brand-espresso text-xs max-w-[200px] truncate" title={tx.itemName}>
                          {tx.itemName}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded text-[8px] font-mono border uppercase bg-brand-cream text-brand-espresso/70 border-brand-sand">
                            {tx.category}
                          </span>
                        </td>
                        <td className="p-3 font-sans text-brand-espresso/70 text-xs">
                          {tx.supplier}
                        </td>
                        <td className="p-3 text-right text-[11px]">
                          {tx.quantity} <span className="text-[9px] text-brand-espresso/45 font-mono">UNTS</span>
                        </td>
                        <td className="p-3 text-right text-[11px] text-brand-espresso/60">
                          ${tx.costPerUnit.toFixed(2)}
                        </td>
                        <td className="p-3 pr-4 text-right font-bold text-brand-wine bg-brand-wine/[0.01]">
                          ${tx.totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination widgets */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-brand-sand/50 pt-4 text-xs font-mono font-medium">
                <span className="text-brand-espresso/50">
                  Showing page <strong className="text-brand-espresso">{currentPage}</strong> of <strong className="text-brand-espresso">{totalPages}</strong> ({sortedTransactions.length} items total)
                </span>
                
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="p-1 px-2.5 bg-brand-linen hover:bg-brand-sand text-brand-espresso disabled:opacity-40 rounded border border-brand-sand transition-all font-bold cursor-pointer flex items-center justify-center"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> PREV
                  </button>
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1 px-2.5 bg-brand-linen hover:bg-brand-sand text-brand-espresso disabled:opacity-40 rounded border border-brand-sand transition-all font-bold cursor-pointer flex items-center justify-center"
                  >
                    NEXT <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

          </div>
        </>
      )}

      {activeTab === 'projections' && (
        <div className="space-y-6">
          
          {/* Projections calculation details card */}
          <div className="p-6 bg-white border border-brand-sand rounded-xl shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-brand-sand pb-3">
              <span className="p-1.5 bg-yellow-50 text-amber-600 rounded-lg shrink-0">
                <Calculator className="w-5 h-5 text-amber-500" />
              </span>
              <div>
                <h3 className="text-sm font-serif font-bold text-brand-espresso">
                  ERP Financial Cost Projections & Predictive Burn
                </h3>
                <p className="text-xs text-brand-espresso/60 font-sans mt-0.5">
                  Extrapolates recent operational run rate and historical seasonality coefficients from excel spreadsheets.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Daily Velocity Formula */}
              <div className="p-4 bg-brand-linen/45 border border-brand-sand/70 rounded-xl space-y-2">
                <div className="text-[10px] font-mono text-brand-espresso/50 font-bold uppercase">1. Run Rate Velocity Formulation</div>
                <div className="text-xl font-serif font-bold text-brand-espresso">
                  ${forecastMetrics.dailyVelocity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  <span className="text-xs font-mono text-brand-espresso/50 ml-1">/day</span>
                </div>
                <p className="text-[10.5px] text-brand-espresso/70 leading-relaxed font-sans">
                  Calculated dynamically as the sum of filtered expenses (<strong className="font-bold text-brand-wine">${summaryCost.toLocaleString()}</strong>) over selected operating duration (<strong className="font-bold">{forecastMetrics.daysFiltered} days</strong>).
                </p>
                <div className="text-[9px] font-mono bg-white p-1 rounded border border-brand-sand/60">
                   Formula: Cost / (EndDate - StartDate + 1)
                </div>
              </div>

              {/* Baseline 30-Day Extrapolated Forecast */}
              <div className="p-4 bg-brand-linen/45 border border-brand-sand/70 rounded-xl space-y-2">
                <div className="text-[10px] font-mono text-brand-espresso/50 font-bold uppercase">2. Extrapolated 30-Day Projection</div>
                <div className="text-xl font-serif font-bold text-brand-wine">
                  ${forecastMetrics.projected30Day.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-[10.5px] text-brand-espresso/70 leading-relaxed font-sans">
                  Forecasts upcoming month-end commitments assuming current transaction velocity remains completely stable through the next 30 calendar days.
                </p>
                <div className="text-[9px] font-mono bg-white p-1 rounded border border-brand-sand/60">
                  Formula: RunRateVelo × 30 Days
                </div>
              </div>

              {/* Seasonality Adjusted July Predictive Targets */}
              <div className="p-4 bg-brand-linen/45 border border-brand-sand/70 rounded-xl space-y-2">
                <div className="text-[10px] font-mono text-brand-espresso/55 font-bold uppercase text-brand-wine flex items-center gap-1">
                  <Sparkles className="w-3 h-3 animate-pulse" />
                  3. Seasonality Adjusted Forecast
                </div>
                <div className="text-xl font-serif font-bold text-brand-espresso">
                  ${forecastMetrics.forecastedSeasonalityTarget.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <p className="text-[10.5px] text-brand-espresso/70 leading-relaxed font-sans">
                  Applies historical Month-over-Month spreadsheet escalation coefficient (<strong className="text-brand-wine font-mono font-bold">+{forecastMetrics.seasonalityMultiplier}%</strong> average seasonality multiplier) to forecast July 2026 cellar demand patterns.
                </p>
                <div className="text-[9px] font-mono bg-white p-1 rounded border border-brand-sand/60">
                  Formula: Baseline30 × 1.0388
                </div>
              </div>

            </div>
          </div>

          {/* safety stock warnings grid mapped to suppliers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Safety stock replenishment list */}
            <div className="lg:col-span-2 p-6 bg-white border border-brand-sand rounded-xl shadow-sm space-y-4">
              <div>
                <h4 className="text-sm font-serif font-bold text-brand-espresso">
                  Procurement Buffer Action Matrix
                </h4>
                <p className="text-xs text-brand-espresso/60 font-sans mt-0.5">
                  Below-margins stock identified in active cellars. Reorder targets are optimized to fully restore safety barriers.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-brand-sand scrollbar-thin max-h-96">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-brand-linen border-b border-brand-sand text-[10px] text-brand-espresso/60 uppercase">
                      <th className="p-3 pl-4">Product Name</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Current Stock</th>
                      <th className="p-3">Safety Min</th>
                      <th className="p-3">Supplier/Vendor</th>
                      <th className="p-3 text-right">Recommend Order</th>
                      <th className="p-3 pr-4 text-right text-brand-wine font-bold">Estimated Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-linen">
                    {forecastMetrics.replenishmentList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-brand-espresso/45 font-sans">
                          ✔ All inventory stocks are perfectly above safety margins. Cellular buffers are stable!
                        </td>
                      </tr>
                    ) : (
                      forecastMetrics.replenishmentList.map(({item, gap, recommendQty, supplier, estReplenishmentCost}) => (
                        <tr key={item.id} className="hover:bg-brand-cream/40">
                          <td className="p-3 pl-4 font-sans font-bold text-brand-espresso">{item.name}</td>
                          <td className="p-3">
                            <span className="px-1.5 py-0.5 rounded text-[8px] tracking-wide font-mono uppercase bg-brand-linen border border-brand-sand">
                              {item.category}
                            </span>
                          </td>
                          <td className="p-3 text-red-500 font-bold">{item.currentStock} {item.pack}</td>
                          <td className="p-3 text-brand-espresso/60">{item.minThreshold}</td>
                          <td className="p-3 font-sans text-brand-espresso/60">{supplier}</td>
                          <td className="p-3 text-right font-bold">{recommendQty} {item.pack}</td>
                          <td className="p-3 pr-4 text-right font-bold text-brand-wine">${estReplenishmentCost.toFixed(2)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Replenishment Summary grouped by Supplier */}
            <div className="p-6 bg-[#0d1017] border border-neutral-900 rounded-xl shadow-xl flex flex-col justify-between">
              <div>
                <h4 className="text-sm font-serif font-bold text-neutral-200 uppercase tracking-wide mb-1">
                  Cash Flow Reorder Forecast
                </h4>
                <p className="text-[9px] text-neutral-500 font-mono mb-4 uppercase">
                  Budget allocation required grouped by supplier vendor
                </p>

                {forecastMetrics.replenishmentList.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-xs font-mono text-neutral-500 text-center p-4">
                    BUDGET ALLOCATION ZERO: ALL CELLARS SAFE
                  </div>
                ) : (
                  <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
                    {(() => {
                      const supplierReplenishMap: Record<string, number> = {};
                      forecastMetrics.replenishmentList.forEach(r => {
                        supplierReplenishMap[r.supplier] = (supplierReplenishMap[r.supplier] || 0) + r.estReplenishmentCost;
                      });

                      return Object.entries(supplierReplenishMap)
                        .sort((a,b) => b[1] - a[1])
                        .map(([vendor, sumAmt]) => {
                          const pctOfTotal = ((sumAmt / forecastMetrics.safetyRestockBudgetRequired) * 100).toFixed(1);
                          return (
                            <div key={vendor} className="p-3 rounded-lg bg-neutral-900 border border-neutral-850 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-sans font-bold text-neutral-200">
                                <span className="truncate max-w-[170px]">{vendor}</span>
                                <span className="font-mono text-[#dfb445]">${sumAmt.toLocaleString('en-US', {maximumFractionDigits: 0})}</span>
                              </div>
                              <div className="flex items-center justify-between text-[9px] font-mono text-neutral-500">
                                <span>REPLENISH RATIO:</span>
                                <strong>{pctOfTotal}% of safe budget</strong>
                              </div>
                            </div>
                          );
                        });
                    })()}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-neutral-850 mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-neutral-400">
                  <span>TOTAL SAFE STOCKS BUDGET:</span>
                  <strong className="text-[#dfb445] text-sm">${forecastMetrics.safetyRestockBudgetRequired.toLocaleString('en-US', {minimumFractionDigits: 0})}</strong>
                </div>
                <p className="text-[10px] text-neutral-500 font-sans italic leading-relaxed">
                  These recommended order amounts represent the strategic cash flow needed to return the cellar to absolute safety thresholds immediately.
                </p>
              </div>

            </div>

          </div>

        </div>
      )}

      {activeTab === 'history' && (
        <div className="p-6 rounded-2xl bg-[#0d1017] border border-neutral-900 shadow-xl overflow-hidden space-y-4">
          <div>
            <h3 className="text-sm font-serif font-bold text-neutral-200 uppercase tracking-wide">
              Monthly historical expenditure spreadsheet archives
            </h3>
            <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
              Cumulative historical reconciled totals of dry storage, cellars, and paper wrap from prior H1 quarters.
            </p>
          </div>
          
          <div className="overflow-x-auto rounded-xl border border-neutral-800/60">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-850 text-[10px] text-neutral-400 uppercase tracking-wider">
                  <th className="p-3 pl-4">Audited Moon Period</th>
                  <th className="p-3 text-right">Combined Food</th>
                  <th className="p-3 text-right">Beverages</th>
                  <th className="p-3 text-right">Beer Cellar</th>
                  <th className="p-3 text-right">Wine Rack</th>
                  <th className="p-3 text-right">Paper Wrap</th>
                  <th className="p-3 text-right">Janitorial Supplies</th>
                  <th className="p-3 pr-4 text-right text-[#dfb445] bg-[#dfb445]/5 font-bold">Sum reconciled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900 text-neutral-300">
                {MONTHLY_HISTORICAL_EXPENDITURES.map((row, i) => (
                  <tr 
                    key={row.month}
                    className="hover:bg-neutral-900/45 transition-colors font-sans"
                  >
                    <td className="p-3 pl-4 text-neutral-200 font-mono">
                      {row.month}
                    </td>
                    <td className="p-3 text-right font-mono text-xs">${row.food.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-mono text-xs">${row.beverages.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-mono text-xs">${row.beer.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-mono text-xs">${row.wine.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-mono text-xs">${row.paper.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 text-right font-mono text-xs">${row.janitorial.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-3 pr-4 text-right font-bold text-[#dfb445] bg-[#dfb445]/5 font-mono text-xs">
                      ${row.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6) Printable Invoice statement Modal overlay (PDF Save) */}
      {isPrintPreviewOpen && (
        <div className="fixed inset-0 bg-brand-espresso/80 z-50 overflow-y-auto p-4 flex items-center justify-center backdrop-blur-xs">
          
          <div className="bg-white text-neutral-900 rounded-xl border border-neutral-300 shadow-2xl max-w-4xl w-full p-8 space-y-6 relative flex flex-col justify-between my-8">
            
            {/* Close trigger bar */}
            <div className="absolute right-4 top-4 print:hidden flex items-center gap-1.5">
              <button
                onClick={() => window.print()}
                className="p-1 px-3 bg-brand-espresso text-white hover:bg-brand-wine text-[10px] font-mono font-bold rounded cursor-pointer transition-all"
              >
                PROMPT PRINT DIALOG
              </button>
              <button
                onClick={() => setIsPrintPreviewOpen(false)}
                className="p-1.5 hover:bg-neutral-100 rounded text-neutral-400 hover:text-neutral-900 cursor-pointer text-xs"
                title="Exit print preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Content Core (styled for normal A4 page bounds) */}
            <div className="space-y-6 flex-1 print:p-0">
              
              {/* Report Header Logo Section */}
              <div className="flex justify-between items-start border-b-2 border-neutral-900 pb-4">
                <div className="text-left font-serif">
                  <h1 className="text-2xl font-black uppercase tracking-wider text-neutral-900">BOCCANTINA</h1>
                  <p className="text-xs font-semibold tracking-widest text-[#a63d40] uppercase">CANTINA DE VINOS - COSTA RICA</p>
                  <p className="text-[10px] text-neutral-500 mt-1 font-sans">
                    Plaza Tempo, Escazú | Tel: +506 2208-8888 | info@boccantina.cr
                  </p>
                </div>
                <div className="text-right text-xs font-mono">
                  <div className="text-sm font-bold text-[#a63d40]">FINANCIAL AUDIT LEDGER</div>
                  <div>Report Hash: BOC-LEDG-{Math.floor(Math.random() * 89999 + 10000)}</div>
                  <div>Period: {startDate} to {endDate}</div>
                  <div>Printed: {new Date().toLocaleDateString(undefined, {hour: '2-digit', minute:'2-digit'})}</div>
                </div>
              </div>

              {/* Scope Parameters Summary Table */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-neutral-100 p-4 rounded border border-neutral-200">
                <div>
                  <span className="text-[9px] font-mono text-neutral-500 block uppercase">Query Scope Metrics:</span>
                  <p className="text-xs font-bold font-sans text-neutral-800">
                    Category: <strong className="text-neutral-900 uppercase">{selectedCategory}</strong><br />
                    Supplier: <strong className="text-neutral-900 uppercase">{selectedSupplier}</strong>
                  </p>
                </div>
                <div>
                  <span className="text-[9px] font-mono text-neutral-500 block uppercase">Reconciled Ledger Expense:</span>
                  <p className="text-sm font-bold font-mono text-[#a63d40]">
                    ${summaryCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div>
                  <span className="text-[9px] font-mono text-neutral-500 block uppercase">Operational Speed:</span>
                  <p className="text-xs font-bold font-sans text-neutral-800">
                    Daily Velocity: <strong>${Math.round(forecastMetrics.dailyVelocity)}/day</strong><br />
                    30-Day Budget Projection: <strong>${Math.round(forecastMetrics.projected30Day).toLocaleString()}</strong>
                  </p>
                </div>
              </div>

              {/* Printable Allocations Splits */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div>
                  <div className="font-bold border-b border-neutral-400 pb-1 uppercase text-[10px] tracking-wide">Category Ratios:</div>
                  <div className="divide-y divide-neutral-200 mt-2 space-y-1">
                    {categoryAllocationsFiltered.slice(0, 6).map(cat => (
                      <div key={cat.name} className="flex justify-between py-0.5">
                        <span className="text-neutral-600 uppercase text-[10px]">{cat.name}:</span>
                        <strong className="text-neutral-900 font-bold">${cat.amount.toLocaleString(undefined, {maximumFractionDigits: 0})}</strong>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="font-bold border-b border-neutral-400 pb-1 uppercase text-[10px] tracking-wide">Supplier Splits (Top 5):</div>
                  <div className="divide-y divide-neutral-200 mt-2 space-y-1">
                    {supplierAllocationsFiltered.slice(0, 5).map(sup => (
                      <div key={sup.name} className="flex justify-between py-0.5">
                        <span className="text-neutral-600 text-[10px]">{sup.name.toUpperCase()}:</span>
                        <strong className="text-neutral-900 font-bold">${sup.amount.toLocaleString(undefined, {maximumFractionDigits: 0})}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Transactions Ledger Rows Detail */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold font-mono border-b border-neutral-400 pb-1 uppercase tracking-wide">reconciled acquisitions rows:</div>
                <table className="w-full text-left border-collapse text-[9px] font-mono">
                  <thead>
                    <tr className="border-b border-neutral-300 font-bold text-neutral-500 uppercase">
                      <th className="py-2">Voucher ID</th>
                      <th className="py-2">Date</th>
                      <th className="py-2">Item description</th>
                      <th className="py-2">Category</th>
                      <th className="py-2">Supplier Vendor</th>
                      <th className="py-2 text-right">Volume</th>
                      <th className="py-2 text-right">Total sum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 text-neutral-700">
                    {sortedTransactions.slice(0, 15).map(tx => (
                      <tr key={tx.id}>
                        <td className="py-1.5 uppercase text-[8px] text-neutral-500">{tx.id}</td>
                        <td className="py-1.5">{tx.date}</td>
                        <td className="py-1.5 font-sans font-bold text-neutral-900">{tx.itemName}</td>
                        <td className="py-1.5 uppercase">{tx.category}</td>
                        <td className="py-1.5 font-sans">{tx.supplier}</td>
                        <td className="py-1.5 text-right">{tx.quantity}</td>
                        <td className="py-1.5 text-right font-bold text-neutral-900">${tx.totalCost.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sortedTransactions.length > 15 && (
                  <p className="text-[8px] text-neutral-500 italic text-right">
                    * Showing top 15 rows of {sortedTransactions.length} records. Rest exportable in the official CSV module.
                  </p>
                )}
              </div>

              {/* GM Sign-off signature footer */}
              <div className="pt-8 grid grid-cols-2 gap-8 text-xs font-mono">
                <div className="space-y-4">
                  <p className="text-[10px] text-neutral-500">
                    STATUS: APPROVED FOR CENTRAL ACCOUNTING REGISTRATION
                  </p>
                  <div className="w-full border-t border-neutral-900 pt-1 mt-6">
                    MGR Auditable On-duty Authority Sign-off
                  </div>
                </div>
                <div className="space-y-4 text-right flex flex-col justify-end items-end">
                  <p className="text-[8px] text-neutral-400 font-mono text-right max-w-xs leading-normal">
                    This document serves as an official accounting statement prepared for Boccantina Cantina de Vinos Costa Rica. Reconciled based on structural storage ledger logs.
                  </p>
                </div>
              </div>

            </div>

            {/* Print Controls bottom (hidden during printing) */}
            <div className="border-t border-neutral-200 pt-4 flex items-center justify-end gap-2 print:hidden">
              <button
                onClick={() => setIsPrintPreviewOpen(false)}
                className="px-4 py-2 bg-neutral-100 hover:bg-neutral-250 text-neutral-800 text-xs font-mono font-bold rounded-lg border border-neutral-300 transition-colors cursor-pointer"
              >
                CLOSE PREVIEW WINDOW
              </button>
              
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-[#a63d40] hover:bg-neutral-950 text-white text-xs font-mono font-bold rounded-lg shadow-md transform active:scale-95 transition-all cursor-pointer flex items-center gap-1"
              >
                <Printer className="w-4 h-4 text-[#dfb445]" />
                PROCEED TO PRINT / PDF SAVE
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
