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
[Route("api/categories")]
public class CategoriesController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public CategoriesController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> List()
    {
        var items = await _db.Categories.Where(x => x.UserId == User.GetUserId())
            .OrderBy(x => x.Kind).ThenBy(x => x.GroupName).ThenBy(x => x.Name)
            .ToListAsync();
        return Ok(items.Select(x => x.ToDto()));
    }

    [HttpPost]
    public async Task<ActionResult<CategoryDto>> Create(UpsertCategoryRequest request)
    {
        var category = new Category
        {
            UserId = User.GetUserId(),
            Name = request.Name.Trim(),
            Kind = request.Kind is "Income" ? "Income" : "Expense",
            GroupName = string.IsNullOrWhiteSpace(request.GroupName) ? "Everyday" : request.GroupName.Trim(),
            Color = string.IsNullOrWhiteSpace(request.Color) ? "#38BDF8" : request.Color,
            Icon = string.IsNullOrWhiteSpace(request.Icon) ? "circle" : request.Icon
        };
        _db.Categories.Add(category);
        await _db.SaveChangesAsync();
        return Ok(category.ToDto());
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CategoryDto>> Update(Guid id, UpsertCategoryRequest request)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (category is null) return NotFound();
        category.Name = request.Name.Trim();
        category.Kind = request.Kind is "Income" ? "Income" : "Expense";
        category.GroupName = string.IsNullOrWhiteSpace(request.GroupName) ? category.GroupName : request.GroupName.Trim();
        category.Color = string.IsNullOrWhiteSpace(request.Color) ? category.Color : request.Color;
        category.Icon = string.IsNullOrWhiteSpace(request.Icon) ? category.Icon : request.Icon;
        await _db.SaveChangesAsync();
        return Ok(category.ToDto());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (category is null) return NotFound();
        if (category.IsSystem) return BadRequest(new { message = "Built-in categories can be renamed, not deleted." });

        var inUse = await _db.Transactions.AnyAsync(x => x.CategoryId == id) || await _db.Budgets.AnyAsync(x => x.CategoryId == id);
        if (inUse) return BadRequest(new { message = "This category is used by transactions or budgets." });

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
