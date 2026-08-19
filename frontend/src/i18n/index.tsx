/**
 * Internationalization (i18n) Configuration
 * Supports Persian (Farsi) and English
 */
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'fa' | 'en';

export interface Translations {
  [key: string]: string | Translations;
}

const translations: Record<Language, Translations> = {
  fa: {
    common: {
      save: 'ذخیره',
      cancel: 'لغو',
      delete: 'حذف',
      edit: 'ویرایش',
      create: 'ایجاد',
      search: 'جستجو',
      filter: 'فیلتر',
      export: 'خروجی',
      import: 'ورودی',
      loading: 'در حال بارگذاری...',
      error: 'خطا',
      success: 'موفق',
      warning: 'هشدار',
      info: 'اطلاعات',
    },
    dashboard: {
      title: 'داشبورد',
      overview: 'نمای کلی',
      realTime: 'زمان واقعی',
      historical: 'تاریخی',
    },
    sensor: {
      title: 'داده‌های سنسور',
      rigId: 'شناسه Rig',
      depth: 'عمق',
      wob: 'وزن روی مته',
      rpm: 'دور بر دقیقه',
      torque: 'گشتاور',
      pressure: 'فشار',
      temperature: 'دما',
    },
    predictions: {
      title: 'پیش‌بینی‌ها',
      rul: 'پیش‌بینی RUL',
      anomaly: 'تشخیص آنومالی',
      model: 'مدل',
      selectModel: 'انتخاب مدل',
    },
    maintenance: {
      title: 'تعمیر و نگهداری',
      alerts: 'هشدارها',
      schedules: 'برنامه‌ها',
      severity: 'شدت',
      critical: 'بحرانی',
      high: 'بالا',
      medium: 'متوسط',
      low: 'پایین',
    },
    auth: {
      login: 'ورود',
      logout: 'خروج',
      username: 'نام کاربری',
      password: 'رمز عبور',
      rememberMe: 'مرا به خاطر بسپار',
    },
    nav: {
      appName: 'آی-دریل',
      tagline: 'سامانه هوشمند کنترل حفاری',
      display: 'نمایش',
      gauge: 'گیج',
      sensor: 'سنسور',
      realTimeMonitoring: 'پایش لحظه‌ای',
      checklist: 'چک‌لیست',
      alarmSystems: 'سامانه هشدار',
      control: 'کنترل',
      graphAnalysis: 'تحلیل نمودار',
      analysis3d: 'تحلیل سه‌بعدی',
      reporting: 'گزارش‌گیری',
      connection: 'اتصال',
      dataLoggers: 'ثبات‌های داده',
      databases: 'پایگاه‌های داده',
      pdm: 'نگهداری پیش‌بینانه',
      lwdMwd: 'ابزارهای LWD/MWD',
      equipment: 'پایش تجهیزات',
      scadaData: 'داده خام SCADA/PLC',
      userGuide: 'راهنما',
      admin: 'مدیریت',
      adminDashboard: 'داشبورد مدیریت',
      engineerDashboard: 'داشبورد مهندسی',
      loginSwitchUser: 'ورود / تغییر کاربر',
      accessDenied: 'دسترسی مجاز نیست',
      accessDeniedMessage: 'نقش فعلی ({{role}}) اجازه دسترسی به این بخش را ندارد.',
      roleViewer: 'بیننده',
      roleOperator: 'اپراتور',
      roleEngineer: 'مهندس',
      roleMaintenance: 'نگهداری و تعمیرات',
    },
    status: {
      connected: 'متصل',
      connecting: 'در حال اتصال...',
      disconnected: 'قطع شده',
      demoMode: 'حالت نمایشی',
      simulatedData: 'داده شبیه‌سازی‌شده',
      connectedSimulated: 'متصل (شبیه‌سازی‌شده)',
    },
    rigConfig: {
      rigType: 'نوع دکل',
      operationType: 'نوع عملیات',
      rigTypeOnshore: 'خشکی',
      rigTypeOffshore: 'دریایی',
      rigTypeWorkover: 'تعمیراتی',
      operationTypeProduction: 'بهره‌برداری',
      operationTypeWorkover: 'تعمیراتی',
      operationTypeAcidizing: 'اسید زنی',
      operationTypeDevelopment: 'توسعه‌ای',
      operationTypeObservation: 'مشاهده‌ای',
    },
  },
  en: {
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create',
      search: 'Search',
      filter: 'Filter',
      export: 'Export',
      import: 'Import',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      warning: 'Warning',
      info: 'Info',
    },
    dashboard: {
      title: 'Dashboard',
      overview: 'Overview',
      realTime: 'Real-time',
      historical: 'Historical',
    },
    sensor: {
      title: 'Sensor Data',
      rigId: 'Rig ID',
      depth: 'Depth',
      wob: 'Weight on Bit',
      rpm: 'RPM',
      torque: 'Torque',
      pressure: 'Pressure',
      temperature: 'Temperature',
    },
    predictions: {
      title: 'Predictions',
      rul: 'RUL Prediction',
      anomaly: 'Anomaly Detection',
      model: 'Model',
      selectModel: 'Select Model',
    },
    maintenance: {
      title: 'Maintenance',
      alerts: 'Alerts',
      schedules: 'Schedules',
      severity: 'Severity',
      critical: 'Critical',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    auth: {
      login: 'Login',
      logout: 'Logout',
      username: 'Username',
      password: 'Password',
      rememberMe: 'Remember Me',
    },
    nav: {
      appName: 'i-Drill',
      tagline: 'Intelligent Drilling Control System',
      display: 'Display',
      gauge: 'Gauge',
      sensor: 'SENSOR',
      realTimeMonitoring: 'REAL_TIME_M',
      checklist: 'Checklist',
      alarmSystems: 'Alarm Systems',
      control: 'Control',
      graphAnalysis: 'Graph_Analysis',
      analysis3d: '3D_Analysis_OP',
      reporting: 'Reporting',
      connection: 'Connection',
      dataLoggers: 'Data Loggers',
      databases: 'Databases',
      pdm: 'PDM',
      lwdMwd: 'LWD/MWD',
      equipment: 'Equipment',
      scadaData: 'SCADA/PLC Raw Data',
      userGuide: 'User Guide',
      admin: 'Admin',
      adminDashboard: 'Admin Dashboard',
      engineerDashboard: 'Engineer Dashboard',
      loginSwitchUser: 'Login / Switch User',
      accessDenied: 'Access Denied',
      accessDeniedMessage: 'Current role ({{role}}) does not have permission to view this section.',
      roleViewer: 'Viewer',
      roleOperator: 'Operator',
      roleEngineer: 'Engineer',
      roleMaintenance: 'Maintenance',
    },
    status: {
      connected: 'Connected',
      connecting: 'Connecting...',
      disconnected: 'Disconnected',
      demoMode: 'Demo Mode',
      simulatedData: 'Simulated Data',
      connectedSimulated: 'Connected (Simulated)',
    },
    rigConfig: {
      rigType: 'Rig Type',
      operationType: 'Operation Type',
      rigTypeOnshore: 'Onshore',
      rigTypeOffshore: 'Offshore',
      rigTypeWorkover: 'Workover',
      operationTypeProduction: 'Production',
      operationTypeWorkover: 'Workover',
      operationTypeAcidizing: 'Acidizing',
      operationTypeDevelopment: 'Development',
      operationTypeObservation: 'Observation',
    },
  },
};

