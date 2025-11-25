package com.hrms.config;

import com.hrms.model.Department;
import com.hrms.model.Employee;
import com.hrms.repository.DepartmentRepository;
import com.hrms.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Override
    public void run(String... args) throws Exception {
        if (employeeRepository.count() == 0) {
            seedData();
        }
    }

    private void seedData() {
        // Create Departments
        Department hr = new Department(); hr.setName("Human Resources"); hr.setDescription("HR Dept");
        Department it = new Department(); it.setName("IT"); it.setDescription("Information Technology");
        Department sales = new Department(); sales.setName("Sales"); sales.setDescription("Sales Dept");
        Department finance = new Department(); finance.setName("Finance"); finance.setDescription("Finance Dept");
        
        departmentRepository.saveAll(Arrays.asList(hr, it, sales, finance));

        // Create CEO (Root)
        Employee ceo = createEmployee("Alice", "Johnson", "alice@company.com", "CEO", null, null);
        employeeRepository.save(ceo);

        // Create Heads
        Employee headHR = createEmployee("Bob", "Smith", "bob@company.com", "Head of HR", hr, ceo);
        Employee headIT = createEmployee("Charlie", "Brown", "charlie@company.com", "Head of IT", it, ceo);
        Employee headSales = createEmployee("Diana", "Prince", "diana@company.com", "Head of Sales", sales, ceo);
        Employee headFinance = createEmployee("Evan", "Wright", "evan@company.com", "Head of Finance", finance, ceo);
        
        employeeRepository.saveAll(Arrays.asList(headHR, headIT, headSales, headFinance));

        // HR Team
        Employee hr1 = createEmployee("Fiona", "Green", "fiona@company.com", "HR Manager", hr, headHR);
        Employee hr2 = createEmployee("George", "White", "george@company.com", "Recruiter", hr, headHR);
        
        // IT Team
        Employee it1 = createEmployee("Hannah", "Black", "hannah@company.com", "Senior Dev", it, headIT);
        Employee it2 = createEmployee("Ian", "Grey", "ian@company.com", "DevOps", it, headIT);
        Employee it3 = createEmployee("Jack", "Blue", "jack@company.com", "Junior Dev", it, it1); // Reports to Senior Dev
        Employee it4 = createEmployee("Kelly", "Red", "kelly@company.com", "QA Engineer", it, headIT);

        // Sales Team
        Employee sales1 = createEmployee("Liam", "Gold", "liam@company.com", "Sales Manager", sales, headSales);
        Employee sales2 = createEmployee("Mia", "Silver", "mia@company.com", "Sales Rep", sales, sales1);
        Employee sales3 = createEmployee("Noah", "Bronze", "noah@company.com", "Sales Rep", sales, sales1);
        Employee sales4 = createEmployee("Olivia", "Copper", "olivia@company.com", "Sales Rep", sales, sales1);

        // Finance Team
        Employee fin1 = createEmployee("Peter", "Stone", "peter@company.com", "Accountant", finance, headFinance);
        Employee fin2 = createEmployee("Quinn", "Wood", "quinn@company.com", "Analyst", finance, headFinance);

        // More Employees
        Employee emp1 = createEmployee("Rachel", "Steel", "rachel@company.com", "Intern", it, it3);
        Employee emp2 = createEmployee("Sam", "Iron", "sam@company.com", "Intern", sales, sales2);
        Employee emp3 = createEmployee("Tina", "Rock", "tina@company.com", "Office Admin", hr, hr1);

        employeeRepository.saveAll(Arrays.asList(hr1, hr2, it1, it2, it3, it4, sales1, sales2, sales3, sales4, fin1, fin2, emp1, emp2, emp3));
        
        System.out.println("Database seeded with 20 employees.");
    }

    private Employee createEmployee(String first, String last, String email, String title, Department dept, Employee manager) {
        Employee e = new Employee();
        e.setFirstName(first);
        e.setLastName(last);
        e.setEmail(email);
        e.setJobTitle(title);
        e.setDepartment(dept);
        e.setManager(manager);
        e.setStatus("ACTIVE");
        e.setDateOfJoining(LocalDate.now().minusMonths(1));
        return e;
    }
}
