using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Spendumi.Api.Data;
using Spendumi.Api.DTOs;
using Spendumi.Api.Helpers;

namespace Spendumi.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private readonly SpendumiDbContext _db;

    public ProfileController(SpendumiDbContext db)
    {
        _db = db;
    }

    [HttpPut]
    public async Task<ActionResult<UserDto>> Update(UpdateProfileRequest request)
    {
        var user = await _db.Users.FindAsync(User.GetUserId());
        if (user is null) return Unauthorized();
        if (string.IsNullOrWhiteSpace(request.FullName)) return BadRequest(new { message = "Name is required." });

        user.FullName = request.FullName.Trim();
        user.Currency = string.IsNullOrWhiteSpace(request.Currency) ? user.Currency : request.Currency.Trim().ToUpperInvariant();
        await _db.SaveChangesAsync();
        return Ok(user.ToDto());
    }
}