interface I18nContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    // Get from localStorage or default to browser language
    if (typeof window === 'undefined') {
      return 'en';
    }
    const saved = localStorage.getItem('i18n-language') as Language;
    if (saved && (saved === 'fa' || saved === 'en')) {
      return saved;
    }
    if (typeof navigator !== 'undefined') {
      const browserLang = navigator.language.split('-')[0];
      return browserLang === 'fa' ? 'fa' : 'en';
    }
    return 'en';
  });

  const t = (key: string, params?: Record<string, string | number>): string => {
    const keys = key.split('.');
    let value: any = translations[language];

    for (const k of keys) {
      value = value?.[k];
      if (value === undefined) {
        console.warn(`Translation missing for key: ${key}`);
        return key;
      }
    }

    if (typeof value !== 'string') {
      return key;
    }

    if (!params) {
      return value;
    }

    return value.replace(/\{\{(\w+)\}\}/g, (match, paramKey) =>
      Object.prototype.hasOwnProperty.call(params, paramKey) ? String(params[paramKey]) : match
    );
  };

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('i18n-language', lang);
      if (typeof document !== 'undefined') {
        document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;
      }
    }
  };

  // Set initial direction
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = language === 'fa' ? 'rtl' : 'ltr';
      document.documentElement.lang = language;
    }
  }, [language]);

  return (
    <I18nContext.Provider
      value={{
        language,
        setLanguage: handleSetLanguage,
        t,
        isRTL: language === 'fa',
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return context;
}

