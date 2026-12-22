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
[Route("api/budgets")]
public class BudgetsController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public BudgetsController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<BudgetDto>>> List([FromQuery] int? year, [FromQuery] int? month)
    {
        var userId = User.GetUserId();
        var now = DateTime.UtcNow;
        var y = year ?? now.Year;
        var m = month ?? now.Month;
        var start = new DateTime(y, m, 1);
        var end = start.AddMonths(1);

        var budgets = await _db.Budgets.Include(x => x.Category)
            .Where(x => x.UserId == userId && x.Year == y && x.Month == m)
            .ToListAsync();

        var spent = await _db.Transactions
            .Where(x => x.UserId == userId && x.Type == "Expense" && x.Date >= start && x.Date < end && x.CategoryId != null)
            .GroupBy(x => x.CategoryId!.Value)
            .Select(g => new { CategoryId = g.Key, Amount = g.Sum(x => x.Amount) })
            .ToDictionaryAsync(x => x.CategoryId, x => x.Amount);

        var result = budgets
            .OrderBy(x => x.Category.GroupName).ThenBy(x => x.Category.Name)
            .Select(x =>
            {
                var used = spent.GetValueOrDefault(x.CategoryId);
                return new BudgetDto(x.Id, x.CategoryId, x.Category.Name, x.Category.Color, x.Category.GroupName, x.Year, x.Month, x.Amount, used, x.Amount - used);
            });

        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<BudgetDto>> Upsert(UpsertBudgetRequest request)
    {
        var userId = User.GetUserId();
        var category = await _db.Categories.FirstOrDefaultAsync(x => x.Id == request.CategoryId && x.UserId == userId && x.Kind == "Expense");
        if (category is null) return BadRequest(new { message = "Choose an expense category." });
        if (request.Amount < 0) return BadRequest(new { message = "Budget amount cannot be negative." });

        var budget = await _db.Budgets.FirstOrDefaultAsync(x =>
            x.UserId == userId && x.CategoryId == request.CategoryId && x.Year == request.Year && x.Month == request.Month);

        if (budget is null)
        {
            budget = new Budget
            {
                UserId = userId,
                CategoryId = request.CategoryId,
                Year = request.Year,
                Month = request.Month,
                Amount = request.Amount
            };
            _db.Budgets.Add(budget);
        }
        else
        {
            budget.Amount = request.Amount;
        }

        await _db.SaveChangesAsync();
        return Ok(new BudgetDto(budget.Id, category.Id, category.Name, category.Color, category.GroupName, budget.Year, budget.Month, budget.Amount, 0, budget.Amount));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var budget = await _db.Budgets.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (budget is null) return NotFound();
        _db.Budgets.Remove(budget);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
