package com.hrms.controller;

import com.hrms.model.ExpenseClaim;
import com.hrms.service.ExpenseClaimService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expenses")
@CrossOrigin(origins = "*")
public class ExpenseClaimController {

    @Autowired
    private ExpenseClaimService expenseClaimService;

    @GetMapping
    public List<ExpenseClaim> getAllClaims() {
        return expenseClaimService.getAllClaims();
    }

    @PostMapping
    public ExpenseClaim createClaim(@RequestBody ExpenseClaim claim) {
        return expenseClaimService.saveClaim(claim);
    }
    
    @PutMapping("/{id}/status")
    public ResponseEntity<ExpenseClaim> updateStatus(@PathVariable Long id, @RequestBody String status) {
        return expenseClaimService.getClaimById(id)
                .map(claim -> {
                    claim.setStatus(status);
                    return ResponseEntity.ok(expenseClaimService.saveClaim(claim));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
