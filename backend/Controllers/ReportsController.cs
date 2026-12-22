using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Spendumi.Api.Data;
using Spendumi.Api.DTOs;
using Spendumi.Api.Helpers;
using Spendumi.Api.Models;

namespace Spendumi.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public ReportsController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<ReportsDto>> Get([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var userId = User.GetUserId();
        var end = (to ?? DateTime.UtcNow).Date.AddDays(1);
        var start = (from ?? end.AddMonths(-6)).Date;

        var transactions = await _db.Transactions.Include(x => x.Category)
            .Where(x => x.UserId == userId && x.Date >= start && x.Date < end)
            .ToListAsync();

        var income = transactions.Where(x => x.Type == "Income").Sum(x => x.Amount);
        var expense = transactions.Where(x => x.Type == "Expense").Sum(x => x.Amount);
        var savingsRate = income <= 0 ? 0 : Math.Round((income - expense) / income * 100, 1);

        var spending = transactions.Where(x => x.Type == "Expense")
            .GroupBy(x => new { Name = x.Category?.Name ?? "Uncategorized", Color = x.Category?.Color ?? "#64748B" })
            .Select(g => new NamedAmountDto(g.Key.Name, g.Sum(x => x.Amount), g.Key.Color))
            .OrderByDescending(x => x.Amount)
            .ToList();

        var incomeCats = transactions.Where(x => x.Type == "Income")
            .GroupBy(x => new { Name = x.Category?.Name ?? "Uncategorized", Color = x.Category?.Color ?? "#34D399" })
            .Select(g => new NamedAmountDto(g.Key.Name, g.Sum(x => x.Amount), g.Key.Color))
            .OrderByDescending(x => x.Amount)
            .ToList();

        var monthly = new List<CashFlowPointDto>();
        var cursor = new DateTime(start.Year, start.Month, 1);
        while (cursor < end)
        {
            var next = cursor.AddMonths(1);
            var slice = transactions.Where(x => x.Date >= cursor && x.Date < next).ToList();
            var sliceIncome = slice.Where(x => x.Type == "Income").Sum(x => x.Amount);
            var sliceExpense = slice.Where(x => x.Type == "Expense").Sum(x => x.Amount);
            monthly.Add(new CashFlowPointDto(cursor.ToString("MMM yyyy"), sliceIncome, sliceExpense, sliceIncome - sliceExpense));
            cursor = next;
        }

        var accounts = await _db.Accounts.Where(x => x.UserId == userId && x.IncludeInNetWorth).ToListAsync();
        var currentNetWorth = accounts.Where(x => !x.IsLiability).Sum(x => x.Balance) - accounts.Where(x => x.IsLiability).Sum(x => x.Balance);
        var history = await _db.Transactions.Include(x => x.Account).Include(x => x.TransferAccount)
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.Date)
            .ToListAsync();

        var trend = new List<NetWorthPointDto>();
        var running = currentNetWorth;
        foreach (var point in monthly.AsEnumerable().Reverse())
        {
            trend.Insert(0, new NetWorthPointDto(point.Label, running));
            var monthDate = DateTime.ParseExact(point.Label, "MMM yyyy", System.Globalization.CultureInfo.InvariantCulture);
            var monthEnd = monthDate.AddMonths(1);
            foreach (var tx in history.Where(x => x.Date >= monthDate && x.Date < monthEnd))
            {
                running -= NetWorthDelta(tx);
            }
        }

        return Ok(new ReportsDto(income, expense, income - expense, savingsRate, spending, incomeCats, monthly, trend));
    }

    private static decimal NetWorthDelta(Transaction tx)
    {
        decimal Delta(Account account, decimal signedBalanceChange)
        {
            if (!account.IncludeInNetWorth) return 0;
            return account.IsLiability ? -signedBalanceChange : signedBalanceChange;
        }

        return tx.Type switch
        {
            "Income" => Delta(tx.Account, tx.Account.IsLiability ? -tx.Amount : tx.Amount),
            "Expense" => Delta(tx.Account, tx.Account.IsLiability ? tx.Amount : -tx.Amount),
            "Transfer" when tx.TransferAccount is not null =>
                Delta(tx.Account, tx.Account.IsLiability ? tx.Amount : -tx.Amount) +
                Delta(tx.TransferAccount, tx.TransferAccount.IsLiability ? -tx.Amount : tx.Amount),
            _ => 0
        };
    }
}
