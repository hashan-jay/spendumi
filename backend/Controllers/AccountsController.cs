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
[Route("api/accounts")]
public class AccountsController : ControllerBase
{
    private static readonly HashSet<string> Types = ["Checking", "Savings", "Credit", "Cash", "Investment", "Loan"];
    private readonly SpendumiDbContext _db;

    public AccountsController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AccountDto>>> List()
    {
        var userId = User.GetUserId();
        var accounts = await _db.Accounts.Where(x => x.UserId == userId).OrderBy(x => x.Name).ToListAsync();
        return Ok(accounts.Select(x => x.ToDto()));
    }

    [HttpPost]
    public async Task<ActionResult<AccountDto>> Create(UpsertAccountRequest request)
    {
        if (!Types.Contains(request.Type))
        {
            return BadRequest(new { message = "Choose a valid account type." });
        }

        var account = new Account
        {
            UserId = User.GetUserId(),
            Name = request.Name.Trim(),
            Type = request.Type,
            Balance = request.Balance,
            Institution = request.Institution?.Trim() ?? string.Empty,
            Color = string.IsNullOrWhiteSpace(request.Color) ? "#14B8A6" : request.Color,
            IncludeInNetWorth = request.IncludeInNetWorth
        };

        _db.Accounts.Add(account);
        await _db.SaveChangesAsync();
        return Ok(account.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<AccountDto>> Update(Guid id, UpsertAccountRequest request)
    {
        var account = await _db.Accounts.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (account is null) return NotFound();
        if (!Types.Contains(request.Type)) return BadRequest(new { message = "Choose a valid account type." });

        account.Name = request.Name.Trim();
        account.Type = request.Type;
        account.Balance = request.Balance;
        account.Institution = request.Institution?.Trim() ?? string.Empty;
        account.Color = string.IsNullOrWhiteSpace(request.Color) ? account.Color : request.Color;
        account.IncludeInNetWorth = request.IncludeInNetWorth;
        await _db.SaveChangesAsync();
        return Ok(account.ToDto());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = User.GetUserId();
        var account = await _db.Accounts.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        if (account is null) return NotFound();

        var hasTransactions = await _db.Transactions.AnyAsync(x => x.AccountId == id || x.TransferAccountId == id);
        if (hasTransactions)
        {
            return BadRequest(new { message = "Move or delete this account's transactions first." });
        }

        _db.Accounts.Remove(account);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
