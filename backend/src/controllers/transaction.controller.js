const transactionModel = require("../models/transaction.model")
const ledgerModel = require("../models/ledger.model")
const accountModel = require("../models/account.model")
const mongoose = require("mongoose")

/**
 * - Create a new transaction
 * THE 10-STEP TRANSFER FLOW:
     * 1. Validate request
     * 2. Validate idempotency key
     * 3. Check account status
     * 4. Derive sender balance from ledger
     * 5. Create transaction (PENDING)
     * 6. Create DEBIT ledger entry
     * 7. Create CREDIT ledger entry
     * 8. Mark transaction COMPLETED
     * 9. Commit MongoDB session
     
 */

async function createTransaction(req, res) {

    const { type,fromAccount, toAccount, amount, idempotencyKey } = req.body;

    // Validate request
   if (!type || !amount || !idempotencyKey) {
    return res.status(400).json({
        message: "type, amount and idempotencyKey are required"
    });
   }

  if (type === "TRANSFER") {
    if (!fromAccount || !toAccount) {
        return res.status(400).json({
            message: "fromAccount and toAccount are required"
        });
    }
   } else if (type === "DEPOSIT") {
    if (!toAccount) {
        return res.status(400).json({
            message: "toAccount is required"
        });
    }
   } else if (type === "WITHDRAW") {
    if (!fromAccount) {
        return res.status(400).json({
            message: "fromAccount is required"
        });
    }
   }
    if (amount <= 0) {
        return res.status(400).json({
            message: "Amount must be greater than 0"
        });
    }

    if (fromAccount === toAccount) {
        return res.status(400).json({
            message: "Cannot transfer to the same account"
        });
    }

    // Logged-in user must own the sender account
    const fromUserAccount = await accountModel.findOne({
        _id: fromAccount,
        user: req.user._id
    });

    // Receiver account only needs to exist
    const toUserAccount = await accountModel.findById(toAccount);

    if (!fromUserAccount || !toUserAccount) {
        return res.status(404).json({
            message: "Invalid account"
        });
    }

    if (
        fromUserAccount.status !== "ACTIVE" ||
        toUserAccount.status !== "ACTIVE"
    ) {
        return res.status(400).json({
            message: "Account is not ACTIVE"
        });
    }

    const existingTransaction = await transactionModel.findOne({
        idempotencyKey
    });

    if (existingTransaction) {
        return res.status(409).json({
            message: "Transaction already exists",
            transaction: existingTransaction
        });
    }

    const balance = await fromUserAccount.getBalance();

    if (balance < amount) {
        return res.status(400).json({
            message: "Insufficient balance"
        });
    }

    const session = await mongoose.startSession();

    try {

        session.startTransaction();

        const transaction = (
            await transactionModel.create([{
                type: "TRANSFER",
                fromAccount,
                toAccount,
                amount,
                idempotencyKey,
                status: "PENDING"
            }], { session })
        )[0];

        await ledgerModel.create([{
            account: fromAccount,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], { session });

        await ledgerModel.create([{
            account: toAccount,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], { session });

        transaction.status = "COMPLETED";
        await transaction.save({ session });

        await session.commitTransaction();

        return res.status(201).json({
            message: "Transaction completed successfully",
            transaction
        });

    } catch (err) {

        await session.abortTransaction();

        return res.status(500).json({
            message: err.message
        });

    } finally {

        session.endSession();

    }
}
module.exports = {
    createTransaction
    
}
