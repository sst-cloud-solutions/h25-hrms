package com.hrms.service;

import com.hrms.model.ExpenseClaim;
import com.hrms.repository.ExpenseClaimRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ExpenseClaimService {

    @Autowired
    private ExpenseClaimRepository expenseClaimRepository;

    public List<ExpenseClaim> getAllClaims() {
        return expenseClaimRepository.findAll();
    }

    public Optional<ExpenseClaim> getClaimById(Long id) {
        return expenseClaimRepository.findById(id);
    }

    public ExpenseClaim saveClaim(ExpenseClaim claim) {
        return expenseClaimRepository.save(claim);
    }
}
