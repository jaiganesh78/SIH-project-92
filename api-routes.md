# API Routes and Controllers

## Authentication Routes (routes/auth.js)

```javascript
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('role')
    .optional()
    .isIn(['student', 'counselor', 'admin'])
    .withMessage('Invalid role specified')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, password, role = 'student' } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Create new user
    const user = new User({
      name,
      email,
      password,
      role
    });

    await user.save();

    // Generate JWT token
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '30d'
    });

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please enter a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Verify password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Update last active time
    user.lastActive = new Date();
    await user.save();

    // Generate JWT token
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '30d'
    });

    // Prepare user response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .select('-password')
      .populate('appointments', 'appointmentDate status type');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving user profile'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (optional - mainly for token blacklisting)
// @access  Private
router.post('/logout', auth, async (req, res) => {
  try {
    // Update last active time
    await User.findByIdAndUpdate(req.user.userId, {
      lastActive: new Date()
    });

    res.json({
      success: true,
      message: 'Logout successful'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during logout'
    });
  }
});

// @route   POST /api/auth/change-password
// @desc    Change user password
// @access  Private
router.post('/change-password', [
  auth,
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user.userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error changing password'
    });
  }
});

module.exports = router;
```

## Chat Routes (routes/chat.js)

```javascript
const express = require('express');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const AIService = require('../services/aiService');
const ChatSession = require('../models/ChatSession');
const User = require('../models/User');
const router = express.Router();

const aiService = new AIService();

// @route   POST /api/chat/message
// @desc    Send message to AI chatbot
// @access  Private (Students)
router.post('/message', [
  auth,
  body('message')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be between 1 and 2000 characters'),
  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { message, sessionId } = req.body;
    const userId = req.user.userId;

    // Generate session ID if not provided
    const currentSessionId = sessionId || `chat_${Date.now()}_${userId}`;

    // Process message through AI service
    const aiResponse = await aiService.processMessage(userId, message, currentSessionId);

    // Check if user needs immediate intervention
    if (aiResponse.crisisFlag) {
      // Log crisis event for tracking
      console.log(`🚨 Crisis detected for user ${userId}`);
      
      // Update user's risk assessment
      await User.findByIdAndUpdate(userId, {
        'mentalHealthData.riskLevel': 'high',
        'mentalHealthData.lastAssessment': new Date()
      });
    }

    res.json({
      success: true,
      sessionId: currentSessionId,
      response: aiResponse.response,
      intent: aiResponse.intent,
      confidence: aiResponse.confidence,
      suggestions: aiResponse.suggestions || [],
      escalated: aiResponse.escalated || false,
      crisisFlag: aiResponse.crisisFlag || false,
      emergencyContacts: aiResponse.emergencyContacts || null
    });

  } catch (error) {
    console.error('Chat message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing your message. Please try again.'
    });
  }
});

// @route   GET /api/chat/sessions
// @desc    Get user's chat sessions
// @access  Private
router.get('/sessions', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;

    const sessions = await ChatSession.find({ userId })
      .select('sessionId status startTime endTime duration')
      .sort({ startTime: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await ChatSession.countDocuments({ userId });

    res.json({
      success: true,
      sessions,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get chat sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving chat sessions'
    });
  }
});

// @route   GET /api/chat/session/:sessionId
// @desc    Get specific chat session with messages
// @access  Private
router.get('/session/:sessionId', auth, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    const session = await ChatSession.findOne({ 
      sessionId, 
      userId 
    }).select('messages sessionId status startTime endTime');

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found'
      });
    }

    res.json({
      success: true,
      session
    });

  } catch (error) {
    console.error('Get chat session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving chat session'
    });
  }
});

// @route   DELETE /api/chat/session/:sessionId
// @desc    Delete a chat session
// @access  Private
router.delete('/session/:sessionId', auth, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    const session = await ChatSession.findOne({ sessionId, userId });
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found'
      });
    }

    await ChatSession.findByIdAndDelete(session._id);

    res.json({
      success: true,
      message: 'Chat session deleted successfully'
    });

  } catch (error) {
    console.error('Delete chat session error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting chat session'
    });
  }
});

// @route   POST /api/chat/escalate/:sessionId
// @desc    Escalate chat to human counselor
// @access  Private
router.post('/escalate/:sessionId', auth, async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.userId;

    const session = await ChatSession.findOne({ sessionId, userId });
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Chat session not found'
      });
    }

    // Update session status
    session.status = 'escalated';
    session.escalationReason = 'User requested human counselor';
    await session.save();

    // Find available counselor
    const availableCounselor = await User.findOne({
      role: 'counselor',
      isActive: true
    }).select('name email specializations');

    // Create escalation notification (implement notification service)
    // await notificationService.notifyEscalation(session, availableCounselor);

    res.json({
      success: true,
      message: 'Session escalated to human counselor',
      counselor: availableCounselor ? {
        name: availableCounselor.name,
        specializations: availableCounselor.counselorProfile?.specializations || []
      } : null
    });

  } catch (error) {
    console.error('Escalate chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Error escalating chat session'
    });
  }
});

module.exports = router;
```

