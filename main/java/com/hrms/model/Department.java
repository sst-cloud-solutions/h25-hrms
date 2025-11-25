package com.hrms.model;

import jakarta.persistence.*;
import lombok.Data;
import java.util.List;

@Data
@Entity
@Table(name = "departments")
public class Department {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    private String description;

    // One department can have many employees
    // mappedBy refers to the field in Employee class
    // @OneToMany(mappedBy = "department")
    // private List<Employee> employees;
}
