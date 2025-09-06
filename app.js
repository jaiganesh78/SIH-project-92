// Mental Health Platform JavaScript - Fixed Version

// Application data (from provided JSON)
const appData = {
  users: [
    {"id": 1, "name": "John Doe", "email": "john@college.edu", "role": "student", "joinDate": "2025-08-15"},
    {"id": 2, "name": "Dr. Sarah Smith", "email": "sarah@college.edu", "role": "counselor", "specialization": "Anxiety & Depression", "availability": ["Monday", "Wednesday", "Friday"]},
    {"id": 3, "name": "Admin User", "email": "admin@college.edu", "role": "admin"}
  ],
  appointments: [
    {"id": 1, "studentId": 1, "counselorId": 2, "date": "2025-09-10", "time": "14:00", "status": "confirmed", "type": "video"},
    {"id": 2, "studentId": 1, "counselorId": 2, "date": "2025-09-15", "time": "10:00", "status": "pending", "type": "in-person"}
  ],
  chatMessages: [
    {"id": 1, "sender": "user", "message": "I've been feeling really anxious about my exams", "timestamp": "2025-09-03T10:30:00"},
    {"id": 2, "sender": "bot", "message": "I understand exam anxiety can be overwhelming. Let's explore some coping strategies. Can you tell me what specifically about the exams is causing you the most worry?", "timestamp": "2025-09-03T10:30:15"}
  ],
  forumPosts: [
    {"id": 1, "topic": "Academic Stress", "title": "Struggling with upcoming finals", "content": "Anyone else feeling overwhelmed with the amount of studying needed?", "author": "Anonymous", "replies": 5, "timestamp": "2025-09-02T15:20:00"},
    {"id": 2, "topic": "Anxiety", "title": "Social anxiety in group projects", "content": "How do you handle speaking up in group discussions?", "author": "Anonymous", "replies": 3, "timestamp": "2025-09-01T11:45:00"}
  ],
  resources: [
    {"id": 1, "title": "Understanding Anxiety", "type": "video", "duration": "12:30", "category": "anxiety", "language": "English"},
    {"id": 2, "title": "Breathing Exercises for Stress", "type": "audio", "duration": "8:15", "category": "stress-relief", "language": "English"},
    {"id": 3, "title": "Depression Self-Assessment", "type": "assessment", "questions": 9, "category": "depression", "language": "English"},
    {"id": 4, "title": "Study Techniques for Better Focus", "type": "video", "duration": "15:45", "category": "academic-stress", "language": "English"},
    {"id": 5, "title": "Mindfulness Meditation Guide", "type": "audio", "duration": "20:00", "category": "mindfulness", "language": "English"}
  ],
  analytics: {
    totalUsers: 1245,
    activeUsers: 892,
    appointmentsThisMonth: 156,
    crisisAlerts: 3,
    mostAccessedResources: ["Anxiety Management", "Study Stress", "Sleep Hygiene"],
    monthlyTrends: [
      {"month": "Jun", "users": 1100, "appointments": 120, "chatSessions": 450},
      {"month": "Jul", "users": 1180, "appointments": 135, "chatSessions": 520},
      {"month": "Aug", "users": 1245, "appointments": 156, "chatSessions": 680}
    ]
  },
  counselors: [
    {"id": 2, "name": "Dr. Sarah Smith", "specialization": "Anxiety & Depression", "rating": 4.8, "experience": "8 years", "availability": "Monday, Wednesday, Friday 9AM-5PM"},
    {"id": 3, "name": "Dr. Michael Johnson", "specialization": "Academic Stress & ADHD", "rating": 4.9, "experience": "12 years", "availability": "Tuesday, Thursday 10AM-6PM"}
  ]
};

// Global state
let currentUser = null;
let currentSection = 'landing';
let selectedCounselorId = null;
let chatHistory = [...appData.chatMessages];

