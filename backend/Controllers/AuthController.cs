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
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly SpendumiDbContext _db;
    private readonly TokenService _tokens;
    private readonly SeedService _seed;

    public AuthController(SpendumiDbContext db, TokenService tokens, SeedService seed)
    {
        _db = db;
        _tokens = tokens;
        _seed = seed;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(request.FullName) || string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new { message = "Name, email, and password are required." });
        }

        if (request.Password.Length < 8)
        {
            return BadRequest(new { message = "Password must be at least 8 characters." });
        }

        if (await _db.Users.AnyAsync(x => x.Email == email))
        {
            return Conflict(new { message = "An account with this email already exists." });
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Currency = string.IsNullOrWhiteSpace(request.Currency) ? "USD" : request.Currency.Trim().ToUpperInvariant()
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        await _seed.SeedNewUserAsync(user);

        return Ok(await IssueTokensAsync(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "Email or password is incorrect." });
        }

        return Ok(await IssueTokensAsync(user));
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh(RefreshRequest request)
    {
        var hash = _tokens.HashToken(request.RefreshToken);
        var stored = await _db.RefreshTokens.Include(x => x.User)
            .FirstOrDefaultAsync(x => x.TokenHash == hash);

        if (stored is null || stored.RevokedAt is not null || stored.ExpiresAt < DateTime.UtcNow)
        {
            return Unauthorized(new { message = "Refresh token is invalid." });
        }

        stored.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok(await IssueTokensAsync(stored.User));
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(RefreshRequest request)
    {
        var hash = _tokens.HashToken(request.RefreshToken);
        var stored = await _db.RefreshTokens.FirstOrDefaultAsync(x => x.TokenHash == hash && x.UserId == User.GetUserId());
        if (stored is not null)
        {
            stored.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
        }

        return NoContent();
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _db.Users.FindAsync(User.GetUserId());
        return user is null ? Unauthorized() : Ok(user.ToDto());
    }

    private async Task<AuthResponse> IssueTokensAsync(User user)
    {
        var refresh = _tokens.CreateRefreshToken();
        _db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = _tokens.HashToken(refresh),
            ExpiresAt = DateTime.UtcNow.AddDays(_tokens.RefreshTokenDays)
        });
        await _db.SaveChangesAsync();
        return new AuthResponse(_tokens.CreateAccessToken(user), refresh, user.ToDto());
    }
}
