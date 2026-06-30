export type CategoryType = 'DRY' | 'BREAD' | 'VERDURAS' | 'BEVERAGES' | 'BEER' | 'WINE' | 'PAPER' | 'JANITORIAL';

export interface InventoryItem {
  id: string;
  name: string;
  category: CategoryType;
  pack: string;
  code: string;
  begin: number;
  montuesday: number; // custom daily log helper to match columns: MON, TUE, WED, THU, FRI, SAT
  mon: number;
  tue: number;
  wed: number;
  thu: number;
  fri: number;
  sat: number;
  end: number;
  used: number;
  costPerUnit: number;
  totalCost: number;
  minThreshold: number; // triggers automated alert if end (or currentStock) < minThreshold
  currentStock: number; // real-time level for instantaneous adjustments
}

export interface OrderRequest {
  id: string;
  itemName: string;
  category: CategoryType;
  quantity: number;
  pack: string;
  costPerUnit: number;
  totalCost: number;
  notes?: string;
  urgency: 'low' | 'medium' | 'high';
  status: 'draft' | 'pending' | 'approved' | 'received'; // columns for drag & drop Kanban
  createdAt: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'inprogress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignedTo?: string;
  createdAt: string;
}

export interface MonthlyExpenditure {
  month: string;
  food: number;
  beverages: number;
  beer: number;
  wine: number;
  paper: number;
  janitorial: number;
  total: number;
}