// AI Chat responses for demo
const aiResponses = {
  anxiety: [
    "I hear that you're feeling anxious. That's completely valid. Can you tell me more about what's triggering these feelings?",
    "Anxiety can feel overwhelming, but you're not alone. Let's try a quick breathing exercise - breathe in for 4 counts, hold for 4, and out for 4.",
    "It sounds like you're going through a tough time. Remember that seeking help is a sign of strength, not weakness."
  ],
  depression: [
    "I'm sorry you're feeling this way. Depression can make everything feel difficult. What has been the hardest part for you lately?",
    "Thank you for sharing that with me. It takes courage to talk about these feelings. Have you been able to do any activities you usually enjoy?",
    "These feelings are real and valid. Small steps can make a big difference - even just talking about it is a positive step."
  ],
  crisis: [
    "I'm very concerned about what you're sharing. Your safety is the most important thing right now. Would you like me to connect you with a counselor immediately?",
    "It sounds like you're in a lot of pain right now. Please know that you don't have to go through this alone. I'm here to help connect you with someone who can provide immediate support."
  ],
  general: [
    "I'm here to listen and support you. Can you tell me more about what's on your mind?",
    "That sounds challenging. How long have you been feeling this way?",
    "Thank you for sharing that with me. What kind of support do you think would be most helpful right now?",
    "It's completely normal to have these feelings, especially as a student. What's been your biggest stressor lately?"
  ]
};

// Crisis keywords for detection
const crisisKeywords = ['suicide', 'kill myself', 'end it all', 'not worth living', 'want to die', 'hurt myself', 'self-harm'];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
  setupEventListeners();
  renderChatHistory();
  renderForumPosts();
  renderResources();
  renderCounselors();
  
  // Set minimum date for appointments to today
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('appointmentDate');
  if (dateInput) {
    dateInput.min = today;
  }
});

function initializeApp() {
  // Check if user was previously logged in (demo purposes)
  const savedUser = localStorage.getItem('mindcare_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    showUserInterface();
  }
  
  // Initialize theme
  const savedTheme = localStorage.getItem('mindcare_theme');
  if (savedTheme) {
    document.documentElement.setAttribute('data-color-scheme', savedTheme);
    const themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
      themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }
  }
}

function setupEventListeners() {
  // Modal close listeners
  document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
      e.target.classList.add('hidden');
    }
  });
  
  // Mood tracking listeners
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const mood = this.getAttribute('data-mood');
      selectMood(mood);
    });
  });
  
  // Category filter listeners
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const category = this.getAttribute('data-category');
      const section = this.closest('.section').id;
      
      if (section === 'forum') {
        filterByCategory(category, 'forumPosts');
      } else if (section === 'resources') {
        filterByCategory(category, 'resourceGrid');
      }
    });
  });
}

// Authentication Functions
function login(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const role = document.getElementById('loginRole').value;
  
  // Demo authentication - find user by email and role
  const user = appData.users.find(u => u.email === email && u.role === role);
  
  if (user) {
    currentUser = user;
    localStorage.setItem('mindcare_user', JSON.stringify(currentUser));
    hideModal('loginModal');
    showUserInterface();
    showSuccess('Login successful!');
  } else {
    showError('Invalid credentials or role selection');
  }
}

function register(event) {
  event.preventDefault();
  // Demo registration
  hideModal('registerModal');
  showSuccess('Account created successfully! Please login to continue.');
  showModal('loginModal');
}

function logout() {
  localStorage.removeItem('mindcare_user');
  currentUser = null;
  showSection('landing');
  document.body.className = '';
  showSuccess('Logged out successfully');
}

function showUserInterface() {
  if (!currentUser) return;
  
  document.body.classList.add(`user-role-${currentUser.role}`);
  const userNameElement = document.getElementById('userName');
  if (userNameElement) {
    userNameElement.textContent = currentUser.name;
  }
  showSection('dashboard');
  
  if (currentUser.role === 'admin') {
    setTimeout(() => renderAdminCharts(), 100);
  } else if (currentUser.role === 'counselor') {
    renderCounselorSchedule();
  }
  
  renderUpcomingAppointments();
}

// Section Navigation - Fixed version
function showSection(sectionId) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(section => {
    section.classList.remove('active');
  });
  
  // Show target section
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }
  
  // Update navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const targetNavItem = document.querySelector(`[onclick="showSection('${sectionId}')"]`);
  if (targetNavItem) {
    targetNavItem.classList.add('active');
  }
  
  currentSection = sectionId;
  
  // Show/hide header based on section
  const header = document.getElementById('header');
  if (header) {
    if (sectionId === 'landing') {
      header.style.display = 'none';
    } else {
      header.style.display = 'block';
    }
  }
}

// Modal Functions - Fixed version
function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
  }
}

function hideModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
  }
}

// Notification Functions
function showSuccess(message) {
  showNotification(message, 'success');
}

