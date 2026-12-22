using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Spendumi.Api.Data;
using Spendumi.Api.DTOs;
using Spendumi.Api.Helpers;
using Spendumi.Api.Models;
using Spendumi.Api.Services;

namespace Spendumi.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/transactions")]
public class TransactionsController : ControllerBase
{
    private readonly SpendumiDbContext _db;
    private readonly LedgerService _ledger;

    public TransactionsController(SpendumiDbContext db, LedgerService ledger)
    {
        _db = db;
        _ledger = ledger;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TransactionDto>>> List(
        [FromQuery] string? search,
        [FromQuery] string? type,
        [FromQuery] Guid? accountId,
        [FromQuery] Guid? categoryId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        var userId = User.GetUserId();
        var query = _db.Transactions
            .Include(x => x.Account)
            .Include(x => x.TransferAccount)
            .Include(x => x.Category)
            .Where(x => x.UserId == userId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(x => x.Payee.Contains(search) || x.Notes.Contains(search));
        }

        if (!string.IsNullOrWhiteSpace(type)) query = query.Where(x => x.Type == type);
        if (accountId.HasValue) query = query.Where(x => x.AccountId == accountId || x.TransferAccountId == accountId);
        if (categoryId.HasValue) query = query.Where(x => x.CategoryId == categoryId);
        if (from.HasValue) query = query.Where(x => x.Date >= from.Value.Date);
        if (to.HasValue) query = query.Where(x => x.Date <= to.Value.Date);

        var items = await query.OrderByDescending(x => x.Date).ThenByDescending(x => x.CreatedAt).ToListAsync();
        return Ok(items.Select(x => x.ToDto()));
    }

    [HttpPost]
    public async Task<ActionResult<TransactionDto>> Create(UpsertTransactionRequest request)
    {
        var userId = User.GetUserId();
        var error = await ValidateAsync(userId, request);
        if (error is not null) return BadRequest(new { message = error });

        var account = await _db.Accounts.FirstAsync(x => x.Id == request.AccountId && x.UserId == userId);
        Account? transfer = null;
        if (request.Type == "Transfer")
        {
            transfer = await _db.Accounts.FirstAsync(x => x.Id == request.TransferAccountId && x.UserId == userId);
        }

        var transaction = new Transaction
        {
            UserId = userId,
            AccountId = request.AccountId,
            TransferAccountId = request.Type == "Transfer" ? request.TransferAccountId : null,
            CategoryId = request.Type == "Transfer" ? null : request.CategoryId,
            Type = request.Type,
            Amount = decimal.Round(request.Amount, 2),
            Payee = request.Payee.Trim(),
            Notes = request.Notes?.Trim() ?? string.Empty,
            Date = request.Date.Date,
            Cleared = request.Cleared
        };

        _ledger.Apply(transaction, account, transfer);
        _db.Transactions.Add(transaction);
        await _db.SaveChangesAsync();

        await _db.Entry(transaction).Reference(x => x.Account).LoadAsync();
        await _db.Entry(transaction).Reference(x => x.TransferAccount).LoadAsync();
        await _db.Entry(transaction).Reference(x => x.Category).LoadAsync();
        return Ok(transaction.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TransactionDto>> Update(Guid id, UpsertTransactionRequest request)
    {
        var userId = User.GetUserId();
        var transaction = await _db.Transactions
            .Include(x => x.Account)
            .Include(x => x.TransferAccount)
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
        if (transaction is null) return NotFound();

        var error = await ValidateAsync(userId, request);
        if (error is not null) return BadRequest(new { message = error });

        _ledger.Reverse(transaction, transaction.Account, transaction.TransferAccount);

        var account = await _db.Accounts.FirstAsync(x => x.Id == request.AccountId && x.UserId == userId);
        Account? transfer = null;
        if (request.Type == "Transfer")
        {
            transfer = await _db.Accounts.FirstAsync(x => x.Id == request.TransferAccountId && x.UserId == userId);
        }

        transaction.AccountId = request.AccountId;
        transaction.TransferAccountId = request.Type == "Transfer" ? request.TransferAccountId : null;
        transaction.CategoryId = request.Type == "Transfer" ? null : request.CategoryId;
        transaction.Type = request.Type;
        transaction.Amount = decimal.Round(request.Amount, 2);
        transaction.Payee = request.Payee.Trim();
        transaction.Notes = request.Notes?.Trim() ?? string.Empty;
        transaction.Date = request.Date.Date;
        transaction.Cleared = request.Cleared;

        _ledger.Apply(transaction, account, transfer);
        await _db.SaveChangesAsync();

        await _db.Entry(transaction).Reference(x => x.Account).LoadAsync();
        await _db.Entry(transaction).Reference(x => x.TransferAccount).LoadAsync();
        await _db.Entry(transaction).Reference(x => x.Category).LoadAsync();
        return Ok(transaction.ToDto());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var transaction = await _db.Transactions
            .Include(x => x.Account)
            .Include(x => x.TransferAccount)
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (transaction is null) return NotFound();

        _ledger.Reverse(transaction, transaction.Account, transaction.TransferAccount);
        _db.Transactions.Remove(transaction);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private async Task<string?> ValidateAsync(Guid userId, UpsertTransactionRequest request)
    {
        if (request.Amount <= 0) return "Amount must be greater than zero.";
        if (string.IsNullOrWhiteSpace(request.Payee)) return "Payee is required.";
        if (request.Type is not ("Income" or "Expense" or "Transfer")) return "Choose income, expense, or transfer.";
        if (!await _db.Accounts.AnyAsync(x => x.Id == request.AccountId && x.UserId == userId)) return "Choose a valid account.";

        if (request.Type == "Transfer")
        {
            if (request.TransferAccountId is null || request.TransferAccountId == request.AccountId)
            {
                return "Choose a different destination account.";
            }

            if (!await _db.Accounts.AnyAsync(x => x.Id == request.TransferAccountId && x.UserId == userId))
            {
                return "Choose a valid destination account.";
            }
        }
        else if (request.CategoryId.HasValue &&
                 !await _db.Categories.AnyAsync(x => x.Id == request.CategoryId && x.UserId == userId && x.Kind == request.Type))
        {
            return "Choose a matching category.";
        }

        return null;
    }
}
