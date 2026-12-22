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
[Route("api/goals")]
public class GoalsController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public GoalsController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<GoalDto>>> List()
    {
        var goals = await _db.Goals.Include(x => x.Account)
            .Where(x => x.UserId == User.GetUserId())
            .OrderBy(x => x.Name)
            .ToListAsync();
        return Ok(goals.Select(x => x.ToDto()));
    }

    [HttpPost]
    public async Task<ActionResult<GoalDto>> Create(UpsertGoalRequest request)
    {
        var userId = User.GetUserId();
        if (request.TargetAmount <= 0) return BadRequest(new { message = "Target amount must be greater than zero." });
        if (request.AccountId.HasValue && !await _db.Accounts.AnyAsync(x => x.Id == request.AccountId && x.UserId == userId))
        {
            return BadRequest(new { message = "Choose a valid account." });
        }

        var goal = new Goal
        {
            UserId = userId,
            Name = request.Name.Trim(),
            TargetAmount = request.TargetAmount,
            CurrentAmount = Math.Max(0, request.CurrentAmount),
            TargetDate = request.TargetDate?.Date,
            Color = string.IsNullOrWhiteSpace(request.Color) ? "#A78BFA" : request.Color,
            AccountId = request.AccountId
        };
        _db.Goals.Add(goal);
        await _db.SaveChangesAsync();
        await _db.Entry(goal).Reference(x => x.Account).LoadAsync();
        return Ok(goal.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<GoalDto>> Update(Guid id, UpsertGoalRequest request)
    {
        var goal = await _db.Goals.Include(x => x.Account).FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (goal is null) return NotFound();
        goal.Name = request.Name.Trim();
        goal.TargetAmount = request.TargetAmount;
        goal.CurrentAmount = Math.Max(0, request.CurrentAmount);
        goal.TargetDate = request.TargetDate?.Date;
        goal.Color = string.IsNullOrWhiteSpace(request.Color) ? goal.Color : request.Color;
        goal.AccountId = request.AccountId;
        await _db.SaveChangesAsync();
        await _db.Entry(goal).Reference(x => x.Account).LoadAsync();
        return Ok(goal.ToDto());
    }

    [HttpPost("{id:guid}/contribute")]
    public async Task<ActionResult<GoalDto>> Contribute(Guid id, ContributeGoalRequest request)
    {
        var goal = await _db.Goals.Include(x => x.Account).FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (goal is null) return NotFound();
        if (request.Amount == 0) return BadRequest(new { message = "Enter an amount to add or withdraw." });
        goal.CurrentAmount = Math.Max(0, goal.CurrentAmount + request.Amount);
        await _db.SaveChangesAsync();
        return Ok(goal.ToDto());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var goal = await _db.Goals.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (goal is null) return NotFound();
        _db.Goals.Remove(goal);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
