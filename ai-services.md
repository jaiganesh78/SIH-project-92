# AI Integration Services

## AI Chatbot Service (services/aiService.js)

```javascript
const OpenAI = require('openai');
const { CrisisDetector } = require('../ai-services/crisis_detector');
const { IntentClassifier } = require('../ai-services/intent_classifier');
const ChatSession = require('../models/ChatSession');
const User = require('../models/User');

class AIService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    
    this.crisisDetector = new CrisisDetector();
    this.intentClassifier = new IntentClassifier();
    
    // Mental health intervention templates
    this.interventions = {
      anxiety: [
        "Let's try a breathing exercise. Breathe in for 4 counts, hold for 4, exhale for 4.",
        "What specific thoughts are making you feel anxious right now?",
        "Remember: anxiety is temporary. You've gotten through difficult times before."
      ],
      depression: [
        "Thank you for sharing this with me. Your feelings are valid.",
        "What's one small thing you could do today that might bring you a moment of peace?",
        "Depression can make everything feel overwhelming. Let's break this down into smaller steps."
      ],
      stress: [
        "Stress is your body's way of responding to demands. Let's find healthy ways to manage it.",
        "What are the main sources of stress in your life right now?",
        "Here's a quick grounding technique: Name 5 things you can see, 4 you can touch, 3 you can hear."
      ]
    };
  }

  async processMessage(userId, message, sessionId) {
    try {
      // 1. Crisis Detection - Priority Check
      const crisisResult = await this.crisisDetector.analyze(message);
      
      if (crisisResult.isCrisis) {
        return await this.handleCrisis(userId, message, sessionId, crisisResult);
      }

      // 2. Intent Classification
      const intent = await this.intentClassifier.classify(message);
      
      // 3. Generate Contextual Response
      const response = await this.generateResponse(userId, message, intent, sessionId);
      
      // 4. Save to chat session
      await this.saveChatMessage(userId, sessionId, message, response, intent, crisisResult);
      
      return {
        response: response.content,
        intent: intent.category,
        confidence: intent.confidence,
        escalated: false,
        crisisFlag: false,
        suggestions: response.suggestions || []
      };

    } catch (error) {
      console.error('AI Service Error:', error);
      return {
        response: "I'm having trouble processing your message right now. Would you like to speak with a human counselor?",
        intent: 'error',
        confidence: 0,
        escalated: false,
        crisisFlag: false
      };
    }
  }

  async generateResponse(userId, message, intent, sessionId) {
    try {
      // Get user context and chat history
      const user = await User.findById(userId).select('mentalHealthData preferences profile');
      const chatHistory = await this.getChatHistory(sessionId);
      
      // Build context-aware prompt
      const systemPrompt = this.buildSystemPrompt(user, intent);
      const conversationHistory = this.buildConversationHistory(chatHistory);
      
      const completion = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4',
        messages: [
          { role: 'system', content: systemPrompt },
          ...conversationHistory,
          { role: 'user', content: message }
        ],
        max_tokens: 300,
        temperature: 0.7,
      });

      const response = completion.choices[0].message.content;
      
      // Add intervention suggestions based on intent
      const suggestions = this.getSuggestions(intent.category);
      
      return {
        content: response,
        suggestions: suggestions
      };

    } catch (error) {
      console.error('OpenAI API Error:', error);
      return {
        content: this.getFallbackResponse(intent.category),
        suggestions: this.getSuggestions(intent.category)
      };
    }
  }

  buildSystemPrompt(user, intent) {
    const basePrompt = `You are MindCare Assistant, a compassionate AI counselor for college students. 
    
    GUIDELINES:
    - Be empathetic, non-judgmental, and supportive
    - Use active listening techniques
    - Provide evidence-based coping strategies  
    - Ask thoughtful follow-up questions
    - Encourage professional help when appropriate
    - Keep responses concise but meaningful (2-3 sentences)
    - Never provide medical diagnoses or prescribe medication
    
    CRISIS PROTOCOL:
    - If user mentions self-harm, suicide, or emergency situations, immediately escalate
    - Provide crisis hotline numbers: National Suicide Prevention Lifeline: 988
    `;

    // Add user context if available
    if (user) {
      let context = `\nUSER CONTEXT:\n`;
      if (user.profile.age) context += `- Age: ${user.profile.age}\n`;
      if (user.profile.university) context += `- University: ${user.profile.university}\n`;
      if (user.mentalHealthData.riskLevel) context += `- Risk Level: ${user.mentalHealthData.riskLevel}\n`;
      if (user.preferences.language) context += `- Language: ${user.preferences.language}\n`;
      
      return basePrompt + context;
    }

    return basePrompt;
  }

  buildConversationHistory(chatHistory) {
    return chatHistory.slice(-6).map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.content
    }));
  }

  async handleCrisis(userId, message, sessionId, crisisResult) {
    // 1. Update user risk level
    await User.findByIdAndUpdate(userId, {
      'mentalHealthData.riskLevel': 'high',
      'mentalHealthData.crisisHistory': {
        $push: {
          date: new Date(),
          severity: crisisResult.severity,
          resolved: false
        }
      }
    });

    // 2. Generate crisis response
    const crisisResponse = this.generateCrisisResponse(crisisResult.type);

    // 3. Alert administrators/counselors
    await this.alertCrisisTeam(userId, message, crisisResult);

    // 4. Save crisis session
    await this.saveChatMessage(userId, sessionId, message, crisisResponse, 
      { category: 'crisis', confidence: 1.0 }, crisisResult);

    return {
      response: crisisResponse,
      intent: 'crisis',
      confidence: 1.0,
      escalated: true,
      crisisFlag: true,
      emergencyContacts: {
        suicide: '988',
        crisis: '1-800-273-8255',
        emergency: '911'
      }
    };
  }

  generateCrisisResponse(crisisType) {
    const responses = {
      suicide: "I'm very concerned about what you've shared. You don't have to face this alone. Please reach out to the National Suicide Prevention Lifeline at 988 or text 'HELLO' to 741741. I'm also connecting you with a counselor right now.",
      self_harm: "I hear that you're in pain. Hurting yourself isn't the answer, and there are people who want to help. Please call 988 or visit your nearest emergency room if you're in immediate danger.",
      substance: "Thank you for sharing this with me. Substance use can be a way of coping with difficult emotions. Let's get you connected with appropriate support. Have you considered speaking with a counselor about this?",
      abuse: "I'm sorry you're going through this. What you've shared is very serious, and you deserve support and safety. Please consider contacting the National Domestic Violence Hotline at 1-800-799-7233."
    };

    return responses[crisisType] || responses.suicide;
  }

  async alertCrisisTeam(userId, message, crisisResult) {
    // Implementation for alerting crisis response team
    // This could include email notifications, SMS alerts, etc.
    console.log(`🚨 CRISIS ALERT: User ${userId} needs immediate attention`);
    
    // Add to crisis queue for immediate counselor assignment
    // await CrisisQueue.create({ userId, message, severity: crisisResult.severity });
  }

  getFallbackResponse(category) {
    const fallbacks = {
      anxiety: "I understand you're feeling anxious. That's a very common experience for students. Would you like to try a quick breathing exercise, or would you prefer to talk about what's causing these feelings?",
      depression: "Thank you for trusting me with your feelings. Depression can feel overwhelming, but you're taking a positive step by reaching out. What's been the most challenging part of your day today?",
      stress: "It sounds like you're dealing with a lot right now. Stress is your mind and body's way of responding to pressure. What's the biggest source of stress in your life at the moment?",
      academic: "Academic pressure can feel intense. Remember that your worth isn't defined by your grades. What specific academic challenges are you facing right now?",
      default: "I hear you, and I want to help. Can you tell me a bit more about what you're experiencing right now?"
    };

    return fallbacks[category] || fallbacks.default;
  }

  getSuggestions(category) {
    const suggestions = {
      anxiety: [
        "Try the 4-7-8 breathing technique",
        "Practice progressive muscle relaxation",
        "Schedule a counseling session",
        "Explore mindfulness resources"
      ],
      depression: [
        "Connect with a counselor",
        "Try mood tracking exercises", 
        "Explore peer support groups",
        "Learn about depression resources"
      ],
      stress: [
        "Learn time management techniques",
        "Practice stress-reduction exercises",
        "Schedule regular breaks",
        "Explore study strategies"
      ]
    };

    return suggestions[category] || suggestions.stress;
  }

  async getChatHistory(sessionId) {
    const session = await ChatSession.findOne({ sessionId }).select('messages');
    return session ? session.messages : [];
  }

  async saveChatMessage(userId, sessionId, userMessage, botResponse, intent, crisisResult) {
    try {
      let session = await ChatSession.findOne({ sessionId });
      
      if (!session) {
        session = new ChatSession({
          userId,
          sessionId,
          messages: []
        });
      }

      // Add user message
      session.messages.push({
        sender: 'user',
        content: userMessage,
        timestamp: new Date(),
        metadata: {
          intent: intent.category,
          confidence: intent.confidence
        }
      });

      // Add bot response
      session.messages.push({
        sender: 'bot',
        content: botResponse,
        timestamp: new Date(),
        metadata: {
          intent: intent.category,
          confidence: intent.confidence,
          escalated: crisisResult ? crisisResult.isCrisis : false,
          crisisFlag: crisisResult ? crisisResult.isCrisis : false
        }
      });

      // Update risk assessment if crisis detected
      if (crisisResult && crisisResult.isCrisis) {
        session.riskAssessment = {
          overallRisk: 'high',
          suicidalIdeation: crisisResult.type === 'suicide',
          selfHarm: crisisResult.type === 'self_harm',
          severity: crisisResult.severity
        };
        session.status = 'escalated';
      }

      await session.save();
      return session;
    } catch (error) {
      console.error('Error saving chat message:', error);
    }
  }
}

module.exports = AIService;
```

