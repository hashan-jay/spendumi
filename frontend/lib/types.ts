export type User = {
  id: string;
  email: string;
  fullName: string;
  currency: string;
  createdAt: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

export type Account = {
  id: string;
  name: string;
  type: string;
  balance: number;
  institution: string;
  color: string;
  includeInNetWorth: boolean;
  isLiability: boolean;
  createdAt: string;
};

export type Category = {
  id: string;
  name: string;
  kind: "Income" | "Expense";
  groupName: string;
  color: string;
  icon: string;
  isSystem: boolean;
};

export type Transaction = {
  id: string;
  accountId: string;
  accountName: string;
  transferAccountId?: string | null;
  transferAccountName?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  type: "Income" | "Expense" | "Transfer";
  amount: number;
  payee: string;
  notes: string;
  date: string;
  cleared: boolean;
};

export type Budget = {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  groupName: string;
  year: number;
  month: number;
  amount: number;
  spent: number;
  remaining: number;
};

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string | null;
  color: string;
  accountId?: string | null;
  accountName?: string | null;
  progress: number;
};

export type RecurringItem = {
  id: string;
  name: string;
  amount: number;
  type: "Income" | "Expense";
  frequency: "Weekly" | "Monthly" | "Yearly";
  nextDueDate: string;
  categoryId?: string | null;
  categoryName?: string | null;
  accountId?: string | null;
  accountName?: string | null;
  isActive: boolean;
};

export type NamedAmount = { name: string; amount: number; color: string };
export type CashFlowPoint = { label: string; income: number; expense: number; net: number };
export type NetWorthPoint = { label: string; netWorth: number };

export type Dashboard = {
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  monthIncome: number;
  monthExpense: number;
  monthCashFlow: number;
  safeToSpend: number;
  budgeted: number;
  budgetSpent: number;
  accounts: Account[];
  recentTransactions: Transaction[];
  spendingByCategory: NamedAmount[];
  cashFlow: CashFlowPoint[];
  upcomingBills: RecurringItem[];
  budgets: Budget[];
  goals: Goal[];
  insights: string[];
};

export type Reports = {
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
  spendingByCategory: NamedAmount[];
  incomeByCategory: NamedAmount[];
  monthlyCashFlow: CashFlowPoint[];
  netWorthTrend: NetWorthPoint[];
};
