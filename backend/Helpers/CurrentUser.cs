using System.Security.Claims;

namespace Spendumi.Api.Helpers;

public static class CurrentUser
{
    public static Guid GetUserId(this ClaimsPrincipal user)
    {
        var value = user.FindFirstValue(ClaimTypes.NameIdentifier) ?? user.FindFirstValue("sub");
        if (Guid.TryParse(value, out var id))
        {
            return id;
        }

        throw new UnauthorizedAccessException("The current session is invalid.");
    }
}
