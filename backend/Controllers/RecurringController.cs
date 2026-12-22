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
[Route("api/recurring")]
public class RecurringController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public RecurringController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<RecurringDto>>> List()
    {
        var items = await _db.RecurringItems.Include(x => x.Category).Include(x => x.Account)
            .Where(x => x.UserId == User.GetUserId())
            .OrderBy(x => x.NextDueDate)
            .ToListAsync();
        return Ok(items.Select(x => x.ToDto()));
    }

    [HttpPost]
    public async Task<ActionResult<RecurringDto>> Create(UpsertRecurringRequest request)
    {
        var item = Map(new RecurringItem { UserId = User.GetUserId() }, request);
        _db.RecurringItems.Add(item);
        await _db.SaveChangesAsync();
        await LoadAsync(item);
        return Ok(item.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<RecurringDto>> Update(Guid id, UpsertRecurringRequest request)
    {
        var item = await _db.RecurringItems.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (item is null) return NotFound();
        Map(item, request);
        await _db.SaveChangesAsync();
        await LoadAsync(item);
        return Ok(item.ToDto());
    }

    [HttpPost("{id:guid}/pay")]
    public async Task<ActionResult<RecurringDto>> MarkPaid(Guid id)
    {
        var item = await _db.RecurringItems.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (item is null) return NotFound();

        item.NextDueDate = item.Frequency switch
        {
            "Weekly" => item.NextDueDate.AddDays(7),
            "Yearly" => item.NextDueDate.AddYears(1),
            _ => item.NextDueDate.AddMonths(1)
        };
        await _db.SaveChangesAsync();
        await LoadAsync(item);
        return Ok(item.ToDto());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var item = await _db.RecurringItems.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (item is null) return NotFound();
        _db.RecurringItems.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static RecurringItem Map(RecurringItem item, UpsertRecurringRequest request)
    {
        item.Name = request.Name.Trim();
        item.Amount = request.Amount;
        item.Type = request.Type is "Income" ? "Income" : "Expense";
        item.Frequency = request.Frequency is "Weekly" or "Yearly" ? request.Frequency : "Monthly";
        item.NextDueDate = request.NextDueDate.Date;
        item.CategoryId = request.CategoryId;
        item.AccountId = request.AccountId;
        item.IsActive = request.IsActive;
        return item;
    }

    private async Task LoadAsync(RecurringItem item)
    {
        await _db.Entry(item).Reference(x => x.Category).LoadAsync();
        await _db.Entry(item).Reference(x => x.Account).LoadAsync();
    }
}
