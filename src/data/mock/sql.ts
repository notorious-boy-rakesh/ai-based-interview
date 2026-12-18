import { SqlProblem } from '@/types/domain';

export const SQL_TOPICS = ['SELECT', 'WHERE', 'ORDER BY', 'GROUP BY', 'HAVING', 'JOINS', 'Subqueries', 'Aggregates'];

export const INITIAL_SQL_PROBLEMS: SqlProblem[] = [
  {
    id: 'sql-1',
    title: 'High-Performing Computer Science Candidates',
    difficulty: 'Easy',
    topic: 'WHERE',
    description:
      'Retrieve `student_name`, `department`, and `cgpa` for students in `Computer Science` with `cgpa >= 8.5`, sorted by `cgpa` descending.',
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
    title: 'Department Average Compensation',
    difficulty: 'Easy',
    topic: 'GROUP BY',
    description:
      'Compute the rounded average salary per department from `employees`, sorted alphabetically by `department`.',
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
    title: 'Candidate Interview Join',
    difficulty: 'Medium',
    topic: 'JOINS',
    description:
      'Join `candidates` and `mock_interviews` to list `full_name`, `interview_type`, and `score` where `score > 75`.',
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
    id: 'sql-4',
    title: 'Second Highest Offer Package',
    difficulty: 'Hard',
    topic: 'Subqueries',
    description:
      'Use a subquery to determine the second highest distinct `package_lpa` from `offers`.',
    schema: [
      {
        tableName: 'offers',
        columns: [
          { name: 'offer_id', type: 'INT PK' },
          { name: 'company', type: 'VARCHAR(80)' },
          { name: 'package_lpa', type: 'DECIMAL(4,1)' },
        ],
        sampleRows: [
          { offer_id: 1, company: 'Org A', package_lpa: 28.0 },
          { offer_id: 2, company: 'Org B', package_lpa: 24.5 },
          { offer_id: 3, company: 'Org C', package_lpa: 28.0 },
          { offer_id: 4, company: 'Org D', package_lpa: 18.0 },
        ],
      },
    ],
    starterQuery: `SELECT MAX(package_lpa) AS second_highest_package\nFROM offers\nWHERE package_lpa < (SELECT MAX(package_lpa) FROM offers);`,
    expectedColumns: ['second_highest_package'],
    expectedRows: [{ second_highest_package: 24.5 }],
    requiredClauses: ['SELECT', 'MAX', 'WHERE', 'FROM'],
  },
];
