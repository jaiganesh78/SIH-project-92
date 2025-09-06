# Database Models and Schemas

## User Model (models/User.js)

```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't return password in queries by default
  },
  role: {
    type: String,
    enum: ['student', 'counselor', 'admin'],
    default: 'student'
  },
  profile: {
    age: { type: Number, min: 16, max: 100 },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer-not-to-say'] },
    university: String,
    course: String,
    year: { type: Number, min: 1, max: 6 },
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    }
  },
  counselorProfile: {
    specializations: [String],
    license: String,
    experience: Number,
    availability: [{
      day: { type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
      startTime: String,
      endTime: String
    }],
    rating: { type: Number, default: 0 },
    totalSessions: { type: Number, default: 0 }
  },
  mentalHealthData: {
    lastPHQ9Score: Number,
    lastGAD7Score: Number,
    riskLevel: { type: String, enum: ['low', 'moderate', 'high'], default: 'low' },
    lastAssessment: Date,
    crisisHistory: [{
      date: Date,
      severity: String,
      resolved: Boolean
    }]
  },
  preferences: {
    language: { type: String, default: 'English' },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
      push: { type: Boolean, default: true }
    },
    anonymousMode: { type: Boolean, default: false }
  },
  isActive: { type: Boolean, default: true },
  lastActive: { type: Date, default: Date.now },
  joinDate: { type: Date, default: Date.now }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate anonymous ID for public display
userSchema.methods.getAnonymousId = function() {
  return `user_${this._id.toString().slice(-8)}`;
};

module.exports = mongoose.model('User', userSchema);
```

## Chat Session Model (models/ChatSession.js)

```javascript
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  sender: {
    type: String,
    enum: ['user', 'bot', 'counselor'],
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  metadata: {
    intent: String,
    confidence: Number,
    escalated: Boolean,
    crisisFlag: Boolean
  }
});

const chatSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sessionId: {
    type: String,
    unique: true,
    required: true
  },
  messages: [messageSchema],
  status: {
    type: String,
    enum: ['active', 'inactive', 'escalated', 'closed'],
    default: 'active'
  },
  escalationReason: String,
  escalatedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  riskAssessment: {
    overallRisk: { type: String, enum: ['low', 'moderate', 'high'] },
    suicidalIdeation: Boolean,
    selfHarm: Boolean,
    substanceAbuse: Boolean,
    severity: Number
  },
  interventions: [{
    type: String,
    timestamp: Date,
    effectiveness: Number
  }],
  duration: Number, // in minutes
  startTime: { type: Date, default: Date.now },
  endTime: Date
}, {
  timestamps: true
});

// Generate unique session ID
chatSessionSchema.pre('save', function(next) {
  if (!this.sessionId) {
    this.sessionId = `chat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  next();
});

// Calculate session duration when ending
chatSessionSchema.methods.endSession = function() {
  this.endTime = new Date();
  this.duration = Math.round((this.endTime - this.startTime) / (1000 * 60));
  this.status = 'closed';
};

module.exports = mongoose.model('ChatSession', chatSessionSchema);
```

## Appointment Model (models/Appointment.js)

```javascript
const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  counselorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  appointmentDate: {
    type: Date,
    required: true
  },
  duration: {
    type: Number,
    default: 60, // in minutes
    min: 30,
    max: 120
  },
  type: {
    type: String,
    enum: ['video', 'audio', 'in-person', 'phone'],
    default: 'video'
  },
  status: {
    type: String,
    enum: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
    default: 'scheduled'
  },
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  reason: {
    type: String,
    maxlength: [500, 'Reason cannot exceed 500 characters']
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  studentNotes: String,
  counselorNotes: {
    type: String,
    select: false // Only counselors can see these
  },
  meetingLink: String,
  reminders: [{
    type: { type: String, enum: ['email', 'sms', 'push'] },
    sent: Boolean,
    sentAt: Date
  }],
  followUp: {
    required: Boolean,
    scheduledFor: Date,
    completed: Boolean
  },
  rating: {
    score: { type: Number, min: 1, max: 5 },
    feedback: String,
    submittedAt: Date
  },
  cancellationReason: String,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  cancelledAt: Date
}, {
  timestamps: true
});

// Prevent double booking
appointmentSchema.index({ counselorId: 1, appointmentDate: 1 }, { unique: true });

// Auto-generate meeting link for video appointments
appointmentSchema.pre('save', function(next) {
  if (this.type === 'video' && !this.meetingLink) {
    this.meetingLink = `https://meet.mentalhealth.com/room/${this._id}`;
  }
  next();
});

// Check if appointment is upcoming
appointmentSchema.methods.isUpcoming = function() {
  return this.appointmentDate > new Date() && this.status === 'confirmed';
};

// Check if appointment can be cancelled
appointmentSchema.methods.canBeCancelled = function() {
  const hoursUntilAppointment = (this.appointmentDate - new Date()) / (1000 * 60 * 60);
  return hoursUntilAppointment > 24 && ['scheduled', 'confirmed'].includes(this.status);
};

module.exports = mongoose.model('Appointment', appointmentSchema);
```

## Forum Post Model (models/ForumPost.js)

```javascript
const mongoose = require('mongoose');

const replySchema = new mongoose.Schema({
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  authorName: {
    type: String,
    default: 'Anonymous'
  },
  content: {
    type: String,
    required: true,
    maxlength: [1000, 'Reply cannot exceed 1000 characters']
  },
  isModerated: {
    type: Boolean,
    default: false
  },
  moderatorNotes: String,
  likes: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: { type: Date, default: Date.now }
  }],
  reports: [{
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String,
    timestamp: { type: Date, default: Date.now }
  }],
  timestamp: { type: Date, default: Date.now }
});

const forumPostSchema = new mongoose.Schema({
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  authorName: {
    type: String,
    default: 'Anonymous'
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    maxlength: [5000, 'Content cannot exceed 5000 characters']
  },
  category: {
    type: String,
    enum: ['anxiety', 'depression', 'academic-stress', 'relationships', 'self-care', 'general'],
    required: true
  },
  tags: [String],
  isAnonymous: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['active', 'archived', 'deleted', 'flagged'],
    default: 'active'
  },
  moderation: {
    isApproved: { type: Boolean, default: false },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    moderatedAt: Date,
    moderatorNotes: String,
    autoModerated: Boolean
  },
  replies: [replySchema],
  statistics: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    shares: { type: Number, default: 0 }
  },
  likes: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: { type: Date, default: Date.now }
  }],
  reports: [{
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      enum: ['inappropriate', 'spam', 'harmful', 'off-topic', 'other']
    },
    description: String,
    timestamp: { type: Date, default: Date.now }
  }],
  isPinned: { type: Boolean, default: false },
  isLocked: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Auto-moderation for sensitive content
forumPostSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('content') || this.isModified('title')) {
    // Add your content moderation logic here
    // For now, just mark as needing moderation
    this.moderation.isApproved = false;
    this.moderation.autoModerated = true;
  }
  next();
});

// Increment view count
forumPostSchema.methods.incrementViews = function() {
  this.statistics.views += 1;
  return this.save();
};

// Add like/unlike functionality
forumPostSchema.methods.toggleLike = function(userId) {
  const existingLike = this.likes.find(like => like.userId.toString() === userId.toString());
  
  if (existingLike) {
    this.likes.pull(existingLike._id);
    this.statistics.likes -= 1;
  } else {
    this.likes.push({ userId });
    this.statistics.likes += 1;
  }
  
  return this.save();
};

module.exports = mongoose.model('ForumPost', forumPostSchema);
```