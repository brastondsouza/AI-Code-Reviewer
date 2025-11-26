import React, { useState, useEffect } from 'react';
import { Code, CheckCircle, AlertTriangle, Info, TrendingUp, Clock, FileCode, Copy } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('python');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('editor');
  const [stats, setStats] = useState(null);

  const languages = [
    'python', 'javascript', 'typescript', 'java', 'cpp', 'c',
    'go', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'csharp'
  ];

  const sampleCode = {
    python: `def calculate_average(numbers):
    total = 0
    for num in numbers:
        total = total + num
    return total / len(numbers)

data = [1, 2, 3, 4, 5]
result = calculate_average(data)
print(result)`,
    javascript: `var name = "John";

function calculateAverage(numbers) {
    var total = 0;
    for (var i = 0; i < numbers.length; i++) {
        console.log(i);
        total = total + numbers[i]
    }
    if (total == 0) {
        return 0
    }
    return total / numbers.length;
}`
  };

  useEffect(() => {
    fetchHistory();
    fetchStats();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/reviews?limit=5`);
      const data = await response.json();
      if (data.success) {
        setHistory(data.reviews);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/stats`);
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      alert('Please enter some code to review');
      return;
    }

    setLoading(true);
    setReview(null);

    try {
      const response = await fetch(`${API_URL}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language,
          fileName: fileName || 'untitled',
          userId: 'user_demo'
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setReview(data.review);
        fetchHistory();
        fetchStats();
        setActiveTab('results');
      } else {
        alert('Review failed: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      alert('Failed to connect to server: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSample = () => {
    setCode(sampleCode[language] || sampleCode.python);
  };

  const clearCode = () => {
    setCode('');
    setFileName('');
    setReview(null);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Code copied to clipboard!');
  };

  const getSeverityColor = (severity) => {
    const colors = {
      critical: 'bg-red-100 text-red-800 border-red-300',
      high: 'bg-orange-100 text-orange-800 border-orange-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      low: 'bg-blue-100 text-blue-800 border-blue-300'
    };
    return colors[severity] || colors.medium;
  };

  const getSeverityIcon = (severity) => {
    if (severity === 'critical' || severity === 'high') {
      return <AlertTriangle className="w-5 h-5" />;
    }
    return <Info className="w-5 h-5" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <header className="bg-white shadow-md border-b-2 border-indigo-500">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-600 p-2 rounded-lg">
                <Code className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">AI Code Reviewer</h1>
                <p className="text-sm text-gray-600">Powered by Local ML Model</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">St Joseph Engineering College</p>
              <p className="text-xs text-gray-500">Department of Computer Applications</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-indigo-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Reviews</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalReviews}</p>
                </div>
                <FileCode className="w-8 h-8 text-indigo-500" />
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg Score</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.averageScore.toFixed(1)}/10</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-500" />
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-purple-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Languages</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.languages.length}</p>
                </div>
                <Code className="w-8 h-8 text-purple-500" />
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg shadow border-l-4 border-orange-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Recent</p>
                  <p className="text-2xl font-bold text-gray-900">{history.length}</p>
                </div>
                <Clock className="w-8 h-8 text-orange-500" />
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow-lg mb-6">
          <div className="border-b border-gray-200">
            <div className="flex space-x-1 p-1">
              {['editor', 'results', 'history'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === tab
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'editor' && (
            <div className="p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Language
                    </label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      {languages.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      File Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      placeholder="e.g., main.py"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Code
                  </label>
                  <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Paste your code here..."
                    rows={16}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 bg-indigo-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {loading ? 'Analyzing...' : 'Review Code'}
                  </button>
                  <button
                    onClick={loadSample}
                    className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    Load Sample
                  </button>
                  <button
                    onClick={clearCode}
                    className="px-6 py-3 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <div className="p-6">
              {review ? (
                <div className="space-y-6">
                  <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-6 rounded-lg border border-indigo-200">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Review Summary</h3>
                        <p className="text-gray-700">{review.summary}</p>
                      </div>
                      <div className="ml-4 text-center">
                        <div className="bg-white rounded-lg p-4 shadow-sm">
                          <p className="text-3xl font-bold text-indigo-600">{review.overallScore}</p>
                          <p className="text-sm text-gray-600">/ 10</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {review.correctedCode && review.correctedCode !== review.originalCode && (
                    <div className="bg-green-50 p-6 rounded-lg border-2 border-green-300">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center">
                          <CheckCircle className="w-6 h-6 text-green-600 mr-2" />
                          <h3 className="text-lg font-semibold text-green-900">
                            ✨ Auto-Fixed Code ({review.fixesApplied?.length || 0} fixes)
                          </h3>
                        </div>
                        <button
                          onClick={() => copyToClipboard(review.correctedCode)}
                          className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <Copy className="w-4 h-4 mr-2" />
                          Copy Fixed Code
                        </button>
                      </div>
                      
                      {review.fixesApplied && review.fixesApplied.length > 0 && (
                        <div className="mb-4 bg-white p-4 rounded-lg border border-green-200">
                          <p className="text-sm font-semibold text-green-800 mb-2">✓ Applied Fixes:</p>
                          <ul className="space-y-1">
                            {review.fixesApplied.map((fix, idx) => (
                              <li key={idx} className="text-sm text-green-700 flex items-start">
                                <span className="text-green-600 mr-2">•</span>
                                {fix}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                        <pre className="text-sm font-mono text-green-400 whitespace-pre-wrap">
{review.correctedCode}
                        </pre>
                      </div>
                    </div>
                  )}

                  {review.positiveAspects?.length > 0 && (
                    <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                      <div className="flex items-center mb-3">
                        <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                        <h3 className="text-lg font-semibold text-green-900">Positive Aspects</h3>
                      </div>
                      <ul className="space-y-2">
                        {review.positiveAspects.map((aspect, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="text-green-600 mr-2">✓</span>
                            <span className="text-green-800">{aspect}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {review.issues?.length > 0 ? (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Issues Found ({review.issues.length})
                      </h3>
                      <div className="space-y-4">
                        {review.issues.map((issue, idx) => (
                          <div
                            key={idx}
                            className={`p-4 rounded-lg border-2 ${getSeverityColor(issue.severity)}`}
                          >
                            <div className="flex items-start">
                              <div className="flex-shrink-0 mr-3">
                                {getSeverityIcon(issue.severity)}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-semibold">{issue.title}</h4>
                                  <div className="flex items-center space-x-2">
                                    <span className="text-xs font-medium px-2 py-1 rounded bg-white">
                                      {issue.category}
                                    </span>
                                    {issue.line && (
                                      <span className="text-xs font-medium px-2 py-1 rounded bg-white">
                                        Line {issue.line}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm mb-2">{issue.description}</p>
                                <div className="bg-white bg-opacity-50 p-3 rounded mt-2">
                                  <p className="text-sm font-medium mb-1">💡 Suggestion:</p>
                                  <p className="text-sm">{issue.suggestion}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-green-50 p-8 rounded-lg border border-green-200 text-center">
                      <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
                      <p className="text-lg font-semibold text-green-900">No Issues Found!</p>
                      <p className="text-green-700 mt-2">Your code looks great!</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Code className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No review results yet. Submit code to see analysis.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="p-6">
              {history.length > 0 ? (
                <div className="space-y-4">
                  {history.map((item) => (
                    <div
                      key={item._id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <span className="font-mono text-sm bg-gray-100 px-3 py-1 rounded">
                            {item.language}
                          </span>
                          <span className="text-sm text-gray-600">{item.fileName}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-indigo-600">
                            {item.review?.overallScore}/10
                          </span>
                          <span className="text-xs text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700">{item.review?.summary}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Clock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No review history yet.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-600">
            AI Code Reviewer - MCA Project 2025 | Braston D'Souza (4SO24MC017)
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;