function showError(message) {
  showNotification(message, 'error');
}

function showNotification(message, type) {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification--${type}`;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background: ${type === 'success' ? 'var(--color-success)' : 'var(--color-error)'};
    color: white;
    border-radius: var(--radius-base);
    z-index: 3000;
    transition: all 0.3s ease;
  `;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Chat Functions
function renderChatHistory() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;
  
  chatMessages.innerHTML = '';
  
  chatHistory.forEach(msg => {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${msg.sender}`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.innerHTML = `
      <p>${msg.message}</p>
      <div class="message-time">${formatTime(msg.timestamp)}</div>
    `;
    
    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
  });
  
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function sendMessage(event) {
  event.preventDefault();
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  
  if (!message) return;
  
  // Add user message
  const userMessage = {
    id: Date.now(),
    sender: 'user',
    message: message,
    timestamp: new Date().toISOString()
  };
  
  chatHistory.push(userMessage);
  input.value = '';
  
  // Check for crisis keywords
  const isCrisis = crisisKeywords.some(keyword => message.toLowerCase().includes(keyword));
  
  if (isCrisis) {
    const crisisWarning = document.getElementById('crisisWarning');
    if (crisisWarning) {
      crisisWarning.style.display = 'block';
    }
  }
  
  // Show typing indicator
  showTypingIndicator();
  
  // Generate AI response
  setTimeout(() => {
    hideTypingIndicator();
    const botResponse = generateAIResponse(message, isCrisis);
    const botMessage = {
      id: Date.now() + 1,
      sender: 'bot',
      message: botResponse,
      timestamp: new Date().toISOString()
    };
    
    chatHistory.push(botMessage);
    renderChatHistory();
  }, 1500);
  
  renderChatHistory();
}

function generateAIResponse(userMessage, isCrisis) {
  if (isCrisis) {
    return aiResponses.crisis[Math.floor(Math.random() * aiResponses.crisis.length)];
  }
  
  const message = userMessage.toLowerCase();
  
  if (message.includes('anxious') || message.includes('anxiety') || message.includes('worried')) {
    return aiResponses.anxiety[Math.floor(Math.random() * aiResponses.anxiety.length)];
  }
  
  if (message.includes('depressed') || message.includes('depression') || message.includes('sad')) {
    return aiResponses.depression[Math.floor(Math.random() * aiResponses.depression.length)];
  }
  
  return aiResponses.general[Math.floor(Math.random() * aiResponses.general.length)];
}

function showTypingIndicator() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'message bot';
  typingDiv.id = 'typing-indicator';
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  contentDiv.innerHTML = '<div class="typing-indicator">AI is typing...</div>';
  
  typingDiv.appendChild(contentDiv);
  chatMessages.appendChild(typingDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) {
    indicator.remove();
  }
}

function escalateToHuman() {
  const crisisWarning = document.getElementById('crisisWarning');
  if (crisisWarning) {
    crisisWarning.style.display = 'none';
  }
  showSuccess('Connecting you with a counselor now. Please stay on the line.');
  // In a real app, this would trigger immediate counselor connection
}

// Booking Functions
function renderCounselors() {
  const counselorList = document.getElementById('counselorList');
  if (!counselorList) return;
  
  counselorList.innerHTML = '';
  
  appData.counselors.forEach(counselor => {
    const counselorDiv = document.createElement('div');
    counselorDiv.className = 'counselor-card';
    counselorDiv.onclick = () => selectCounselor(counselor.id);
    
    counselorDiv.innerHTML = `
      <div class="counselor-name">${counselor.name}</div>
      <div class="counselor-specialization">${counselor.specialization}</div>
      <div class="counselor-rating">
        <span>⭐ ${counselor.rating}</span>
        <span>• ${counselor.experience}</span>
      </div>
      <div style="font-size: 12px; color: var(--color-text-secondary); margin-top: 8px;">
        ${counselor.availability}
      </div>
    `;
    
    counselorList.appendChild(counselorDiv);
  });
}

function selectCounselor(counselorId) {
  selectedCounselorId = counselorId;
  
  document.querySelectorAll('.counselor-card').forEach(card => {
    card.classList.remove('selected');
  });
  
  // Find the clicked counselor card
  const clickedCard = document.querySelector(`[onclick="selectCounselor(${counselorId})"]`);
  if (clickedCard) {
    clickedCard.classList.add('selected');
  }
}

function bookAppointment(event) {
  event.preventDefault();
  
  if (!selectedCounselorId) {
    showError('Please select a counselor first');
    return;
  }
  
  const appointmentType = document.getElementById('appointmentType').value;
  const appointmentDate = document.getElementById('appointmentDate').value;
  const appointmentTime = document.getElementById('appointmentTime').value;
  
  // Add appointment to data
  const newAppointment = {
    id: Date.now(),
    studentId: currentUser.id,
    counselorId: selectedCounselorId,
    date: appointmentDate,
    time: appointmentTime,
    status: 'pending',
    type: appointmentType
  };
  
  appData.appointments.push(newAppointment);
  renderUpcomingAppointments();
  
  showSuccess('Appointment booked successfully! You will receive a confirmation email shortly.');
  
  // Reset form
  event.target.reset();
  selectedCounselorId = null;
  document.querySelectorAll('.counselor-card').forEach(card => {
    card.classList.remove('selected');
  });
}

function renderUpcomingAppointments() {
  const appointmentList = document.getElementById('appointmentList');
  if (!appointmentList || !currentUser) return;
  
  const userAppointments = appData.appointments.filter(apt => apt.studentId === currentUser.id);
  
  if (userAppointments.length === 0) {
    appointmentList.innerHTML = '<p style="color: var(--color-text-secondary);">No upcoming appointments</p>';
    return;
  }
  
  appointmentList.innerHTML = '';
  
  userAppointments.forEach(appointment => {
    const counselor = appData.counselors.find(c => c.id === appointment.counselorId);
    const appointmentDiv = document.createElement('div');
    appointmentDiv.className = 'appointment-item';
    
    appointmentDiv.innerHTML = `
      <div class="appointment-header">
        <div class="appointment-date">${formatDate(appointment.date)} at ${appointment.time}</div>
        <span class="status status--${appointment.status === 'confirmed' ? 'success' : 'warning'}">${appointment.status}</span>
      </div>
      <div class="appointment-details">
        <div>With: ${counselor?.name || 'Unknown Counselor'}</div>
        <div>Type: ${appointment.type}</div>
      </div>
    `;
    
    appointmentList.appendChild(appointmentDiv);
  });
}

// Forum Functions
function renderForumPosts() {
  const forumPosts = document.getElementById('forumPosts');
  if (!forumPosts) return;
  
  forumPosts.innerHTML = '';
  
  appData.forumPosts.forEach(post => {
    const postDiv = document.createElement('div');
    postDiv.className = 'forum-post';
    postDiv.setAttribute('data-category', post.topic.toLowerCase().replace(' ', '-'));
    
    postDiv.innerHTML = `
      <div class="post-header">
        <div>
          <div class="post-title">${post.title}</div>
          <div class="post-meta">
            <span class="status status--info">${post.topic}</span>
            <span>by ${post.author}</span>
            <span>${formatTime(post.timestamp)}</span>
          </div>
        </div>
      </div>
      <div class="post-content">${post.content}</div>
      <div class="post-stats">
        <span>💬 ${post.replies} replies</span>
        <span>👍 Like</span>
        <span>🚨 Report</span>
      </div>
    `;
    
    forumPosts.appendChild(postDiv);
  });
}

function createPost(event) {
  event.preventDefault();
  hideModal('newPostModal');
  showSuccess('Your post has been created and is pending moderation.');
  event.target.reset();
}

// Resource Functions
function renderResources() {
  const resourceGrid = document.getElementById('resourceGrid');
  if (!resourceGrid) return;
  
  resourceGrid.innerHTML = '';
  
  appData.resources.forEach(resource => {
    const resourceDiv = document.createElement('div');
    resourceDiv.className = 'resource-card';
    resourceDiv.setAttribute('data-category', resource.category);
    
    const icon = getResourceIcon(resource.type);
    
    resourceDiv.innerHTML = `
      <div class="resource-thumbnail">${icon}</div>
      <div class="resource-content">
        <div class="resource-title">${resource.title}</div>
        <div class="resource-meta">
          <span class="resource-type">${resource.type}</span>
          <span>${resource.duration || (resource.questions ? resource.questions + ' questions' : '')}</span>
        </div>
      </div>
    `;
    
    resourceDiv.onclick = () => openResource(resource);
    resourceGrid.appendChild(resourceDiv);
  });
}

function getResourceIcon(type) {
  const icons = {
    video: '🎥',
    audio: '🎧',
    assessment: '📋',
    guide: '📖'
  };
  return icons[type] || '📄';
}

function openResource(resource) {
  if (resource.type === 'assessment') {
    showSuccess('Opening self-assessment tool...');
  } else {
    showSuccess(`Opening ${resource.title}...`);
  }
  // In a real app, this would open the actual resource
}

// Admin Functions
function renderAdminCharts() {
  // Trends Chart
  const trendsCtx = document.getElementById('trendsChart')?.getContext('2d');
  if (trendsCtx) {
    new Chart(trendsCtx, {
      type: 'line',
      data: {
        labels: appData.analytics.monthlyTrends.map(t => t.month),
        datasets: [{
          label: 'Users',
          data: appData.analytics.monthlyTrends.map(t => t.users),
          borderColor: '#1FB8CD',
          backgroundColor: 'rgba(31, 184, 205, 0.1)',
          tension: 0.4
        }, {
          label: 'Appointments',
          data: appData.analytics.monthlyTrends.map(t => t.appointments),
          borderColor: '#FFC185',
          backgroundColor: 'rgba(255, 193, 133, 0.1)',
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
          }
        }
      }
    });
  }
  
  // Resources Chart
  const resourcesCtx = document.getElementById('resourcesChart')?.getContext('2d');
  if (resourcesCtx) {
    new Chart(resourcesCtx, {
      type: 'doughnut',
      data: {
        labels: appData.analytics.mostAccessedResources,
        datasets: [{
          data: [35, 25, 20, 15, 5],
          backgroundColor: ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F']
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
          }
        }
      }
    });
  }
}

// Counselor Functions
function renderCounselorSchedule() {
  const counselorSchedule = document.getElementById('counselorSchedule');
  if (!counselorSchedule || !currentUser) return;
  
  const counselorAppointments = appData.appointments.filter(apt => apt.counselorId === currentUser.id);
  
  if (counselorAppointments.length === 0) {
    counselorSchedule.innerHTML = '<p style="color: var(--color-text-secondary);">No appointments scheduled for today</p>';
    return;
  }
  
  counselorSchedule.innerHTML = '';
  
  counselorAppointments.forEach(appointment => {
    const student = appData.users.find(u => u.id === appointment.studentId);
    const scheduleDiv = document.createElement('div');
    scheduleDiv.className = 'schedule-item';
    
    scheduleDiv.innerHTML = `
      <div class="schedule-time">${appointment.time}</div>
      <div class="schedule-patient">Patient: ${student?.name || 'Anonymous'}</div>
      <div style="font-size: 12px; color: var(--color-text-secondary); margin-top: 4px;">
        Type: ${appointment.type} • Status: ${appointment.status}
      </div>
    `;
    
    counselorSchedule.appendChild(scheduleDiv);
  });
}

// Mood Tracking
function selectMood(mood) {
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.classList.remove('selected');
  });
  
  event.target.classList.add('selected');
  
  setTimeout(() => {
    showSuccess(`Mood logged: ${mood}. Thank you for checking in!`);
  }, 500);
}

// Theme Toggle
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-color-scheme');
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  
  document.documentElement.setAttribute('data-color-scheme', newTheme);
  
  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
  }
  
  localStorage.setItem('mindcare_theme', newTheme);
}

// Category filtering
function filterByCategory(category, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  
  const items = container.children;
  
  // Update active button
  const parentSection = container.closest('.section');
  const categoryButtons = parentSection.querySelectorAll('.category-btn');
  categoryButtons.forEach(btn => {
    btn.classList.remove('active');
  });
  
  event.target.classList.add('active');
  
  // Filter items
  Array.from(items).forEach(item => {
    if (category === 'all') {
      item.style.display = 'block';
    } else {
      const itemCategory = item.getAttribute('data-category');
      item.style.display = itemCategory === category ? 'block' : 'none';
    }
  });
}

// Utility Functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Make functions globally available for onclick attributes
window.showSection = showSection;
window.showModal = showModal;
window.hideModal = hideModal;
window.login = login;
window.register = register;
window.logout = logout;
window.sendMessage = sendMessage;
window.escalateToHuman = escalateToHuman;
window.selectCounselor = selectCounselor;
window.bookAppointment = bookAppointment;
window.createPost = createPost;
window.toggleTheme = toggleTheme;