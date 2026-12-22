using Microsoft.EntityFrameworkCore;
using Spendumi.Api.Models;

namespace Spendumi.Api.Data;

public class SpendumiDbContext : DbContext
{
    public SpendumiDbContext(DbContextOptions<SpendumiDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Budget> Budgets => Set<Budget>();
    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<RecurringItem> RecurringItems => Set<RecurringItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(x => x.Email).IsUnique();
            entity.Property(x => x.Email).HasMaxLength(256);
            entity.Property(x => x.FullName).HasMaxLength(120);
            entity.Property(x => x.Currency).HasMaxLength(8);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.HasIndex(x => x.TokenHash);
            entity.HasOne(x => x.User).WithMany(x => x.RefreshTokens).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Account>(entity =>
        {
            entity.Property(x => x.Name).HasMaxLength(80);
            entity.Property(x => x.Type).HasMaxLength(32);
            entity.Property(x => x.Institution).HasMaxLength(80);
            entity.Property(x => x.Color).HasMaxLength(16);
            entity.Property(x => x.Balance).HasPrecision(18, 2);
            entity.HasOne(x => x.User).WithMany(x => x.Accounts).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Category>(entity =>
        {
            entity.Property(x => x.Name).HasMaxLength(80);
            entity.Property(x => x.Kind).HasMaxLength(16);
            entity.Property(x => x.GroupName).HasMaxLength(40);
            entity.Property(x => x.Color).HasMaxLength(16);
            entity.Property(x => x.Icon).HasMaxLength(40);
            entity.HasOne(x => x.User).WithMany(x => x.Categories).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.Property(x => x.Type).HasMaxLength(16);
            entity.Property(x => x.Payee).HasMaxLength(120);
            entity.Property(x => x.Notes).HasMaxLength(400);
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.HasOne(x => x.User).WithMany(x => x.Transactions).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Account).WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.TransferAccount).WithMany().HasForeignKey(x => x.TransferAccountId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(x => new { x.UserId, x.Date });
        });

        modelBuilder.Entity<Budget>(entity =>
        {
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.HasIndex(x => new { x.UserId, x.CategoryId, x.Year, x.Month }).IsUnique();
            entity.HasOne(x => x.User).WithMany(x => x.Budgets).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Goal>(entity =>
        {
            entity.Property(x => x.Name).HasMaxLength(80);
            entity.Property(x => x.Color).HasMaxLength(16);
            entity.Property(x => x.TargetAmount).HasPrecision(18, 2);
            entity.Property(x => x.CurrentAmount).HasPrecision(18, 2);
            entity.HasOne(x => x.User).WithMany(x => x.Goals).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Account).WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<RecurringItem>(entity =>
        {
            entity.Property(x => x.Name).HasMaxLength(80);
            entity.Property(x => x.Type).HasMaxLength(16);
            entity.Property(x => x.Frequency).HasMaxLength(16);
            entity.Property(x => x.Amount).HasPrecision(18, 2);
            entity.HasOne(x => x.User).WithMany(x => x.RecurringItems).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
            entity.HasOne(x => x.Account).WithMany().HasForeignKey(x => x.AccountId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
