import { InterviewQuestionItem, InterviewType } from '@/types/domain';

export const INTERVIEW_QUESTION_BANK: Record<InterviewType, Record<string, InterviewQuestionItem[]>> = {
  Technical: {
    'Data Structures & Algorithms': [
      {
        id: 'iv-dsa-1',
        difficulty: 'Beginner',
        question: 'Explain how a Hash Table handles collisions and compare Separate Chaining with Open Addressing.',
        followUp: 'How does lookup latency degrade as load factor approaches 1.0?',
        expectedKeywords: ['hash', 'collision', 'chaining', 'probing', 'bucket', 'load factor', 'o(1)'],
      },
      {
        id: 'iv-dsa-2',
        difficulty: 'Intermediate',
        question: 'How would you detect a cycle in a singly linked list in O(1) auxiliary space and locate the cycle entry node?',
        followUp: 'Why does resetting one pointer to head guarantee finding the entry node?',
        expectedKeywords: ['floyd', 'slow', 'fast', 'pointer', 'head', 'cycle', 'o(1)'],
      },
      {
        id: 'iv-dsa-3',
        difficulty: 'Advanced',
        question: 'Compare Dijkstra’s algorithm and Bellman-Ford for shortest paths. Where does Dijkstra break?',
        followUp: 'What is the time complexity of Dijkstra with a binary heap?',
        expectedKeywords: ['negative', 'edge', 'greedy', 'heap', 'priority queue', 'relax', 'cycle'],
      },
      {
        id: 'iv-dsa-4',
        difficulty: 'Intermediate',
        question: 'When does a Trie outperform a HashMap for string search workloads?',
        followUp: 'How does a Radix Tree compress memory usage?',
        expectedKeywords: ['prefix', 'autocomplete', 'lexicographical', 'shared', 'memory'],
      },
    ],
    'Systems & Databases': [
      {
        id: 'iv-sys-1',
        difficulty: 'Beginner',
        question: 'Explain ACID properties in relational databases and why Isolation matters under concurrency.',
        followUp: 'Contrast Read Committed vs Serializable isolation.',
        expectedKeywords: ['atomicity', 'consistency', 'isolation', 'durability', 'transaction', 'lock'],
      },
      {
        id: 'iv-sys-2',
        difficulty: 'Intermediate',
        question: 'How do B+ Tree indexes speed up queries, and when can excessive indexing degrade write throughput?',
        followUp: 'What is a covering index?',
        expectedKeywords: ['b+ tree', 'read', 'write', 'insert', 'leaf', 'range', 'overhead'],
      },
      {
        id: 'iv-sys-3',
        difficulty: 'Advanced',
        question: 'Design a distributed rate limiter for an API gateway. Which algorithms and stores would you select?',
        followUp: 'How do you handle race conditions across gateway nodes?',
        expectedKeywords: ['token bucket', 'sliding window', 'redis', 'atomic', 'distributed', '429'],
      },
    ],
  },
  HR: {
    'Behavioral & Collaboration': [
      {
        id: 'iv-hr-1',
        difficulty: 'Beginner',
        question: 'Describe a challenging technical bug you diagnosed recently. How did you isolate the root cause?',
        followUp: 'What preventive test or guardrail did you introduce afterward?',
        expectedKeywords: ['situation', 'task', 'action', 'result', 'root cause', 'debug', 'test'],
      },
      {
        id: 'iv-hr-2',
        difficulty: 'Intermediate',
        question: 'Tell me about a technical disagreement with a teammate and how you reached an objective decision.',
        followUp: 'How do you keep architectural reviews constructive under tight deadlines?',
        expectedKeywords: ['tradeoff', 'data', 'listen', 'benchmark', 'compromise', 'team'],
      },
      {
        id: 'iv-hr-3',
        difficulty: 'Advanced',
        question: 'Describe a time you had to take accountability for a missed milestone or production regression.',
        followUp: 'How did you communicate status to stakeholders?',
        expectedKeywords: ['accountability', 'communicate', 'postmortem', 'fix', 'prevent', 'transparent'],
      },
    ],
  },
  'Resume-Based': {
    'Projects & Architecture': [
      {
        id: 'iv-res-1',
        difficulty: 'Beginner',
        question: 'Walk me through the architecture of the flagship project on your resume and the components you personally owned.',
        followUp: 'Which bottleneck surfaced first under load?',
        expectedKeywords: ['architecture', 'api', 'database', 'frontend', 'backend', 'bottleneck', 'metric'],
      },
      {
        id: 'iv-res-2',
        difficulty: 'Intermediate',
        question: 'How did you test correctness, edge cases, and input validation across your primary project?',
        followUp: 'What happens if traffic grows 50x tomorrow?',
        expectedKeywords: ['validation', 'testing', 'auth', 'scale', 'cache', 'error'],
      },
      {
        id: 'iv-res-3',
        difficulty: 'Advanced',
        question: 'If you had two extra weeks to harden your resume project for production, what three upgrades would you prioritize?',
        followUp: 'How would you verify latency and error-budget improvements?',
        expectedKeywords: ['observability', 'ci/cd', 'security', 'caching', 'testing', 'latency'],
      },
    ],
  },
};
