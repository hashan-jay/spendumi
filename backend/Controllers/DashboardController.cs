using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Spendumi.Api.Data;
using Spendumi.Api.DTOs;
using Spendumi.Api.Helpers;

namespace Spendumi.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public DashboardController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<DashboardDto>> Get()
    {
        var userId = User.GetUserId();
        var today = DateTime.UtcNow.Date;
        var monthStart = new DateTime(today.Year, today.Month, 1);
        var monthEnd = monthStart.AddMonths(1);

        var accounts = await _db.Accounts.Where(x => x.UserId == userId).OrderBy(x => x.Name).ToListAsync();
        var assets = accounts.Where(x => x.IncludeInNetWorth && !x.IsLiability).Sum(x => x.Balance);
        var liabilities = accounts.Where(x => x.IncludeInNetWorth && x.IsLiability).Sum(x => x.Balance);

        var monthTx = await _db.Transactions
            .Where(x => x.UserId == userId && x.Date >= monthStart && x.Date < monthEnd)
            .ToListAsync();

        var income = monthTx.Where(x => x.Type == "Income").Sum(x => x.Amount);
        var expense = monthTx.Where(x => x.Type == "Expense").Sum(x => x.Amount);

        var budgets = await _db.Budgets.Include(x => x.Category)
            .Where(x => x.UserId == userId && x.Year == today.Year && x.Month == today.Month)
            .ToListAsync();

        var spentByCategory = monthTx.Where(x => x.Type == "Expense" && x.CategoryId != null)
            .GroupBy(x => x.CategoryId!.Value)
            .ToDictionary(g => g.Key, g => g.Sum(x => x.Amount));

        var budgetDtos = budgets.Select(x =>
        {
            var used = spentByCategory.GetValueOrDefault(x.CategoryId);
            return new BudgetDto(x.Id, x.CategoryId, x.Category.Name, x.Category.Color, x.Category.GroupName, x.Year, x.Month, x.Amount, used, x.Amount - used);
        }).OrderByDescending(x => x.Spent).ToList();

        var budgeted = budgetDtos.Sum(x => x.Amount);
        var budgetSpent = budgetDtos.Sum(x => x.Spent);

        var upcoming = await _db.RecurringItems.Include(x => x.Category).Include(x => x.Account)
            .Where(x => x.UserId == userId && x.IsActive && x.NextDueDate <= today.AddDays(21))
            .OrderBy(x => x.NextDueDate)
            .Take(6)
            .ToListAsync();

        var upcomingExpense = upcoming.Where(x => x.Type == "Expense").Sum(x => x.Amount);
        var cash = accounts.Where(x => x.Type is "Checking" or "Savings" or "Cash").Sum(x => x.Balance);
        var remainingBudget = Math.Max(0, budgeted - budgetSpent);
        var safeToSpend = budgeted > 0
            ? Math.Max(0, remainingBudget)
            : Math.Max(0, cash - upcomingExpense);

        var recent = await _db.Transactions.Include(x => x.Account).Include(x => x.TransferAccount).Include(x => x.Category)
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Date).ThenByDescending(x => x.CreatedAt)
            .Take(8)
            .ToListAsync();

        var spending = await _db.Transactions.Include(x => x.Category)
            .Where(x => x.UserId == userId && x.Type == "Expense" && x.Date >= monthStart && x.Date < monthEnd)
            .GroupBy(x => new { Name = x.Category != null ? x.Category.Name : "Uncategorized", Color = x.Category != null ? x.Category.Color : "#64748B" })
            .Select(g => new NamedAmountDto(g.Key.Name, g.Sum(x => x.Amount), g.Key.Color))
            .ToListAsync();

        var cashFlow = new List<CashFlowPointDto>();
        for (var i = 5; i >= 0; i--)
        {
            var start = monthStart.AddMonths(-i);
            var end = start.AddMonths(1);
            var slice = await _db.Transactions.Where(x => x.UserId == userId && x.Date >= start && x.Date < end).ToListAsync();
            var sliceIncome = slice.Where(x => x.Type == "Income").Sum(x => x.Amount);
            var sliceExpense = slice.Where(x => x.Type == "Expense").Sum(x => x.Amount);
            cashFlow.Add(new CashFlowPointDto(start.ToString("MMM"), sliceIncome, sliceExpense, sliceIncome - sliceExpense));
        }

        var goals = await _db.Goals.Include(x => x.Account).Where(x => x.UserId == userId).OrderByDescending(x => x.CurrentAmount).Take(4).ToListAsync();

        var insights = new List<string>();
        if (income == 0 && expense == 0)
        {
            insights.Add("Add your first income and expenses to unlock cash-flow insights.");
        }
        else
        {
            if (expense > income && income > 0) insights.Add("Spending is ahead of income this month. Review flexible categories before month-end.");
            if (income > expense) insights.Add($"You are cash-flow positive by {(income - expense):0.00} this month.");
            var top = spending.OrderByDescending(x => x.Amount).FirstOrDefault();
            if (top is not null) insights.Add($"{top.Name} is your largest spending category this month.");
            var over = budgetDtos.Where(x => x.Remaining < 0).ToList();
            if (over.Count > 0) insights.Add($"{over.Count} budget {(over.Count == 1 ? "category is" : "categories are")} over the monthly limit.");
            if (upcoming.Any(x => x.NextDueDate <= today.AddDays(3))) insights.Add("A bill is due in the next 3 days. Confirm the paying account has enough cash.");
        }

        return Ok(new DashboardDto(
            assets - liabilities,
            assets,
            liabilities,
            income,
            expense,
            income - expense,
            safeToSpend,
            budgeted,
            budgetSpent,
            accounts.Select(x => x.ToDto()).ToList(),
            recent.Select(x => x.ToDto()).ToList(),
            spending.OrderByDescending(x => x.Amount).ToList(),
            cashFlow,
            upcoming.Select(x => x.ToDto()).ToList(),
            budgetDtos,
            goals.Select(x => x.ToDto()).ToList(),
            insights));
    }
}
