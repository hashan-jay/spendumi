using Spendumi.Api.Data;
using Spendumi.Api.Models;

namespace Spendumi.Api.Services;

public class SeedService
{
    private readonly SpendumiDbContext _db;

    public SeedService(SpendumiDbContext db)
    {
        _db = db;
    }

    public async Task SeedNewUserAsync(User user)
    {
        var categories = new (string Name, string Kind, string Group, string Color, string Icon)[]
        {
            ("Salary", "Income", "Income", "#34D399", "wallet"),
            ("Freelance", "Income", "Income", "#2DD4BF", "briefcase"),
            ("Investments", "Income", "Income", "#22D3EE", "trending-up"),
            ("Gifts", "Income", "Income", "#A78BFA", "gift"),
            ("Other income", "Income", "Income", "#94A3B8", "plus"),
            ("Rent", "Expense", "Housing", "#F97316", "home"),
            ("Utilities", "Expense", "Housing", "#FB7185", "zap"),
            ("Internet", "Expense", "Housing", "#38BDF8", "wifi"),
            ("Groceries", "Expense", "Food", "#4ADE80", "shopping-cart"),
            ("Dining out", "Expense", "Food", "#FBBF24", "utensils"),
            ("Fuel", "Expense", "Transport", "#F59E0B", "fuel"),
            ("Transit", "Expense", "Transport", "#60A5FA", "bus"),
            ("Shopping", "Expense", "Lifestyle", "#E879F9", "bag"),
            ("Entertainment", "Expense", "Lifestyle", "#C084FC", "film"),
            ("Subscriptions", "Expense", "Lifestyle", "#818CF8", "repeat"),
            ("Medical", "Expense", "Health", "#F43F5E", "heart"),
            ("Fitness", "Expense", "Health", "#14B8A6", "activity"),
            ("Education", "Expense", "Personal", "#38BDF8", "book"),
            ("Personal care", "Expense", "Personal", "#F472B6", "sparkles"),
            ("Insurance", "Expense", "Finance", "#64748B", "shield"),
            ("Fees", "Expense", "Finance", "#94A3B8", "receipt"),
            ("Miscellaneous", "Expense", "Other", "#64748B", "circle")
        };

        foreach (var item in categories)
        {
            _db.Categories.Add(new Category
            {
                UserId = user.Id,
                Name = item.Name,
                Kind = item.Kind,
                GroupName = item.Group,
                Color = item.Color,
                Icon = item.Icon,
                IsSystem = true
            });
        }

        _db.Accounts.AddRange(
            new Account
            {
                UserId = user.Id,
                Name = "Everyday Checking",
                Type = "Checking",
                Balance = 0,
                Institution = "Primary bank",
                Color = "#14B8A6"
            },
            new Account
            {
                UserId = user.Id,
                Name = "Cash Wallet",
                Type = "Cash",
                Balance = 0,
                Institution = "Cash",
                Color = "#F59E0B"
            });

        await _db.SaveChangesAsync();
    }
}
