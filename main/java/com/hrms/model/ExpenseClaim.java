package com.hrms.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "expense_claims")
public class ExpenseClaim {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "employee_id", nullable = false)
    private Employee employee;

    private String description;
    private BigDecimal amount;
    private LocalDate expenseDate;
    private LocalDate submissionDate;

    private String status; // PENDING, APPROVED, REJECTED, REIMBURSED
}
