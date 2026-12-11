
package com.expensetracker.controller;

import com.expensetracker.entity.Transaction;
import com.expensetracker.entity.User;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "http://localhost:5173")
public class TransactionController {

    private final TransactionRepository repository;
    private final UserRepository userRepository;

    public TransactionController(
            TransactionRepository repository,
            UserRepository userRepository) {

        this.repository = repository;
        this.userRepository = userRepository;
    }

    // Get only the logged-in user's transactions
    @GetMapping
    public List<Transaction> getAllTransactions(
            @AuthenticationPrincipal String email) {

        return repository.findAllByUser_Email(email);
    }

    // Add a transaction for the logged-in user
    @PostMapping
    public Transaction addTransaction(
            @RequestBody Transaction transaction,
            @AuthenticationPrincipal String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found"));

        transaction.setId(null);
        transaction.setUser(user);

        return repository.save(transaction);
    }

    // Update only the logged-in user's transaction
    @PutMapping("/{id}")
    public Transaction updateTransaction(
            @PathVariable Long id,
            @RequestBody Transaction updatedTransaction,
            @AuthenticationPrincipal String email) {

        Transaction existing = repository
                .findByIdAndUser_Email(id, email)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found"));

        existing.setTitle(updatedTransaction.getTitle());
        existing.setAmount(updatedTransaction.getAmount());
        existing.setType(updatedTransaction.getType());
        existing.setCategory(updatedTransaction.getCategory());
        existing.setTransactionDate(
                updatedTransaction.getTransactionDate());
        existing.setDescription(updatedTransaction.getDescription());

        return repository.save(existing);
    }

    // Delete only the logged-in user's transaction
    @DeleteMapping("/{id}")
    public String deleteTransaction(
            @PathVariable Long id,
            @AuthenticationPrincipal String email) {

        Transaction existing = repository
                .findByIdAndUser_Email(id, email)
                .orElseThrow(() ->
                        new RuntimeException("Transaction not found"));

        repository.delete(existing);

        return "Transaction deleted successfully";
    }
}
