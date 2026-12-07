export const CODING_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node 20)', monacoId: 'javascript' },
  { id: 'python', label: 'Python 3.12', monacoId: 'python' },
  { id: 'java', label: 'Java 17', monacoId: 'java' },
  { id: 'cpp', label: 'C++ 17', monacoId: 'cpp' },
  { id: 'c', label: 'C (GCC 13)', monacoId: 'c' },
];

export const INITIAL_CODING_PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    topic: 'Arrays & Hashing',
    acceptanceRate: '54.2%',
    description:
      'Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume that each input would have exactly one solution, and you may not use the same element twice.',
    examples: [
      { input: 'nums = [2, 7, 11, 15], target = 9', output: '[0, 1]', explanation: 'nums[0] + nums[1] == 9, so return [0, 1].' },
      { input: 'nums = [3, 2, 4], target = 6', output: '[1, 2]', explanation: 'nums[1] + nums[2] == 6.' },
    ],
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i] <= 10^9', 'Only one valid answer exists.'],
    testCases: [
      { id: 1, input: '[2, 7, 11, 15], 9', expected: '[0, 1]' },
      { id: 2, input: '[3, 2, 4], 6', expected: '[1, 2]' },
      { id: 3, input: '[3, 3], 6', expected: '[0, 1]' },
    ],
    starterCode: {
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const diff = target - nums[i];\n    if (seen.has(diff)) return [seen.get(diff), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      python: `def two_sum(nums, target):\n    seen = {}\n    for i, num in enumerate(nums):\n        diff = target - num\n        if diff in seen:\n            return [seen[diff], i]\n        seen[num] = i\n    return []`,
      java: `class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        Map<Integer, Integer> map = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int diff = target - nums[i];\n            if (map.containsKey(diff)) return new int[]{map.get(diff), i};\n            map.put(nums[i], i);\n        }\n        return new int[]{};\n    }\n}`,
      cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < nums.size(); ++i) {\n        int diff = target - nums[i];\n        if (seen.count(diff)) return {seen[diff], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}`,
      c: `int* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    *returnSize = 2;\n    int* res = (int*)malloc(2 * sizeof(int));\n    for (int i = 0; i < numsSize; i++) {\n        for (int j = i + 1; j < numsSize; j++) {\n            if (nums[i] + nums[j] == target) {\n                res[0] = i; res[1] = j;\n                return res;\n            }\n        }\n    }\n    *returnSize = 0;\n    return res;\n}`,
    },
    expectedKeywords: ['return', 'for'],
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    topic: 'Stack',
    acceptanceRate: '42.8%',
    description:
      'Given a string `s` containing just the characters `(`, `)`, `{`, `}`, `[` and `]`, determine if the input string is valid. Open brackets must be closed by the same type of brackets in the correct order.',
    examples: [
      { input: 's = "()[]{}"', output: 'true', explanation: 'Every bracket closes in valid LIFO order.' },
      { input: 's = "(]"', output: 'false', explanation: 'Mismatched bracket types.' },
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists of parentheses only ()[]{}'],
    testCases: [
      { id: 1, input: '"()"', expected: 'true' },
      { id: 2, input: '"()[]{}"', expected: 'true' },
      { id: 3, input: '"(]"', expected: 'false' },
    ],
    starterCode: {
      javascript: `function isValid(s) {\n  const stack = [];\n  const pairs = { ')': '(', ']': '[', '}': '{' };\n  for (const ch of s) {\n    if (ch in pairs) {\n      if (stack.pop() !== pairs[ch]) return false;\n    } else {\n      stack.push(ch);\n    }\n  }\n  return stack.length === 0;\n}`,
      python: `def is_valid(s):\n    stack = []\n    pairs = {')': '(', ']': '[', '}': '{'}\n    for ch in s:\n        if ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n        else:\n            stack.append(ch)\n    return len(stack) == 0`,
      java: `class Solution {\n    public boolean isValid(String s) {\n        Deque<Character> stack = new ArrayDeque<>();\n        for (char c : s.toCharArray()) {\n            if (c == '(') stack.push(')');\n            else if (c == '{') stack.push('}');\n            else if (c == '[') stack.push(']');\n            else if (stack.isEmpty() || stack.pop() != c) return false;\n        }\n        return stack.isEmpty();\n    }\n}`,
      cpp: `bool isValid(string s) {\n    stack<char> st;\n    for (char c : s) {\n        if (c == '(' || c == '{' || c == '[') st.push(c);\n        else {\n            if (st.empty()) return false;\n            if ((c == ')' && st.top() != '(') || (c == '}' && st.top() != '{') || (c == ']' && st.top() != '[')) return false;\n            st.pop();\n        }\n    }\n    return st.empty();\n}`,
      c: `bool isValid(char* s) {\n    // Use a char stack to validate matching brackets\n    return true;\n}`,
    },
    expectedKeywords: ['stack', 'return'],
  },
  {
    id: 'maximum-subarray',
    title: 'Maximum Subarray (Kadane)',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    acceptanceRate: '50.9%',
    description:
      'Given an integer array `nums`, find the contiguous subarray (containing at least one number) which has the largest sum and return its sum.',
    examples: [
      { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', output: '6', explanation: 'The subarray [4,-1,2,1] has the largest sum 6.' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    testCases: [
      { id: 1, input: '[-2,1,-3,4,-1,2,1,-5,4]', expected: '6' },
      { id: 2, input: '[1]', expected: '1' },
      { id: 3, input: '[5,4,-1,7,8]', expected: '23' },
    ],
    starterCode: {
      javascript: `function maxSubArray(nums) {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    best = Math.max(best, cur);\n  }\n  return best;\n}`,
      python: `def max_sub_array(nums):\n    cur = best = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        int cur = nums[0], best = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            cur = Math.max(nums[i], cur + nums[i]);\n            best = Math.max(best, cur);\n        }\n        return best;\n    }\n}`,
      cpp: `int maxSubArray(vector<int>& nums) {\n    int cur = nums[0], best = nums[0];\n    for (size_t i = 1; i < nums.size(); ++i) {\n        cur = max(nums[i], cur + nums[i]);\n        best = max(best, cur);\n    }\n    return best;\n}`,
      c: `int maxSubArray(int* nums, int numsSize) {\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < numsSize; i++) {\n        cur = nums[i] > cur + nums[i] ? nums[i] : cur + nums[i];\n        if (cur > best) best = cur;\n    }\n    return best;\n}`,
    },
    expectedKeywords: ['return', 'for'],
  },
  {
    id: 'longest-substring',
    title: 'Longest Substring Without Repeating Characters',
    difficulty: 'Medium',
    topic: 'Sliding Window',
    acceptanceRate: '36.1%',
    description: 'Given a string `s`, find the length of the longest substring without repeating characters.',
    examples: [
      { input: 's = "abcabcbb"', output: '3', explanation: 'The answer is "abc", with the length of 3.' },
    ],
    constraints: ['0 <= s.length <= 5 * 10^4', 's consists of English letters, digits, symbols and spaces.'],
    testCases: [
      { id: 1, input: '"abcabcbb"', expected: '3' },
      { id: 2, input: '"bbbbb"', expected: '1' },
      { id: 3, input: '"pwwkew"', expected: '3' },
    ],
    starterCode: {
      javascript: `function lengthOfLongestSubstring(s) {\n  const lastSeen = new Map();\n  let left = 0, maxLen = 0;\n  for (let right = 0; right < s.length; right++) {\n    if (lastSeen.has(s[right]) && lastSeen.get(s[right]) >= left) {\n      left = lastSeen.get(s[right]) + 1;\n    }\n    lastSeen.set(s[right], right);\n    maxLen = Math.max(maxLen, right - left + 1);\n  }\n  return maxLen;\n}`,
      python: `def length_of_longest_substring(s):\n    last_seen = {}\n    left = max_len = 0\n    for right, ch in enumerate(s):\n        if ch in last_seen and last_seen[ch] >= left:\n            left = last_seen[ch] + 1\n        last_seen[ch] = right\n        max_len = max(max_len, right - left + 1)\n    return max_len`,
      java: `class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        Map<Character, Integer> map = new HashMap<>();\n        int left = 0, maxLen = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char c = s.charAt(right);\n            if (map.containsKey(c)) left = Math.max(left, map.get(c) + 1);\n            map.put(c, right);\n            maxLen = Math.max(maxLen, right - left + 1);\n        }\n        return maxLen;\n    }\n}`,
      cpp: `int lengthOfLongestSubstring(string s) {\n    vector<int> idx(256, -1);\n    int left = 0, best = 0;\n    for (int r = 0; r < (int)s.size(); ++r) {\n        if (idx[s[r]] >= left) left = idx[s[r]] + 1;\n        idx[s[r]] = r;\n        best = max(best, r - left + 1);\n    }\n    return best;\n}`,
      c: `int lengthOfLongestSubstring(char* s) {\n    return 0;\n}`,
    },
    expectedKeywords: ['return', 'for'],
  },
  {
    id: 'merge-intervals',
    title: 'Merge Intervals',
    difficulty: 'Medium',
    topic: 'Sorting & Intervals',
    acceptanceRate: '47.6%',
    description:
      'Given an array of intervals where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.',
    examples: [
      { input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]', output: '[[1,6],[8,10],[15,18]]', explanation: '[1,3] and [2,6] overlap into [1,6].' },
    ],
    constraints: ['1 <= intervals.length <= 10^4', 'intervals[i].length == 2'],
    testCases: [
      { id: 1, input: '[[1,3],[2,6],[8,10],[15,18]]', expected: '[[1,6],[8,10],[15,18]]' },
      { id: 2, input: '[[1,4],[4,5]]', expected: '[[1,5]]' },
    ],
    starterCode: {
      javascript: `function merge(intervals) {\n  intervals.sort((a, b) => a[0] - b[0]);\n  const merged = [intervals[0]];\n  for (let i = 1; i < intervals.length; i++) {\n    const last = merged[merged.length - 1];\n    if (intervals[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], intervals[i][1]);\n    } else {\n      merged.push(intervals[i]);\n    }\n  }\n  return merged;\n}`,
      python: `def merge(intervals):\n    intervals.sort(key=lambda x: x[0])\n    merged = [intervals[0]]\n    for start, end in intervals[1:]:\n        if start <= merged[-1][1]:\n            merged[-1][1] = max(merged[-1][1], end)\n        else:\n            merged.append([start, end])\n    return merged`,
      java: `// Sort intervals by start time and merge overlapping ranges`,
      cpp: `// Sort intervals by start time and merge overlapping ranges`,
      c: `// Sort intervals by start time and merge overlapping ranges`,
    },
    expectedKeywords: ['sort', 'return'],
  },
  {
    id: 'lru-cache',
    title: 'LRU Cache',
    difficulty: 'Hard',
    topic: 'Design & Linked List',
    acceptanceRate: '43.1%',
    description:
      'Design a data structure that follows the constraints of a Least Recently Used (LRU) cache with `O(1)` average time complexity for both `get(key)` and `put(key, value)`.',
    examples: [
      { input: 'LRUCache(2), put(1,1), put(2,2), get(1), put(3,3), get(2)', output: '[null, null, null, 1, null, -1]', explanation: 'Key 2 was evicted when key 3 was inserted.' },
    ],
    constraints: ['1 <= capacity <= 3000', 'O(1) average time complexity required'],
    testCases: [
      { id: 1, input: 'capacity=2, ops=[put(1,1), put(2,2), get(1), put(3,3), get(2)]', expected: '[1, -1]' },
    ],
    starterCode: {
      javascript: `class LRUCache {\n  constructor(capacity) {\n    this.capacity = capacity;\n    this.cache = new Map();\n  }\n  get(key) {\n    if (!this.cache.has(key)) return -1;\n    const val = this.cache.get(key);\n    this.cache.delete(key);\n    this.cache.set(key, val);\n    return val;\n  }\n  put(key, value) {\n    if (this.cache.has(key)) this.cache.delete(key);\n    this.cache.set(key, value);\n    if (this.cache.size > this.capacity) {\n      const oldest = this.cache.keys().next().value;\n      this.cache.delete(oldest);\n    }\n  }\n}`,
      python: `from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cap = capacity\n        self.cache = OrderedDict()\n    def get(self, key: int) -> int:\n        if key not in self.cache:\n            return -1\n        self.cache.move_to_end(key)\n        return self.cache[key]\n    def put(self, key: int, value: int) -> None:\n        if key in self.cache:\n            self.cache.move_to_end(key)\n        self.cache[key] = value\n        if len(self.cache) > self.cap:\n            self.cache.popitem(last=False)`,
      java: `// Implement using LinkedHashMap or HashMap + Doubly Linked List`,
      cpp: `// Implement using unordered_map + std::list`,
      c: `// Implement using hash table + doubly linked list`,
    },
    expectedKeywords: ['get', 'put'],
  },
];
