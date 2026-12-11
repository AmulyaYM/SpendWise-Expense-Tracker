
package com.expensetracker.repository;

import com.expensetracker.entity.Budget;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository
        extends JpaRepository<Budget, Long> {

    List<Budget> findByMonthAndUser_Email(
            String month,
            String email
    );

    Optional<Budget> findByIdAndUser_Email(
            Long id,
            String email
    );

    boolean existsByCategoryAndMonthAndUser_Email(
            String category,
            String month,
            String email
    );

    boolean existsByCategoryAndMonthAndUser_EmailAndIdNot(
            String category,
            String month,
            String email,
            Long id
    );
}
