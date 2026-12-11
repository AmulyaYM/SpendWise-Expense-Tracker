
package com.expensetracker.controller;

import com.expensetracker.entity.Budget;
import com.expensetracker.entity.User;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.UserRepository;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@CrossOrigin(origins = "http://localhost:5173")
public class BudgetController {

    private final BudgetRepository repository;
    private final UserRepository userRepository;

    public BudgetController(
            BudgetRepository repository,
            UserRepository userRepository) {

        this.repository = repository;
        this.userRepository = userRepository;
    }

    // GET only the logged-in user's budgets
    @GetMapping
    public List<Budget> getBudgets(
            @RequestParam String month,
            @AuthenticationPrincipal String email) {

        return repository.findByMonthAndUser_Email(month, email);
    }

    // ADD budget for the logged-in user
    @PostMapping
    public Budget addBudget(
            @RequestBody Budget budget,
            @AuthenticationPrincipal String email) {

        validateBudget(budget);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RuntimeException("User not found."));

        if (repository.existsByCategoryAndMonthAndUser_Email(
                budget.getCategory(),
                budget.getMonth(),
                email)) {

            throw new IllegalArgumentException(
                    "A budget already exists for this category and month."
            );
        }

        budget.setId(null);
        budget.setUser(user);

        return repository.save(budget);
    }

    // UPDATE only the logged-in user's budget
    @PutMapping("/{id}")
    public Budget updateBudget(
            @PathVariable Long id,
            @RequestBody Budget updatedBudget,
            @AuthenticationPrincipal String email) {

        validateBudget(updatedBudget);

        Budget existing = repository
                .findByIdAndUser_Email(id, email)
                .orElseThrow(() ->
                        new RuntimeException("Budget not found."));

        if (repository.existsByCategoryAndMonthAndUser_EmailAndIdNot(
                updatedBudget.getCategory(),
                updatedBudget.getMonth(),
                email,
                id)) {

            throw new IllegalArgumentException(
                    "A budget already exists for this category and month."
            );
        }

        existing.setCategory(updatedBudget.getCategory());
        existing.setMonthlyLimit(updatedBudget.getMonthlyLimit());
        existing.setMonth(updatedBudget.getMonth());

        return repository.save(existing);
    }

    // DELETE only the logged-in user's budget
    @DeleteMapping("/{id}")
    public String deleteBudget(
            @PathVariable Long id,
            @AuthenticationPrincipal String email) {

        Budget existing = repository
                .findByIdAndUser_Email(id, email)
                .orElseThrow(() ->
                        new RuntimeException("Budget not found."));

        repository.delete(existing);

        return "Budget deleted successfully.";
    }

    private void validateBudget(Budget budget) {

        if (budget.getCategory() == null ||
                budget.getCategory().isBlank()) {

            throw new IllegalArgumentException(
                    "Category is required."
            );
        }

        if (budget.getMonth() == null ||
                !budget.getMonth().matches(
                        "\\d{4}-(0[1-9]|1[0-2])")) {

            throw new IllegalArgumentException(
                    "Month must be in YYYY-MM format."
            );
        }

        if (budget.getMonthlyLimit() == null ||
                budget.getMonthlyLimit().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Monthly limit must be greater than zero."
            );
        }
    }
}
