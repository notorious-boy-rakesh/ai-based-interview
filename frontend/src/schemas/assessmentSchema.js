import { z } from 'zod';

export const interviewSetupSchema = z.object({
  type: z.enum(['Technical', 'HR', 'Resume-Based']),
  subject: z.string().min(1, 'Please select a focus area'),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  questionCount: z.coerce.number().min(3).max(10),
  durationMinutes: z.coerce.number().min(5).max(45),
});

export const adminAptitudeQuestionSchema = z.object({
  category: z.enum(['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability']),
  topic: z.string().trim().min(2, 'Topic is required'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  question: z.string().trim().min(10, 'Question must be at least 10 characters'),
  optionA: z.string().trim().min(1, 'Option A is required'),
  optionB: z.string().trim().min(1, 'Option B is required'),
  optionC: z.string().trim().min(1, 'Option C is required'),
  optionD: z.string().trim().min(1, 'Option D is required'),
  correctIndex: z.coerce.number().min(0).max(3),
  explanation: z.string().trim().min(5, 'Explanation is required'),
});

export const adminTechnicalQuestionSchema = z.object({
  topic: z.string().trim().min(2, 'Topic is required'),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  question: z.string().trim().min(10, 'Question must be at least 10 characters'),
  optionA: z.string().trim().min(1, 'Option A is required'),
  optionB: z.string().trim().min(1, 'Option B is required'),
  optionC: z.string().trim().min(1, 'Option C is required'),
  optionD: z.string().trim().min(1, 'Option D is required'),
  correctIndex: z.coerce.number().min(0).max(3),
  explanation: z.string().trim().min(5, 'Explanation is required'),
});

export const adminCodingProblemSchema = z.object({
  title: z.string().trim().min(3, 'Title is required'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  topic: z.string().trim().min(2, 'Topic is required'),
  description: z.string().trim().min(15, 'Description is required'),
  constraints: z.string().trim().min(5, 'Constraints are required'),
  sampleInput: z.string().trim().min(1, 'Sample input is required'),
  sampleOutput: z.string().trim().min(1, 'Sample output is required'),
});

export const adminSqlProblemSchema = z.object({
  title: z.string().trim().min(3, 'Title is required'),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  topic: z.string().trim().min(2, 'SQL topic is required'),
  description: z.string().trim().min(15, 'Description is required'),
  tableName: z.string().trim().min(2, 'Table name is required'),
  columns: z.string().trim().min(3, 'Columns definition is required'),
});
