import React, { useState } from 'react';

interface SchedulingProps {
  contentId: string;
  onSchedule?: (schedule: ScheduleData) => void;
}

interface ScheduleData {
  publishDate: string;
  publishTime: string;
  platforms: string[];
  recurring: boolean;
  frequency?: string;
  endDate?: string;
  timezone: string;
}

export const AdvancedScheduling: React.FC<SchedulingProps> = ({ contentId, onSchedule }) => {
  const [schedule, setSchedule] = useState<ScheduleData>({
    publishDate: '',
    publishTime: '',
    platforms: [],
    recurring: false,
    timezone: 'Asia/Kolkata'
  });
  const [scheduledItems, setScheduledItems] = useState<any[]>([]);

  const PLATFORMS = ['Website', 'Facebook', 'Twitter', 'LinkedIn', 'Instagram', 'YouTube'];
  const TIMEZONES = ['Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo'];

  const togglePlatform = (platform: string) => {
    setSchedule(prev => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter(p => p !== platform)
        : [...prev.platforms, platform]
    }));
  };

  const scheduleContent = () => {
    const newSchedule = { ...schedule, contentId, id: Date.now() };
    const schedules = JSON.parse(localStorage.getItem('contentSchedules') || '[]');
    schedules.push(newSchedule);
    localStorage.setItem('contentSchedules', JSON.stringify(schedules));
    
    setScheduledItems([...scheduledItems, newSchedule]);
    onSchedule?.(schedule);
    
    // Reset form
    setSchedule({
      publishDate: '',
      publishTime: '',
      platforms: [],
      recurring: false,
      timezone: 'Asia/Kolkata'
    });
  };

  const deleteSchedule = (id: number) => {
    const schedules = JSON.parse(localStorage.getItem('contentSchedules') || '[]');
    const updated = schedules.filter((s: any) => s.id !== id);
    localStorage.setItem('contentSchedules', JSON.stringify(updated));
    setScheduledItems(scheduledItems.filter(s => s.id !== id));
  };

  return (
    <div className="advanced-scheduling">
      <h3>Schedule Content</h3>
      
      <div className="schedule-form">
        <div className="form-row">
          <div className="form-group">
            <label>Publish Date</label>
            <input type="date" value={schedule.publishDate} onChange={e => setSchedule(prev => ({ ...prev, publishDate: e.target.value }))} min={new Date().toISOString().split('T')[0]} />
          </div>
          
          <div className="form-group">
            <label>Publish Time</label>
            <input type="time" value={schedule.publishTime} onChange={e => setSchedule(prev => ({ ...prev, publishTime: e.target.value }))} />
          </div>
        </div>

        <div className="form-group">
          <label>Timezone</label>
          <select value={schedule.timezone} onChange={e => setSchedule(prev => ({ ...prev, timezone: e.target.value }))}>
            {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label>Platforms</label>
          <div className="platform-selector">
            {PLATFORMS.map(platform => (
              <label key={platform}>
                <input type="checkbox" checked={schedule.platforms.includes(platform)} onChange={() => togglePlatform(platform)} />
                {platform}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>
            <input type="checkbox" checked={schedule.recurring} onChange={e => setSchedule(prev => ({ ...prev, recurring: e.target.checked }))} />
            Recurring Schedule
          </label>
        </div>

        {schedule.recurring && (
          <>
            <div className="form-group">
              <label>Frequency</label>
              <select value={schedule.frequency} onChange={e => setSchedule(prev => ({ ...prev, frequency: e.target.value }))}>
                <option value="">Select frequency</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>End Date</label>
              <input type="date" value={schedule.endDate} onChange={e => setSchedule(prev => ({ ...prev, endDate: e.target.value }))} />
            </div>
          </>
        )}

        <button onClick={scheduleContent} disabled={!schedule.publishDate || !schedule.publishTime || !schedule.platforms.length}>
          Schedule Content
        </button>
      </div>

      {scheduledItems.length > 0 && (
        <div className="scheduled-list">
          <h4>Scheduled Publications</h4>
          {scheduledItems.map(item => (
            <div key={item.id} className="scheduled-item">
              <div>
                <strong>{item.publishDate} at {item.publishTime}</strong>
                <span> ({item.timezone})</span>
                <div className="platforms">{item.platforms.join(', ')}</div>
                {item.recurring && <span className="recurring-badge">🔄 {item.frequency}</span>}
              </div>
              <button onClick={() => deleteSchedule(item.id)} className="delete-btn">🗑️</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
