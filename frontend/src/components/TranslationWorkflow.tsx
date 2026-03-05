import React, { useState } from 'react';

interface TranslationWorkflowProps {
  contentId: string;
  sourceText: string;
}

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'bn', name: 'Bengali' },
  { code: 'mr', name: 'Marathi' },
  { code: 'gu', name: 'Gujarati' },
  { code: 'kn', name: 'Kannada' },
  { code: 'ml', name: 'Malayalam' },
  { code: 'pa', name: 'Punjabi' }
];

export const TranslationWorkflow: React.FC<TranslationWorkflowProps> = ({ contentId, sourceText }) => {
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [isTranslating, setIsTranslating] = useState(false);

  const toggleLanguage = (code: string) => {
    setSelectedLanguages(prev => 
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const translateContent = async () => {
    setIsTranslating(true);
    // Simulate translation - in production, call backend API
    const mockTranslations: Record<string, string> = {};
    selectedLanguages.forEach(lang => {
      mockTranslations[lang] = `[${lang.toUpperCase()}] ${sourceText.substring(0, 100)}...`;
    });
    setTimeout(() => {
      setTranslations(mockTranslations);
      setIsTranslating(false);
    }, 1500);
  };

  return (
    <div className="translation-workflow">
      <h3>Translation Settings</h3>
      <div className="language-selector">
        {LANGUAGES.map(lang => (
          <label key={lang.code}>
            <input type="checkbox" checked={selectedLanguages.includes(lang.code)} onChange={() => toggleLanguage(lang.code)} />
            {lang.name}
          </label>
        ))}
      </div>
      <button onClick={translateContent} disabled={!selectedLanguages.length || isTranslating}>
        {isTranslating ? 'Translating...' : 'Translate'}
      </button>
      {Object.entries(translations).map(([lang, text]) => (
        <div key={lang} className="translation-result">
          <h4>{LANGUAGES.find(l => l.code === lang)?.name}</h4>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
};
