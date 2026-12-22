using Spendumi.Api.DTOs;
using Spendumi.Api.Models;

namespace Spendumi.Api.Helpers;

public static class Mapping
{
    public static UserDto ToDto(this User user) =>
        new(user.Id, user.Email, user.FullName, user.Currency, user.CreatedAt);

    public static AccountDto ToDto(this Account account) =>
        new(account.Id, account.Name, account.Type, account.Balance, account.Institution, account.Color, account.IncludeInNetWorth, account.IsLiability, account.CreatedAt);

    public static CategoryDto ToDto(this Category category) =>
        new(category.Id, category.Name, category.Kind, category.GroupName, category.Color, category.Icon, category.IsSystem);

    public static TransactionDto ToDto(this Transaction transaction) =>
        new(
            transaction.Id,
            transaction.AccountId,
            transaction.Account.Name,
            transaction.TransferAccountId,
            transaction.TransferAccount?.Name,
            transaction.CategoryId,
            transaction.Category?.Name,
            transaction.Category?.Color,
            transaction.Type,
            transaction.Amount,
            transaction.Payee,
            transaction.Notes,
            transaction.Date,
            transaction.Cleared);

    public static GoalDto ToDto(this Goal goal) =>
        new(
            goal.Id,
            goal.Name,
            goal.TargetAmount,
            goal.CurrentAmount,
            goal.TargetDate,
            goal.Color,
            goal.AccountId,
            goal.Account?.Name,
            goal.TargetAmount <= 0 ? 0 : Math.Min(100, Math.Round(goal.CurrentAmount / goal.TargetAmount * 100, 1)));

    public static RecurringDto ToDto(this RecurringItem item) =>
        new(
            item.Id,
            item.Name,
            item.Amount,
            item.Type,
            item.Frequency,
            item.NextDueDate,
            item.CategoryId,
            item.Category?.Name,
            item.AccountId,
            item.Account?.Name,
            item.IsActive);
}
