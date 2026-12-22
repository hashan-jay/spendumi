using Spendumi.Api.Models;

namespace Spendumi.Api.Services;

public class LedgerService
{
    public void Apply(Transaction transaction, Account account, Account? transferAccount)
    {
        ApplyInternal(transaction, account, transferAccount, reverse: false);
    }

    public void Reverse(Transaction transaction, Account account, Account? transferAccount)
    {
        ApplyInternal(transaction, account, transferAccount, reverse: true);
    }

    private static void ApplyInternal(Transaction transaction, Account account, Account? transferAccount, bool reverse)
    {
        var sign = reverse ? -1 : 1;
        var amount = transaction.Amount * sign;

        switch (transaction.Type)
        {
            case "Income":
                account.Balance += account.IsLiability ? -amount : amount;
                break;
            case "Expense":
                account.Balance += account.IsLiability ? amount : -amount;
                break;
            case "Transfer":
                if (transferAccount is null)
                {
                    throw new InvalidOperationException("A transfer needs a destination account.");
                }

                account.Balance += account.IsLiability ? amount : -amount;
                transferAccount.Balance += transferAccount.IsLiability ? -amount : amount;
                break;
            default:
                throw new InvalidOperationException("Unsupported transaction type.");
        }
    }
}
