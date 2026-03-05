import React, { useState } from 'react';

interface FeedbackOptimizationProps {
  contentId: string;
  onFeedbackSubmit?: (feedback: FeedbackData) => void;
}

interface FeedbackData {
  rating: number;
  accuracy: number;
  relevance: number;
  quality: number;
  comments: string;
  improvements: string[];
}

export const FeedbackOptimization: React.FC<FeedbackOptimizationProps> = ({ contentId, onFeedbackSubmit }) => {
  const [feedback, setFeedback] = useState<FeedbackData>({
    rating: 0,
    accuracy: 0,
    relevance: 0,
    quality: 0,
    comments: '',
    improvements: []
  });
  const [submitted, setSubmitted] = useState(false);

  const StarRating = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map(star => (
        <span key={star} onClick={() => onChange(star)} className={star <= value ? 'filled' : ''}>
          ⭐
        </span>
      ))}
    </div>
  );

  const toggleImprovement = (improvement: string) => {
    setFeedback(prev => ({
      ...prev,
      improvements: prev.improvements.includes(improvement)
        ? prev.improvements.filter(i => i !== improvement)
        : [...prev.improvements, improvement]
    }));
  };

  const submitFeedback = () => {
    // Store feedback locally for now
    const feedbackHistory = JSON.parse(localStorage.getItem('feedbackHistory') || '[]');
    feedbackHistory.push({ contentId, ...feedback, timestamp: new Date().toISOString() });
    localStorage.setItem('feedbackHistory', JSON.stringify(feedbackHistory));
    
    onFeedbackSubmit?.(feedback);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <div className="feedback-optimization">
      <h3>Rate This Content</h3>
      
      <div className="rating-section">
        <label>Overall Rating</label>
        <StarRating value={feedback.rating} onChange={v => setFeedback(prev => ({ ...prev, rating: v }))} />
      </div>

      <div className="rating-section">
        <label>Accuracy</label>
        <StarRating value={feedback.accuracy} onChange={v => setFeedback(prev => ({ ...prev, accuracy: v }))} />
      </div>

      <div className="rating-section">
        <label>Relevance</label>
        <StarRating value={feedback.relevance} onChange={v => setFeedback(prev => ({ ...prev, relevance: v }))} />
      </div>

      <div className="rating-section">
        <label>Quality</label>
        <StarRating value={feedback.quality} onChange={v => setFeedback(prev => ({ ...prev, quality: v }))} />
      </div>

      <div className="improvement-suggestions">
        <label>Suggested Improvements</label>
        {['Better formatting', 'More examples', 'Simpler language', 'More details', 'Better structure'].map(imp => (
          <label key={imp}>
            <input type="checkbox" checked={feedback.improvements.includes(imp)} onChange={() => toggleImprovement(imp)} />
            {imp}
          </label>
        ))}
      </div>

      <div className="comments-section">
        <label>Additional Comments</label>
        <textarea value={feedback.comments} onChange={e => setFeedback(prev => ({ ...prev, comments: e.target.value }))} placeholder="Share your thoughts..." rows={4} />
      </div>

      <button onClick={submitFeedback} disabled={!feedback.rating}>
        Submit Feedback
      </button>

      {submitted && <div className="success-message">✅ Feedback submitted successfully!</div>}
    </div>
  );
};
