'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Language, getTranslation, Translations } from './i18n';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof Translations) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('th');

  useEffect(() => {
    // Load saved language preference
    const savedLanguage = localStorage.getItem('kraijai-language') as Language;
    if (savedLanguage && (savedLanguage === 'th' || savedLanguage === 'en')) {
      setLanguageState(savedLanguage);
    } else {
      // Default to Thai
      setLanguageState('th');
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('kraijai-language', lang);
  };

  const t = (key: keyof Translations): string => {
    return getTranslation(language, key);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Language switcher component
export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="fixed top-4 left-4 z-50">
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm text-black dark:text-white p-1 rounded-lg shadow-lg border border-gray-200 dark:border-gray-600 flex items-center gap-1">
        <button
          onClick={() => setLanguage('th')}
          className={`px-2 py-1 rounded text-xs font-medium transition-all duration-150 ease-in-out ${
            language === 'th'
              ? 'bg-[#829aff] text-white shadow-sm'
              : 'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
          }`}
        >
          ไทย
        </button>
        <div className="w-px h-4 bg-gray-300 dark:bg-gray-600"></div>
        <button
          onClick={() => setLanguage('en')}
          className={`px-2 py-1 rounded text-xs font-medium transition-all duration-150 ease-in-out ${
            language === 'en'
              ? 'bg-[#829aff] text-white shadow-sm'
              : 'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
          }`}
        >
          EN
        </button>
      </div>
    </div>
  );
}; 