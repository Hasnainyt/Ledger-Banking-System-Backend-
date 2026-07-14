const accountModel = require("../models/account.model");
const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const mongoose = require("mongoose");

async function createAccountController(req, res) {
    const user = req.user;

    const account = await accountModel.create({
        user: user._id
    });

    res.status(201).json({
        account
    });
}

async function getUserAccountsController(req, res) {
    const accounts = await accountModel.find({
        user: req.user._id
    });

    res.status(200).json({
        accounts
    });
}

async function getAccountBalanceController(req, res) {
    const { accountId } = req.params;

    const account = await accountModel.findOne({
        _id: accountId,
        user: req.user._id
    });

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        });
    }

    const balance = await account.getBalance();

    res.status(200).json({
        accountId: account._id,
        balance
    });
}

async function depositController(req, res) {
    const { accountId, amount, idempotencyKey } = req.body;

    if (!accountId || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "accountId, amount and idempotencyKey are required"
        });
    }

    if (amount <= 0) {
        return res.status(400).json({
            message: "Amount must be greater than 0"
        });
    }

    const account = await accountModel.findOne({
        _id: accountId,
        user: req.user._id
    });

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        });
    }

    if (account.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Account is not active"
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

    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const transaction = (
            await transactionModel.create([{
                type: "DEPOSIT",
                toAccount: account._id,
                amount,
                idempotencyKey,
                status: "COMPLETED"
            }], { session })
        )[0];

        await ledgerModel.create([{
            account: account._id,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], { session });

        await session.commitTransaction();

        return res.status(201).json({
            message: "Deposit successful",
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

async function withdrawController(req, res) {
    const { accountId, amount, idempotencyKey } = req.body;

    if (!accountId || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "accountId, amount and idempotencyKey are required"
        });
    }

    if (amount <= 0) {
        return res.status(400).json({
            message: "Amount must be greater than 0"
        });
    }

    const account = await accountModel.findOne({
        _id: accountId,
        user: req.user._id
    });

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        });
    }

    if (account.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Account is not active"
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

    const balance = await account.getBalance();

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
                type: "WITHDRAW",
                fromAccount: account._id,
                amount,
                idempotencyKey,
                status: "COMPLETED"
            }], { session })
        )[0];

        await ledgerModel.create([{
            account: account._id,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], { session });

        await session.commitTransaction();

        return res.status(201).json({
            message: "Withdrawal successful",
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
    createAccountController,
    getUserAccountsController,
    getAccountBalanceController,
    depositController,
    withdrawController
};