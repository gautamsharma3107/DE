-- DE Study Hub practice database
-- Works in SQLite (sqliteonline.com, DB Browser for SQLite, python's sqlite3),
-- and with tiny changes in PostgreSQL, SQL Server and the Microsoft Fabric Warehouse.
-- Paste the whole file into your SQL tool and run it once.

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;

CREATE TABLE departments (
    dept_id     INTEGER PRIMARY KEY,
    dept_name   VARCHAR(50) NOT NULL,
    location    VARCHAR(50)
);

CREATE TABLE employees (
    emp_id      INTEGER PRIMARY KEY,
    first_name  VARCHAR(50) NOT NULL,
    last_name   VARCHAR(50) NOT NULL,
    email       VARCHAR(100),
    dept_id     INTEGER REFERENCES departments(dept_id),
    manager_id  INTEGER REFERENCES employees(emp_id),
    salary      DECIMAL(10, 2),
    hire_date   DATE
);

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    city        VARCHAR(50),
    segment     VARCHAR(20),          -- 'Consumer', 'Corporate', 'Small Business'
    signup_date DATE
);

CREATE TABLE products (
    product_id  INTEGER PRIMARY KEY,
    product_name VARCHAR(100) NOT NULL,
    category    VARCHAR(50),
    unit_price  DECIMAL(10, 2)
);

CREATE TABLE orders (
    order_id    INTEGER PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(customer_id),
    order_date  DATE,
    status      VARCHAR(20)           -- 'delivered', 'shipped', 'cancelled', 'pending'
);

CREATE TABLE order_items (
    order_id    INTEGER REFERENCES orders(order_id),
    product_id  INTEGER REFERENCES products(product_id),
    quantity    INTEGER,
    PRIMARY KEY (order_id, product_id)
);

INSERT INTO departments VALUES
 (1, 'Engineering', 'Bengaluru'),
 (2, 'Data',        'Pune'),
 (3, 'Sales',       'Mumbai'),
 (4, 'HR',          'Delhi'),
 (5, 'Marketing',   NULL);           -- a department with no employees

INSERT INTO employees VALUES
 (1,  'Priya',  'Nair',    'priya@corp.in',  1, NULL, 250000, '2015-03-01'),
 (2,  'Rahul',  'Verma',   'rahul@corp.in',  1, 1,    150000, '2018-07-15'),
 (3,  'Asha',   'Iyer',    'asha@corp.in',   2, 1,    170000, '2017-01-10'),
 (4,  'Vikram', 'Singh',   NULL,             2, 3,    120000, '2020-11-23'),
 (5,  'Meena',  'Pillai',  'meena@corp.in',  2, 3,    120000, '2021-06-01'),
 (6,  'Arjun',  'Mehta',   'arjun@corp.in',  3, 1,    110000, '2019-09-30'),
 (7,  'Kavya',  'Reddy',   'kavya@corp.in',  3, 6,     75000, '2022-02-14'),
 (8,  'Rohan',  'Das',     'rohan@corp.in',  3, 6,     80000, '2023-04-03'),
 (9,  'Neha',   'Kapoor',  'neha@corp.in',   4, 1,     90000, '2016-12-12'),
 (10, 'Gautam', 'Sharma',  'gautam@corp.in', NULL, 3,  95000, '2024-01-08');  -- no department yet

INSERT INTO customers VALUES
 (1, 'Anil Traders',      'Mumbai',    'Corporate',      '2023-01-05'),
 (2, 'Sunita Kumar',      'Delhi',     'Consumer',       '2023-02-11'),
 (3, 'Bright Solutions',  'Bengaluru', 'Small Business', '2023-03-20'),
 (4, 'Farhan Ali',        'Hyderabad', 'Consumer',       '2023-05-02'),
 (5, 'Green Leaf Pvt Ltd','Pune',      'Corporate',      '2023-06-18'),
 (6, 'Lakshmi Rao',       'Chennai',   'Consumer',       '2023-08-09'),
 (7, 'Om Electronics',    'Delhi',     'Small Business', '2023-10-25'),
 (8, 'Zara Khan',         NULL,        'Consumer',       '2024-01-15');   -- never ordered

INSERT INTO products VALUES
 (1, 'Laptop',     'Electronics', 55000),
 (2, 'Monitor',    'Electronics', 12000),
 (3, 'Keyboard',   'Accessories',  1500),
 (4, 'Mouse',      'Accessories',   700),
 (5, 'Desk Chair', 'Furniture',    8500),
 (6, 'Webcam',     'Electronics',  3200);   -- never sold

INSERT INTO orders VALUES
 (101, 1, '2024-01-03', 'delivered'),
 (102, 2, '2024-01-09', 'delivered'),
 (103, 1, '2024-01-17', 'delivered'),
 (104, 3, '2024-02-02', 'cancelled'),
 (105, 4, '2024-02-14', 'delivered'),
 (106, 5, '2024-02-20', 'shipped'),
 (107, 2, '2024-03-01', 'delivered'),
 (108, 6, '2024-03-05', 'pending'),
 (109, 7, '2024-03-11', 'delivered'),
 (110, 1, '2024-03-28', 'shipped'),
 (111, 5, '2024-04-02', 'delivered'),
 (112, 3, '2024-04-15', 'delivered');

INSERT INTO order_items VALUES
 (101, 1, 2), (101, 4, 2),
 (102, 3, 1),
 (103, 2, 3), (103, 3, 3),
 (104, 1, 1),
 (105, 5, 1), (105, 4, 1),
 (106, 1, 5), (106, 2, 5),
 (107, 4, 2),
 (108, 5, 2),
 (109, 2, 1), (109, 3, 2),
 (110, 1, 1),
 (111, 5, 4), (111, 3, 4),
 (112, 2, 2);
