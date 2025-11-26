// server.js - Backend Express Server for AI Code Reviewer
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/code_reviewer', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB Connection Error:', err));

// MongoDB Schema for Code Reviews
const reviewSchema = new mongoose.Schema({
  code: { type: String, required: true },
  language: { type: String, required: true },
  fileName: String,
  review: {
    summary: String,
    issues: [{
      line: Number,
      severity: String,
      category: String,
      title: String,
      description: String,
      suggestion: String
    }],
    positiveAspects: [String],
    overallScore: Number
  },
  createdAt: { type: Date, default: Date.now },
  userId: String
});

const Review = mongoose.model('Review', reviewSchema);

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Helper function to call Python ML model
function callMLModel(code, language) {
  return new Promise((resolve, reject) => {
    // Path to your trained ML model script
    const pythonScript = path.join(__dirname, 'ml_model', 'predict.py');
    
    // Spawn Python process
    const python = spawn('python', [pythonScript]);
    
    let dataString = '';
    let errorString = '';
    
    // Send input to Python script
    python.stdin.write(JSON.stringify({ code, language }));
    python.stdin.end();
    
    // Collect output
    python.stdout.on('data', (data) => {
      dataString += data.toString();
    });
    
    python.stderr.on('data', (data) => {
      errorString += data.toString();
    });
    
    python.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Python script error: ${errorString}`));
      } else {
        try {
          const result = JSON.parse(dataString);
          resolve(result);
        } catch (e) {
          reject(new Error('Failed to parse ML model output'));
        }
      }
    });
  });
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Code Reviewer API is running' });
});

// Submit code for review
app.post('/api/review', async (req, res) => {
  try {
    const { code, language, fileName, userId } = req.body;
    
    if (!code || !language) {
      return res.status(400).json({ 
        error: 'Code and language are required' 
      });
    }
    
    console.log(`📝 Reviewing ${language} code (${code.length} chars)...`);
    
    // Call ML model for prediction
    const mlReview = await callMLModel(code, language);
    
    // Save review to database
    const review = new Review({
      code,
      language,
      fileName: fileName || 'untitled',
      review: mlReview,
      userId: userId || 'anonymous'
    });
    
    await review.save();
    
    res.json({
      success: true,
      reviewId: review._id,
      review: mlReview,
      timestamp: review.createdAt
    });
    
  } catch (error) {
    console.error('Error in /api/review:', error);
    res.status(500).json({ 
      error: 'Failed to review code',
      details: error.message 
    });
  }
});

// Get review history
app.get('/api/reviews', async (req, res) => {
  try {
    const { userId, limit = 10 } = req.query;
    
    const query = userId ? { userId } : {};
    const reviews = await Review.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .select('-code'); // Don't send full code in list
    
    res.json({ success: true, reviews });
  } catch (error) {
    console.error('Error in /api/reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Get specific review by ID
app.get('/api/review/:id', async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    res.json({ success: true, review });
  } catch (error) {
    console.error('Error in /api/review/:id:', error);
    res.status(500).json({ error: 'Failed to fetch review' });
  }
});

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    const { userId } = req.query;
    const query = userId ? { userId } : {};
    
    const totalReviews = await Review.countDocuments(query);
    
    const languageStats = await Review.aggregate([
      { $match: query },
      { $group: { _id: '$language', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const avgScore = await Review.aggregate([
      { $match: query },
      { $group: { _id: null, avgScore: { $avg: '$review.overallScore' } } }
    ]);
    
    const issueStats = await Review.aggregate([
      { $match: query },
      { $unwind: '$review.issues' },
      { $group: { 
          _id: '$review.issues.severity',
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      success: true,
      stats: {
        totalReviews,
        languages: languageStats,
        averageScore: avgScore[0]?.avgScore || 0,
        issuesBySeverity: issueStats
      }
    });
  } catch (error) {
    console.error('Error in /api/stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// User registration
app.post('/api/user/register', async (req, res) => {
  try {
    const { username, email } = req.body;
    
    if (!username || !email) {
      return res.status(400).json({ error: 'Username and email required' });
    }
    
    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    const user = new User({ username, email });
    await user.save();
    
    res.json({ success: true, user });
  } catch (error) {
    console.error('Error in /api/user/register:', error);
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// Delete review
app.delete('/api/review/:id', async (req, res) => {
  try {
    const result = await Review.findByIdAndDelete(req.params.id);
    
    if (!result) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    res.json({ success: true, message: 'Review deleted' });
  } catch (error) {
    console.error('Error in /api/review/:id:', error);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 API endpoint: http://localhost:${PORT}/api`);
});