## Crisis Detection AI (ai-services/crisis_detector.py)

```python
import re
import json
from typing import Dict, List, Tuple
import numpy as np
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification

class CrisisDetector:
    def __init__(self):
        # Initialize pre-trained model for mental health crisis detection
        self.classifier = pipeline(
            "text-classification",
            model="martin-ha/toxic-comment-model",  # Replace with specialized mental health model
            tokenizer="martin-ha/toxic-comment-model"
        )
        
        # Crisis keywords and phrases
        self.crisis_patterns = {
            'suicide': [
                r'\b(kill myself|end my life|suicide|suicidal|don\'t want to live)\b',
                r'\b(better off dead|no point living|want to die)\b',
                r'\b(suicide plan|how to kill|end it all)\b'
            ],
            'self_harm': [
                r'\b(cut myself|cutting|self harm|self-harm|hurt myself)\b',
                r'\b(razor|blade|burning myself|self injury)\b'
            ],
            'substance': [
                r'\b(overdose|pills to die|drink to forget|high to escape)\b',
                r'\b(substance abuse|addiction|can\'t stop using)\b'
            ],
            'abuse': [
                r'\b(being hurt|someone hurts me|afraid of|being abused)\b',
                r'\b(unsafe at home|violence|physical abuse)\b'
            ]
        }
        
        # Severity indicators
        self.severity_words = {
            'high': ['immediately', 'right now', 'today', 'tonight', 'can\'t take it'],
            'medium': ['soon', 'thinking about', 'considering', 'planning'],
            'low': ['sometimes think', 'wonder if', 'cross my mind']
        }

    def analyze(self, text: str) -> Dict:
        """
        Analyze text for crisis indicators
        
        Returns:
            Dict with keys: isCrisis, type, severity, confidence, triggers
        """
        text_lower = text.lower()
        
        # Check for crisis patterns
        crisis_type = None
        matched_patterns = []
        
        for crisis_category, patterns in self.crisis_patterns.items():
            for pattern in patterns:
                if re.search(pattern, text_lower, re.IGNORECASE):
                    crisis_type = crisis_category
                    matched_patterns.append(pattern)
                    break
            if crisis_type:
                break
        
        if not crisis_type:
            return {
                'isCrisis': False,
                'type': None,
                'severity': 'low',
                'confidence': 0.0,
                'triggers': []
            }
        
        # Determine severity
        severity = self._calculate_severity(text_lower)
        
        # Calculate confidence score
        confidence = self._calculate_confidence(text, matched_patterns)
        
        return {
            'isCrisis': True,
            'type': crisis_type,
            'severity': severity,
            'confidence': confidence,
            'triggers': matched_patterns
        }
    
    def _calculate_severity(self, text: str) -> str:
        """Calculate severity based on urgency indicators"""
        for severity, words in self.severity_words.items():
            for word in words:
                if word in text:
                    return severity
        return 'medium'  # Default if no specific indicators
    
    def _calculate_confidence(self, text: str, patterns: List[str]) -> float:
        """Calculate confidence score for crisis detection"""
        base_confidence = 0.7  # Base confidence for pattern match
        
        # Increase confidence based on:
        # - Multiple pattern matches
        # - Text length and context
        # - Specific urgent words
        
        confidence = base_confidence
        confidence += min(len(patterns) * 0.1, 0.2)  # Multiple patterns
        
        urgent_words = ['help', 'please', 'emergency', 'now', 'immediate']
        urgent_count = sum(1 for word in urgent_words if word in text.lower())
        confidence += min(urgent_count * 0.05, 0.1)
        
        return min(confidence, 1.0)

# Example usage for Node.js integration
if __name__ == "__main__":
    import sys
    import json
    
    if len(sys.argv) > 1:
        text = sys.argv[1]
        detector = CrisisDetector()
        result = detector.analyze(text)
        print(json.dumps(result))
```