## Appointment Routes (routes/appointments.js)

```javascript
const express = require('express');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const router = express.Router();

// @route   POST /api/appointments
// @desc    Book a new appointment
// @access  Private (Students)
router.post('/', [
  auth,
  roleCheck(['student']),
  body('counselorId')
    .isMongoId()
    .withMessage('Valid counselor ID is required'),
  body('appointmentDate')
    .isISO8601()
    .withMessage('Valid appointment date is required'),
  body('type')
    .isIn(['video', 'audio', 'in-person', 'phone'])
    .withMessage('Invalid appointment type'),
  body('reason')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Reason cannot exceed 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      counselorId,
      appointmentDate,
      type = 'video',
      reason,
      isAnonymous = false,
      duration = 60
    } = req.body;

    const studentId = req.user.userId;

    // Verify counselor exists and is available
    const counselor = await User.findOne({
      _id: counselorId,
      role: 'counselor',
      isActive: true
    });

    if (!counselor) {
      return res.status(404).json({
        success: false,
        message: 'Counselor not found or unavailable'
      });
    }

    // Check if appointment time is in the future
    const appointmentTime = new Date(appointmentDate);
    if (appointmentTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Appointment time must be in the future'
      });
    }

    // Check for conflicts
    const existingAppointment = await Appointment.findOne({
      counselorId,
      appointmentDate: appointmentTime,
      status: { $in: ['scheduled', 'confirmed'] }
    });

    if (existingAppointment) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked'
      });
    }

    // Create new appointment
    const appointment = new Appointment({
      studentId,
      counselorId,
      appointmentDate: appointmentTime,
      type,
      reason,
      isAnonymous,
      duration,
      status: 'scheduled'
    });

    await appointment.save();

    // Populate counselor details for response
    await appointment.populate('counselorId', 'name counselorProfile.specializations');

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment
    });

  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error booking appointment'
    });
  }
});

// @route   GET /api/appointments
// @desc    Get user's appointments
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const userId = req.user.userId;
    const userRole = req.user.role;

    // Build query based on user role
    let query = {};
    if (userRole === 'student') {
      query.studentId = userId;
    } else if (userRole === 'counselor') {
      query.counselorId = userId;
    } else {
      // Admin can see all
      query = {};
    }

    // Add status filter if provided
    if (status) {
      query.status = status;
    }

    const appointments = await Appointment.find(query)
      .populate('studentId', 'name profile.university')
      .populate('counselorId', 'name counselorProfile.specializations')
      .sort({ appointmentDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments(query);

    // Filter sensitive information for anonymous appointments
    const filteredAppointments = appointments.map(apt => {
      const appointmentObj = apt.toObject();
      if (apt.isAnonymous && userRole !== 'counselor') {
        appointmentObj.studentId = {
          name: 'Anonymous Student',
          _id: apt.studentId._id
        };
      }
      return appointmentObj;
    });

    res.json({
      success: true,
      appointments: filteredAppointments,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });

  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving appointments'
    });
  }
});

// @route   PUT /api/appointments/:id/status
// @desc    Update appointment status
// @access  Private (Counselor, Admin)
router.put('/:id/status', [
  auth,
  roleCheck(['counselor', 'admin']),
  body('status')
    .isIn(['confirmed', 'cancelled', 'completed', 'no-show'])
    .withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const { status, notes } = req.body;
    const userId = req.user.userId;

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    // Check if user has permission to update this appointment
    if (req.user.role === 'counselor' && appointment.counselorId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own appointments'
      });
    }

    appointment.status = status;
    if (notes) {
      appointment.counselorNotes = notes;
    }

    await appointment.save();

    res.json({
      success: true,
      message: 'Appointment status updated',
      appointment
    });

  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating appointment status'
    });
  }
});

module.exports = router;
```