const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")
const accountController = require("../controllers/account.controller")


const router = express.Router()



/**
 * - POST /api/accounts/
 * - Create a new account
 * - Protected Route
 */
router.post("/", authMiddleware.authMiddleware, accountController.createAccountController)


/**
 * - GET /api/accounts/
 * - Get all accounts of the logged-in user
 * - Protected Route
 */
router.get("/", authMiddleware.authMiddleware, accountController.getUserAccountsController)

/**
 * Get Account Balance
 */
router.get(
    "/balance/:accountId",
    authMiddleware.authMiddleware,
    accountController.getAccountBalanceController
);

/**
 * Deposit Money
 */
router.post("/deposit",authMiddleware.authMiddleware,accountController.depositController
);

/**
 * Withdraw Money
 */
router.post("/withdraw", authMiddleware.authMiddleware,accountController.withdrawController
);


module.exports = router