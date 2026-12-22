namespace Spendumi.Api.DTOs;

public record RegisterRequest(string FullName, string Email, string Password, string? Currency);
public record LoginRequest(string Email, string Password);
public record RefreshRequest(string RefreshToken);
public record AuthResponse(string AccessToken, string RefreshToken, UserDto User);
public record UserDto(Guid Id, string Email, string FullName, string Currency, DateTime CreatedAt);
public record UpdateProfileRequest(string FullName, string Currency);

public record AccountDto(Guid Id, string Name, string Type, decimal Balance, string Institution, string Color, bool IncludeInNetWorth, bool IsLiability, DateTime CreatedAt);
public record UpsertAccountRequest(string Name, string Type, decimal Balance, string? Institution, string? Color, bool IncludeInNetWorth);

public record CategoryDto(Guid Id, string Name, string Kind, string GroupName, string Color, string Icon, bool IsSystem);
public record UpsertCategoryRequest(string Name, string Kind, string GroupName, string? Color, string? Icon);

public record TransactionDto(
    Guid Id,
    Guid AccountId,
    string AccountName,
    Guid? TransferAccountId,
    string? TransferAccountName,
    Guid? CategoryId,
    string? CategoryName,
    string? CategoryColor,
    string Type,
    decimal Amount,
    string Payee,
    string Notes,
    DateTime Date,
    bool Cleared);

public record UpsertTransactionRequest(
    Guid AccountId,
    Guid? TransferAccountId,
    Guid? CategoryId,
    string Type,
    decimal Amount,
    string Payee,
    string? Notes,
    DateTime Date,
    bool Cleared);

public record BudgetDto(Guid Id, Guid CategoryId, string CategoryName, string CategoryColor, string GroupName, int Year, int Month, decimal Amount, decimal Spent, decimal Remaining);
public record UpsertBudgetRequest(Guid CategoryId, int Year, int Month, decimal Amount);

public record GoalDto(Guid Id, string Name, decimal TargetAmount, decimal CurrentAmount, DateTime? TargetDate, string Color, Guid? AccountId, string? AccountName, decimal Progress);
public record UpsertGoalRequest(string Name, decimal TargetAmount, decimal CurrentAmount, DateTime? TargetDate, string? Color, Guid? AccountId);
public record ContributeGoalRequest(decimal Amount);

public record RecurringDto(Guid Id, string Name, decimal Amount, string Type, string Frequency, DateTime NextDueDate, Guid? CategoryId, string? CategoryName, Guid? AccountId, string? AccountName, bool IsActive);
public record UpsertRecurringRequest(string Name, decimal Amount, string Type, string Frequency, DateTime NextDueDate, Guid? CategoryId, Guid? AccountId, bool IsActive);

public record NamedAmountDto(string Name, decimal Amount, string Color);
public record CashFlowPointDto(string Label, decimal Income, decimal Expense, decimal Net);
public record NetWorthPointDto(string Label, decimal NetWorth);

public record DashboardDto(
    decimal NetWorth,
    decimal TotalAssets,
    decimal TotalLiabilities,
    decimal MonthIncome,
    decimal MonthExpense,
    decimal MonthCashFlow,
    decimal SafeToSpend,
    decimal Budgeted,
    decimal BudgetSpent,
    IReadOnlyList<AccountDto> Accounts,
    IReadOnlyList<TransactionDto> RecentTransactions,
    IReadOnlyList<NamedAmountDto> SpendingByCategory,
    IReadOnlyList<CashFlowPointDto> CashFlow,
    IReadOnlyList<RecurringDto> UpcomingBills,
    IReadOnlyList<BudgetDto> Budgets,
    IReadOnlyList<GoalDto> Goals,
    IReadOnlyList<string> Insights);

public record ReportsDto(
    decimal Income,
    decimal Expense,
    decimal Net,
    decimal SavingsRate,
    IReadOnlyList<NamedAmountDto> SpendingByCategory,
    IReadOnlyList<NamedAmountDto> IncomeByCategory,
    IReadOnlyList<CashFlowPointDto> MonthlyCashFlow,
    IReadOnlyList<NetWorthPointDto> NetWorthTrend);
