export const SQL_TOPICS = [
  'SELECT',
  'WHERE',
  'ORDER BY',
  'GROUP BY',
  'HAVING',
  'JOINS',
  'Subqueries',
  'Aggregate Functions',
];

export const INITIAL_SQL_PROBLEMS = [
  {
    id: 'sql-1',
    title: 'Active High-Score Students',
    difficulty: 'Easy',
    topic: 'WHERE',
    description:
      'Write a SQL query to retrieve `student_name`, `department`, and `cgpa` of all students in the `Computer Science` department who have a `cgpa >= 8.5`, ordered by `cgpa` descending.',
    schema: [
      {
        tableName: 'students',
        columns: [
          { name: 'student_id', type: 'INT PK' },
          { name: 'student_name', type: 'VARCHAR(100)' },
          { name: 'department', type: 'VARCHAR(60)' },
          { name: 'cgpa', type: 'DECIMAL(3,2)' },
        ],
        sampleRows: [
          { student_id: 1, student_name: 'Aarav Sharma', department: 'Computer Science', cgpa: 9.1 },
          { student_id: 2, student_name: 'Meera Krishnan', department: 'Information Tech', cgpa: 8.9 },
          { student_id: 3, student_name: 'Rohan Verma', department: 'Computer Science', cgpa: 8.2 },
          { student_id: 4, student_name: 'Ananya Deshmukh', department: 'Computer Science', cgpa: 8.75 },
        ],
      },
    ],
    starterQuery: `SELECT student_name, department, cgpa\nFROM students\nWHERE department = 'Computer Science' AND cgpa >= 8.5\nORDER BY cgpa DESC;`,
    expectedColumns: ['student_name', 'department', 'cgpa'],
    expectedRows: [
      { student_name: 'Aarav Sharma', department: 'Computer Science', cgpa: 9.1 },
      { student_name: 'Ananya Deshmukh', department: 'Computer Science', cgpa: 8.75 },
    ],
    requiredClauses: ['SELECT', 'FROM', 'WHERE', 'ORDER BY'],
  },
  {
    id: 'sql-2',
    title: 'Department Average Salary',
    difficulty: 'Easy',
    topic: 'GROUP BY',
    description:
      'Find the average salary for each department from the `employees` table. Return `department` and `avg_salary` sorted alphabetically by department.',
    schema: [
      {
        tableName: 'employees',
        columns: [
          { name: 'emp_id', type: 'INT PK' },
          { name: 'emp_name', type: 'VARCHAR(100)' },
          { name: 'department', type: 'VARCHAR(60)' },
          { name: 'salary', type: 'INT' },
        ],
        sampleRows: [
          { emp_id: 101, emp_name: 'Vikram', department: 'Engineering', salary: 120000 },
          { emp_id: 102, emp_name: 'Neha', department: 'Engineering', salary: 140000 },
          { emp_id: 103, emp_name: 'Kabir', department: 'Product', salary: 110000 },
          { emp_id: 104, emp_name: 'Sara', department: 'Design', salary: 95000 },
        ],
      },
    ],
    starterQuery: `SELECT department, ROUND(AVG(salary), 0) AS avg_salary\nFROM employees\nGROUP BY department\nORDER BY department ASC;`,
    expectedColumns: ['department', 'avg_salary'],
    expectedRows: [
      { department: 'Design', avg_salary: 95000 },
      { department: 'Engineering', avg_salary: 130000 },
      { department: 'Product', avg_salary: 110000 },
    ],
    requiredClauses: ['SELECT', 'FROM', 'GROUP BY', 'AVG'],
  },
  {
    id: 'sql-3',
    title: 'Departments With Multiple Offers',
    difficulty: 'Medium',
    topic: 'HAVING',
    description:
      'Retrieve each `department` that has received at least 2 placement offers, along with `total_offers`, using `GROUP BY` and `HAVING`.',
    schema: [
      {
        tableName: 'placement_offers',
        columns: [
          { name: 'offer_id', type: 'INT PK' },
          { name: 'student_id', type: 'INT' },
          { name: 'department', type: 'VARCHAR(60)' },
          { name: 'package_lpa', type: 'DECIMAL(4,1)' },
        ],
        sampleRows: [
          { offer_id: 1, student_id: 11, department: 'CSE', package_lpa: 18.5 },
          { offer_id: 2, student_id: 12, department: 'CSE', package_lpa: 14.0 },
          { offer_id: 3, student_id: 13, department: 'ECE', package_lpa: 11.5 },
          { offer_id: 4, student_id: 14, department: 'IT', package_lpa: 16.0 },
          { offer_id: 5, student_id: 15, department: 'IT', package_lpa: 12.5 },
        ],
      },
    ],
    starterQuery: `SELECT department, COUNT(offer_id) AS total_offers\nFROM placement_offers\nGROUP BY department\nHAVING COUNT(offer_id) >= 2;`,
    expectedColumns: ['department', 'total_offers'],
    expectedRows: [
      { department: 'CSE', total_offers: 2 },
      { department: 'IT', total_offers: 2 },
    ],
    requiredClauses: ['SELECT', 'GROUP BY', 'HAVING', 'COUNT'],
  },
  {
    id: 'sql-4',
    title: 'Students & Their Interview Scores',
    difficulty: 'Medium',
    topic: 'JOINS',
    description:
      'Perform an `INNER JOIN` between `candidates` and `mock_interviews` to display `full_name`, `interview_type`, and `score` for candidates scoring above 75.',
    schema: [
      {
        tableName: 'candidates',
        columns: [
          { name: 'candidate_id', type: 'INT PK' },
          { name: 'full_name', type: 'VARCHAR(100)' },
        ],
        sampleRows: [
          { candidate_id: 1, full_name: 'Aarav Sharma' },
          { candidate_id: 2, full_name: 'Meera Krishnan' },
          { candidate_id: 3, full_name: 'Rohan Verma' },
        ],
      },
      {
        tableName: 'mock_interviews',
        columns: [
          { name: 'interview_id', type: 'INT PK' },
          { name: 'candidate_id', type: 'INT FK' },
          { name: 'interview_type', type: 'VARCHAR(40)' },
          { name: 'score', type: 'INT' },
        ],
        sampleRows: [
          { interview_id: 201, candidate_id: 1, interview_type: 'Technical', score: 82 },
          { interview_id: 202, candidate_id: 2, interview_type: 'HR', score: 91 },
          { interview_id: 203, candidate_id: 3, interview_type: 'Technical', score: 64 },
        ],
      },
    ],
    starterQuery: `SELECT c.full_name, m.interview_type, m.score\nFROM candidates c\nINNER JOIN mock_interviews m ON c.candidate_id = m.candidate_id\nWHERE m.score > 75\nORDER BY m.score DESC;`,
    expectedColumns: ['full_name', 'interview_type', 'score'],
    expectedRows: [
      { full_name: 'Meera Krishnan', interview_type: 'HR', score: 91 },
      { full_name: 'Aarav Sharma', interview_type: 'Technical', score: 82 },
    ],
    requiredClauses: ['SELECT', 'JOIN', 'ON', 'WHERE'],
  },
  {
    id: 'sql-5',
    title: 'Second Highest Package (Subquery)',
    difficulty: 'Hard',
    topic: 'Subqueries',
    description:
      'Write a SQL query using a subquery to find the second highest distinct salary package (`package_lpa`) from `offers`.',
    schema: [
      {
        tableName: 'offers',
        columns: [
          { name: 'offer_id', type: 'INT PK' },
          { name: 'company', type: 'VARCHAR(80)' },
          { name: 'package_lpa', type: 'DECIMAL(4,1)' },
        ],
        sampleRows: [
          { offer_id: 1, company: 'CloudScale', package_lpa: 28.0 },
          { offer_id: 2, company: 'FinCore', package_lpa: 24.5 },
          { offer_id: 3, company: 'DataPulse', package_lpa: 28.0 },
          { offer_id: 4, company: 'WebGrid', package_lpa: 18.0 },
        ],
      },
    ],
    starterQuery: `SELECT MAX(package_lpa) AS second_highest_package\nFROM offers\nWHERE package_lpa < (SELECT MAX(package_lpa) FROM offers);`,
    expectedColumns: ['second_highest_package'],
    expectedRows: [{ second_highest_package: 24.5 }],
    requiredClauses: ['SELECT', 'MAX', 'WHERE', 'FROM'],
  },
  {
    id: 'sql-6',
    title: 'Top Problem Solvers Summary',
    difficulty: 'Easy',
    topic: 'Aggregate Functions',
    description:
      'Calculate the total problems solved (`total_solved`) and maximum streak (`max_streak`) across all active learners in `learner_stats`.',
    schema: [
      {
        tableName: 'learner_stats',
        columns: [
          { name: 'user_id', type: 'INT PK' },
          { name: 'problems_solved', type: 'INT' },
          { name: 'streak_days', type: 'INT' },
        ],
        sampleRows: [
          { user_id: 1, problems_solved: 42, streak_days: 14 },
          { user_id: 2, problems_solved: 68, streak_days: 21 },
          { user_id: 3, problems_solved: 25, streak_days: 7 },
        ],
      },
    ],
    starterQuery: `SELECT SUM(problems_solved) AS total_solved, MAX(streak_days) AS max_streak\nFROM learner_stats;`,
    expectedColumns: ['total_solved', 'max_streak'],
    expectedRows: [{ total_solved: 135, max_streak: 21 }],
    requiredClauses: ['SELECT', 'SUM', 'MAX', 'FROM'],
  },
];