## Intent Classification (ai-services/intent_classifier.py)

```python
import json
import sys
from typing import Dict, List
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
import joblib
import numpy as np

class IntentClassifier:
    def __init__(self):
        # Mental health intent categories
        self.intents = {
            'anxiety': [
                'worried', 'anxious', 'nervous', 'panic', 'fear', 'scared', 
                'stress', 'overwhelmed', 'racing thoughts', 'can\'t breathe'
            ],
            'depression': [
                'sad', 'depressed', 'hopeless', 'empty', 'numb', 'alone',
                'worthless', 'tired', 'exhausted', 'no energy', 'unmotivated'
            ],
            'academic_stress': [
                'exam', 'test', 'grades', 'assignment', 'study', 'pressure',
                'deadline', 'performance', 'academic', 'school', 'college'
            ],
            'relationships': [
                'friends', 'family', 'relationship', 'boyfriend', 'girlfriend',
                'lonely', 'social', 'conflict', 'argument', 'breakup'
            ],
            'self_care': [
                'sleep', 'eating', 'exercise', 'health', 'routine', 'habits',
                'self-care', 'wellness', 'balance', 'mindfulness'
            ],
            'identity': [
                'who am i', 'purpose', 'direction', 'future', 'career',
                'identity', 'self-worth', 'confidence', 'self-esteem'
            ],
            'coping': [
                'help', 'cope', 'manage', 'deal with', 'handle', 'support',
                'advice', 'strategies', 'techniques', 'resources'
            ]
        }
        
        # Build keyword-based classifier
        self.vectorizer = TfidfVectorizer(
            max_features=1000,
            stop_words='english',
            ngram_range=(1, 2)
        )
        
        self._train_classifier()
    
    def _train_classifier(self):
        """Train a simple classifier based on keyword patterns"""
        training_texts = []
        training_labels = []
        
        # Create training data from keyword patterns
        for intent, keywords in self.intents.items():
            for keyword in keywords:
                # Create variations of sentences with these keywords
                variations = [
                    f"I feel {keyword}",
                    f"I am {keyword}",
                    f"I have been {keyword}",
                    f"I'm dealing with {keyword}",
                    keyword
                ]
                training_texts.extend(variations)
                training_labels.extend([intent] * len(variations))
        
        # Fit vectorizer and classifier
        X = self.vectorizer.fit_transform(training_texts)
        self.classifier = MultinomialNB()
        self.classifier.fit(X, training_labels)
    
    def classify(self, text: str) -> Dict:
        """
        Classify the intent of user message
        
        Returns:
            Dict with keys: category, confidence, keywords_matched
        """
        text_lower = text.lower()
        
        # Keyword-based classification with confidence
        category_scores = {}
        matched_keywords = {}
        
        for category, keywords in self.intents.items():
            score = 0
            category_keywords = []
            
            for keyword in keywords:
                if keyword in text_lower:
                    score += 1
                    category_keywords.append(keyword)
            
            if score > 0:
                category_scores[category] = score / len(keywords)  # Normalize
                matched_keywords[category] = category_keywords
        
        # Use ML classifier as backup
        try:
            X = self.vectorizer.transform([text])
            ml_probabilities = self.classifier.predict_proba(X)[0]
            ml_classes = self.classifier.classes_
            
            # Combine keyword-based and ML scores
            for i, cls in enumerate(ml_classes):
                if cls in category_scores:
                    category_scores[cls] = (category_scores[cls] + ml_probabilities[i]) / 2
                else:
                    category_scores[cls] = ml_probabilities[i] * 0.5  # Lower weight for ML-only
        except:
            pass  # Fall back to keyword-based only
        
        # Determine best category
        if not category_scores:
            return {
                'category': 'general',
                'confidence': 0.3,
                'keywords_matched': []
            }
        
        best_category = max(category_scores.keys(), key=lambda k: category_scores[k])
        confidence = min(category_scores[best_category], 1.0)
        
        return {
            'category': best_category,
            'confidence': confidence,
            'keywords_matched': matched_keywords.get(best_category, [])
        }

# Example usage for Node.js integration
if __name__ == "__main__":
    if len(sys.argv) > 1:
        text = sys.argv[1]
        classifier = IntentClassifier()
        result = classifier.classify(text)
        print(json.dumps(result))
```