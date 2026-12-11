export type LanguageCode = 'en' | 'hi' | 'mr' | 'ta';

export type ServiceId =
  | 'self-registration'
  | 'book-appointment'
  | 'ip-deposit'
  | 'print-op-bills'
  | 'reports'
  | 'doctors-directory'
  | 'health-checkup-brochure'
  | 'physician-order-billing'
  | 'consultation-billing'
  | 'ip-settlement'
  | 'token-management'
  | 'self-check-in'
  | 'payer-tagging'
  | 'consumable-billing'
  | 'package-and-plan';

export interface ServiceItem {
  id: ServiceId;
  title: string;
  description: string;
  tintClass: string;
  delayMs: number;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  experienceYears: number;
  opdRoom: string;
  floor: string;
  fee: number;
  availableToday: boolean;
  nextSlot: string;
  slots: string[];
  languages: string[];
  photoUrl: string;
}

export interface PatientRecord {
  uhid: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  bloodGroup: string;
  address: string;
  payer: {
    type: 'Self-Pay' | 'Insurance' | 'Corporate' | 'Government Scheme';
    provider: string;
    policyNumber: string;
    preAuthStatus: 'Approved' | 'Pending' | 'Not Required';
  };
}

export interface AppointmentRecord {
  id: string;
  uhid: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  opdRoom: string;
  date: string;
  timeSlot: string;
  status: 'Confirmed' | 'Checked In' | 'Completed';
  tokenNumber?: string;
  paidAmount?: number;
  paymentMethod?: string;
  transactionId?: string;
  paymentStatus?: 'Paid' | 'Pending';
}

export interface OpBillItem {
  description: string;
  qty: number;
  rate: number;
}

export interface OpBillRecord {
  billNo: string;
  uhid: string;
  patientName: string;
  date: string;
  department: string;
  doctorName: string;
  items: OpBillItem[];
  discount: number;
  paidAmount: number;
  paymentMode: string;
}

export interface LabReportParameter {
  name: string;
  result: string;
  unit: string;
  referenceRange: string;
  status: 'Normal' | 'High' | 'Low';
}

export interface LabReportRecord {
  reportId: string;
  uhid: string;
  patientName: string;
  testName: string;
  category: 'Pathology' | 'Radiology' | 'Cardiology';
  orderedBy: string;
  collectedAt: string;
  reportedAt: string;
  status: 'Ready' | 'Processing';
  summary: string;
  parameters: LabReportParameter[];
}

export interface IpAccountRecord {
  ipNo: string;
  uhid: string;
  patientName: string;
  ward: string;
  bedNo: string;
  admittedDate: string;
  attendingDoctor: string;
  totalBilled: number;
  depositsPaid: number;
  breakdown: { label: string; amount: number }[];
}

export interface PendingOrderRecord {
  orderId: string;
  uhid: string;
  patientName: string;
  doctorName: string;
  date: string;
  kind: 'physician-order' | 'consultation' | 'consumable';
  items: { id: string; name: string; code: string; qty: number; price: number }[];
  paid: boolean;
}

export interface CheckupPackage {
  id: string;
  name: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  duration: string;
  fastingRequired: boolean;
  testsCount: number;
  highlights: string[];
  accentColor: string;
}

export interface CarePlan {
  id: string;
  name: string;
  category: string;
  price: number;
  stayDays: string;
  coverage: string;
  inclusions: string[];
}

export interface QueueToken {
  token: string;
  department: string;
  room: string;
  patientName: string;
  uhid: string;
  status: 'Serving' | 'Waiting' | 'Next';
  estimatedWaitMin: number;
}

export const KIOSK_CUTOUT_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAFQ_BWkN1HsQZU4-B1EDTeXAMlHOybM9AzVk7w2FVd4ZTyQutF_dAne73m-zIp3XEJTVlqYysQ1u0BN5Hv_F7Bnz7Heov1XgmzCViEwg2goPyTOpO1ZrF0f5GV6TGWTpLZ8vql2X85r4sTGlO2qgA4SqQYM8QhsEcCBvL3guzW7dA_IY01MqK6RbYuMXMgEabXEGj13KQ8Ketg8rw9-cixlUTtZIzeDmBQnYuu9izoNFOVMLrp';

export const SERVICES_LIST: ServiceItem[] = [
  {
    id: 'self-registration',
    title: 'Self Registration',
    description: 'Register yourself for a new account',
    tintClass: 'bg-cat-emerald-tint',
    delayMs: 20,
  },
  {
    id: 'book-appointment',
    title: 'Book Appointment',
    description: 'Schedule your visit fast',
    tintClass: 'bg-cat-blue-tint',
    delayMs: 45,
  },
  {
    id: 'ip-deposit',
    title: 'IP Deposit',
    description: 'Make an IP deposit securely',
    tintClass: 'bg-cat-emerald-tint',
    delayMs: 70,
  },
  {
    id: 'print-op-bills',
    title: 'Print OP Bills',
    description: 'Print your OP bills and receipts',
    tintClass: 'bg-cat-violet-tint',
    delayMs: 95,
  },
  {
    id: 'reports',
    title: 'Reports',
    description: 'View and download your reports',
    tintClass: 'bg-cat-blue-tint',
    delayMs: 120,
  },
  {
    id: 'doctors-directory',
    title: 'Doctors Directory',
    description: 'Find doctors and their details',
    tintClass: 'bg-cat-cyan-tint',
    delayMs: 145,
  },
  {
    id: 'health-checkup-brochure',
    title: 'Health Check-up Brochure',
    description: 'View health check-up information',
    tintClass: 'bg-cat-amber-tint',
    delayMs: 170,
  },
  {
    id: 'physician-order-billing',
    title: 'Physician Order Billing',
    description: 'Manage physician order billing',
    tintClass: 'bg-cat-violet-tint',
    delayMs: 195,
  },
  {
    id: 'consultation-billing',
    title: 'Consultation Billing',
    description: 'Manage consultation billing',
    tintClass: 'bg-cat-emerald-tint',
    delayMs: 220,
  },
  {
    id: 'ip-settlement',
    title: 'IP Settlement',
    description: 'Complete your IP settlement',
    tintClass: 'bg-cat-blue-tint',
    delayMs: 245,
  },
  {
    id: 'token-management',
    title: 'Token Management',
    description: 'Manage and generate your token',
    tintClass: 'bg-cat-violet-tint',
    delayMs: 270,
  },
  {
    id: 'self-check-in',
    title: 'Self Check In',
    description: 'Check in yourself quickly',
    tintClass: 'bg-cat-emerald-tint',
    delayMs: 295,
  },
  {
    id: 'payer-tagging',
    title: 'Payer Tagging',
    description: 'Manage payer tagging details',
    tintClass: 'bg-cat-blue-tint',
    delayMs: 320,
  },
  {
    id: 'consumable-billing',
    title: 'Consumable Billing',
    description: 'Manage consumable billing',
    tintClass: 'bg-cat-amber-tint',
    delayMs: 345,
  },
  {
    id: 'package-and-plan',
    title: 'Package & Plan',
    description: 'Avail package & plans',
    tintClass: 'bg-cat-violet-tint',
    delayMs: 370,
  },
];

export interface TranslationBundle {
  tagline: string;
  help: string;
  kioskStatus: string;
  welcomeTo: string;
  selfServices: string;
  kioskWord: string;
  sidebarSubtitle: string;
  servicesLabel: string;
  checkInLabel: string;
  instantToken: string;
  active247: string;
  tapToBegin: string;
  mainHeading: string;
  servicesOnline: string;
  mainSubheading: string;
  queueLabel: string;
  fastLabel: string;
  avgWait: string;
  touchReady: string;
  liveAi: string;
  aiTitle: string;
  aiSubtitle: string;
  aiDescription: string;
  heartRate: string;
  spo2: string;
  scanDuration: string;
  startHealthScan: string;
  securePrivate: string;
  securePrivateSub: string;
  quickConvenient: string;
  quickConvenientSub: string;
  needAssistance: string;
  needAssistanceSub: string;
  poweredBy: string;
  services: Record<ServiceId, { title: string; description: string }>;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    tagline: 'Self Service Healthcare',
    help: 'Help',
    kioskStatus: 'KIOSK-04 • TOUCH READY',
    welcomeTo: 'Welcome to',
    selfServices: 'Self Services',
    kioskWord: 'Kiosk',
    sidebarSubtitle:
      'Quick, easy and secure access to a wide range of healthcare services at your convenience.',
    servicesLabel: 'Services',
    checkInLabel: 'Check-In',
    instantToken: 'Instant Token',
    active247: '24/7 Active',
    tapToBegin: 'Tap any service to begin',
    mainHeading: 'How can we help you today?',
    servicesOnline: '15 Services Online',
    mainSubheading: 'Tap any service card below or start an instant AI Health Scan',
    queueLabel: 'Queue',
    fastLabel: 'FAST',
    avgWait: '~2 min avg wait',
    touchReady: 'Touch Ready',
    liveAi: 'LIVE AI',
    aiTitle: 'AI Health Scan',
    aiSubtitle: 'Contactless, AI-powered wellness screening',
    aiDescription: 'Get instant, experimental vital insights in seconds.',
    heartRate: 'Heart Rate',
    spo2: 'SpO2',
    scanDuration: '30s Scan',
    startHealthScan: 'Start Health Scan',
    securePrivate: 'Secure & Private',
    securePrivateSub: 'Your data is safe with us',
    quickConvenient: 'Quick & Convenient',
    quickConvenientSub: 'Complete services in minutes',
    needAssistance: 'Need Assistance?',
    needAssistanceSub: 'Tap Help or contact the Help Desk',
    poweredBy: 'Powered by',
    services: {
      'self-registration': { title: 'Self Registration', description: 'Register yourself for a new account' },
      'book-appointment': { title: 'Book Appointment', description: 'Schedule your visit fast' },
      'ip-deposit': { title: 'IP Deposit', description: 'Make an IP deposit securely' },
      'print-op-bills': { title: 'Print OP Bills', description: 'Print your OP bills and receipts' },
      reports: { title: 'Reports', description: 'View and download your reports' },
      'doctors-directory': { title: 'Doctors Directory', description: 'Find doctors and their details' },
      'health-checkup-brochure': { title: 'Health Check-up Brochure', description: 'View health check-up information' },
      'physician-order-billing': { title: 'Physician Order Billing', description: 'Manage physician order billing' },
      'consultation-billing': { title: 'Consultation Billing', description: 'Manage consultation billing' },
      'ip-settlement': { title: 'IP Settlement', description: 'Complete your IP settlement' },
      'token-management': { title: 'Token Management', description: 'Manage and generate your token' },
      'self-check-in': { title: 'Self Check In', description: 'Check in yourself quickly' },
      'payer-tagging': { title: 'Payer Tagging', description: 'Manage payer tagging details' },
      'consumable-billing': { title: 'Consumable Billing', description: 'Manage consumable billing' },
      'package-and-plan': { title: 'Package & Plan', description: 'Avail package & plans' },
    },
  },
  hi: {
    tagline: 'स्व-सेवा स्वास्थ्य केंद्र',
    help: 'सहायता',
    kioskStatus: 'KIOSK-04 • टच तैयार',
    welcomeTo: 'आपका स्वागत है',
    selfServices: 'स्व-सेवा',
    kioskWord: 'कियोस्क',
    sidebarSubtitle: 'अपनी सुविधा के अनुसार स्वास्थ्य सेवाओं तक त्वरित, आसान और सुरक्षित पहुँच प्राप्त करें।',
    servicesLabel: 'सेवाएँ',
    checkInLabel: 'चेक-इन',
    instantToken: 'तुरंत टोकन',
    active247: '24/7 सक्रिय',
    tapToBegin: 'शुरू करने के लिए किसी सेवा पर टैप करें',
    mainHeading: 'आज हम आपकी क्या मदद कर सकते हैं?',
    servicesOnline: '15 सेवाएँ ऑनलाइन',
    mainSubheading: 'नीचे दी गई किसी भी सेवा कार्ड पर टैप करें या त्वरित AI स्वास्थ्य स्कैन शुरू करें',
    queueLabel: 'कतार',
    fastLabel: 'तेज़',
    avgWait: '~2 मिनट औसत प्रतीक्षा',
    touchReady: 'टच तैयार',
    liveAi: 'लाइव AI',
    aiTitle: 'AI हेल्थ स्कैन',
    aiSubtitle: 'संपर्क-रहित, AI-संचालित स्वास्थ्य जांच',
    aiDescription: 'कुछ सेकंड में त्वरित जीवन संकेत जानकारी प्राप्त करें।',
    heartRate: 'हृदय गति',
    spo2: 'SpO2',
    scanDuration: '30 सेकंड स्कैन',
    startHealthScan: 'हेल्थ स्कैन शुरू करें',
    securePrivate: 'सुरक्षित और निजी',
    securePrivateSub: 'आपका डेटा हमारे पास सुरक्षित है',
    quickConvenient: 'त्वरित और सुविधाजनक',
    quickConvenientSub: 'मिनटों में सेवाएँ पूरी करें',
    needAssistance: 'सहायता चाहिए?',
    needAssistanceSub: 'सहायता टैप करें या हेल्प डेस्क से संपर्क करें',
    poweredBy: 'द्वारा संचालित',
    services: {
      'self-registration': { title: 'स्व-पंजीकरण', description: 'नए खाते के लिए स्वयं पंजीकरण करें' },
      'book-appointment': { title: 'अपॉइंटमेंट बुक करें', description: 'अपनी विज़िट जल्दी शेड्यूल करें' },
      'ip-deposit': { title: 'IP जमा राशि', description: 'सुरक्षित रूप से IP जमा करें' },
      'print-op-bills': { title: 'OP बिल प्रिंट करें', description: 'अपने OP बिल और रसीद प्रिंट करें' },
      reports: { title: 'मेडिकल रिपोर्ट', description: 'अपनी रिपोर्ट देखें और डाउनलोड करें' },
      'doctors-directory': { title: 'डॉक्टर निर्देशिका', description: 'डॉक्टर और उनका विवरण खोजें' },
      'health-checkup-brochure': { title: 'हेल्थ चेक-अप ब्रोशर', description: 'स्वास्थ्य जांच पैकेज की जानकारी देखें' },
      'physician-order-billing': { title: 'चिकित्सक ऑर्डर बिलिंग', description: 'चिकित्सक ऑर्डर बिलिंग प्रबंधित करें' },
      'consultation-billing': { title: 'परामर्श बिलिंग', description: 'परामर्श शुल्क बिलिंग प्रबंधित करें' },
      'ip-settlement': { title: 'IP निपटान', description: 'अपना IP अंतिम निपटान पूरा करें' },
      'token-management': { title: 'टोकन प्रबंधन', description: 'अपना टोकन जनरेट और प्रबंधित करें' },
      'self-check-in': { title: 'स्व-चेक इन', description: 'जल्दी से स्वयं चेक-इन करें' },
      'payer-tagging': { title: 'भुगतानकर्ता टैगिंग', description: 'बीमा व भुगतानकर्ता विवरण प्रबंधित करें' },
      'consumable-billing': { title: 'कंज्यूमेबल बिलिंग', description: 'उपभोज्य सामग्री बिलिंग प्रबंधित करें' },
      'package-and-plan': { title: 'पैकेज और प्लान', description: 'स्वास्थ्य पैकेज और प्लान प्राप्त करें' },
    },
  },
  mr: {
    tagline: 'स्व-सेवा आरोग्य केंद्र',
    help: 'मदत',
    kioskStatus: 'KIOSK-04 • टच तयार',
    welcomeTo: 'आपले स्वागत आहे',
    selfServices: 'स्व-सेवा',
    kioskWord: 'कियोस्क',
    sidebarSubtitle: 'आपल्या सोयीनुसार विविध आरोग्य सेवांपर्यंत जलद, सोपा आणि सुरक्षित प्रवेश मिळवा.',
    servicesLabel: 'सेवा',
    checkInLabel: 'चेक-इन',
    instantToken: 'त्वरित टोकन',
    active247: '24/7 कार्यरत',
    tapToBegin: 'सुरू करण्यासाठी कोणत्याही सेवेवर टॅप करा',
    mainHeading: 'आज आम्ही तुम्हाला कशी मदत करू शकतो?',
    servicesOnline: '15 सेवा ऑनलाइन',
    mainSubheading: 'खालील कोणत्याही सेवा कार्डवर टॅप करा किंवा झटपट AI हेल्थ स्कॅन सुरू करा',
    queueLabel: 'रांग',
    fastLabel: 'जलद',
    avgWait: '~2 मिनिटे सरासरी प्रतीक्षा',
    touchReady: 'टच तयार',
    liveAi: 'लाइव्ह AI',
    aiTitle: 'AI हेल्थ स्कॅन',
    aiSubtitle: 'संपर्करहित, AI-आधारित आरोग्य तपासणी',
    aiDescription: 'काही सेकंदांत झटपट आरोग्य विषयक माहिती मिळवा.',
    heartRate: 'हृदयाचे ठोके',
    spo2: 'SpO2',
    scanDuration: '30 से. स्कॅन',
    startHealthScan: 'हेल्थ स्कॅन सुरू करा',
    securePrivate: 'सुरक्षित आणि खाजगी',
    securePrivateSub: 'तुमचा डेटा आमच्याकडे सुरक्षित आहे',
    quickConvenient: 'जलद आणि सोयीस्कर',
    quickConvenientSub: 'काही मिनिटांत सेवा पूर्ण करा',
    needAssistance: 'मदत हवी आहे?',
    needAssistanceSub: 'मदत टॅप करा किंवा हेल्प डेस्कशी संपर्क साधा',
    poweredBy: 'द्वारे समर्थित',
    services: {
      'self-registration': { title: 'स्व-नोंदणी', description: 'नवीन खात्यासाठी स्वतः नोंदणी करा' },
      'book-appointment': { title: 'अपॉइंटमेंट बुक करा', description: 'तुमची भेट झटपट निश्चित करा' },
      'ip-deposit': { title: 'IP ठेव', description: 'सुरक्षितपणे IP ठेव जमा करा' },
      'print-op-bills': { title: 'OP बिले प्रिंट करा', description: 'तुमची OP बिले आणि पावत्या प्रिंट करा' },
      reports: { title: 'तपासणी अहवाल', description: 'तुमचे अहवाल पहा आणि डाउनलोड करा' },
      'doctors-directory': { title: 'डॉक्टर निर्देशिका', description: 'डॉक्टर आणि त्यांची माहिती शोधा' },
      'health-checkup-brochure': { title: 'आरोग्य तपासणी माहितीपत्रक', description: 'आरोग्य तपासणी पॅकेजची माहिती पहा' },
      'physician-order-billing': { title: 'डॉक्टर ऑर्डर बिलिंग', description: 'डॉक्टर ऑर्डर बिलिंग व्यवस्थापित करा' },
      'consultation-billing': { title: 'सल्लामसलत बिलिंग', description: 'सल्लामसलत बिलिंग व्यवस्थापित करा' },
      'ip-settlement': { title: 'IP सेटलमेंट', description: 'तुमचे IP सेटलमेंट पूर्ण करा' },
      'token-management': { title: 'टोकन व्यवस्थापन', description: 'तुमचे टोकन तयार करा आणि पहा' },
      'self-check-in': { title: 'स्व-चेक इन', description: 'त्वरीत स्वतः चेक-इन करा' },
      'payer-tagging': { title: 'पेअर टॅगिंग', description: 'विमा आणि पेअर तपशील व्यवस्थापित करा' },
      'consumable-billing': { title: 'कन्झ्युमेबल बिलिंग', description: 'वैद्यकीय साहित्य बिलिंग व्यवस्थापित करा' },
      'package-and-plan': { title: 'पॅकेज आणि प्लॅन', description: 'आरोग्य पॅकेज आणि प्लॅन निवडा' },
    },
  },
  ta: {
    tagline: 'சுய சேவை மருத்துவ மையம்',
    help: 'உதவி',
    kioskStatus: 'KIOSK-04 • தயார் நிலை',
    welcomeTo: 'நல்வரவு',
    selfServices: 'சுய சேவைகள்',
    kioskWord: 'கியோஸ்க்',
    sidebarSubtitle: 'உங்கள் வசதிக்கேற்ப மருத்துவ சேவைகளை விரைவாகவும் பாதுகாப்பாகவும் அணுகலாம்.',
    servicesLabel: 'சேவைகள்',
    checkInLabel: 'செக்-இன்',
    instantToken: 'உடனடி டோக்கன்',
    active247: '24/7 செயல்பாடு',
    tapToBegin: 'தொடங்க எந்த சேவையையும் தட்டவும்',
    mainHeading: 'இன்று நாங்கள் உங்களுக்கு எவ்வாறு உதவலாம்?',
    servicesOnline: '15 சேவைகள் ஆன்லைனில்',
    mainSubheading: 'கீழே உள்ள சேவையைத் தட்டவும் அல்லது AI ஹெல்த் ஸ்கேன் தொடங்கவும்',
    queueLabel: 'வரிசை',
    fastLabel: 'வேகம்',
    avgWait: '~2 நிமிட காத்திருப்பு',
    touchReady: 'தொடத் தயார்',
    liveAi: 'நேரலை AI',
    aiTitle: 'AI ஹெல்த் ஸ்கேன்',
    aiSubtitle: 'தொடர்பற்ற, AI-இயங்கும் நலப் பரிசோதனை',
    aiDescription: 'சில நொடிகளில் உடனடி உடல்நலத் தகவல்களைப் பெறுங்கள்.',
    heartRate: 'இதயத் துடிப்பு',
    spo2: 'SpO2',
    scanDuration: '30 வினாடி ஸ்கேன்',
    startHealthScan: 'ஹெல்த் ஸ்கேன் தொடங்கு',
    securePrivate: 'பாதுகாப்பு மற்றும் தனியுரிமை',
    securePrivateSub: 'உங்கள் தரவு பாதுகாப்பாக உள்ளது',
    quickConvenient: 'விரைவான மற்றும் எளிதான',
    quickConvenientSub: 'சில நிமிடங்களில் சேவைகளை முடியுங்கள்',
    needAssistance: 'உதவி தேவையா?',
    needAssistanceSub: 'உதவி பொத்தானை அழுத்தவும் அல்லது உதவி மையத்தை அணுகவும்',
    poweredBy: 'வழங்குவது',
    services: {
      'self-registration': { title: 'சுய பதிவு', description: 'புதிய கணக்கிற்கு உங்களைப் பதிவு செய்யுங்கள்' },
      'book-appointment': { title: 'நேரம் முன்பதிவு', description: 'உங்கள் மருத்துவ வருகையை விரைவாகப் பதிவு செய்யுங்கள்' },
      'ip-deposit': { title: 'IP வைப்புத் தொகை', description: 'பாதுகாப்பாக IP வைப்புத் தொகை செலுத்துங்கள்' },
      'print-op-bills': { title: 'OP பில் அச்சிடு', description: 'உங்கள் OP பில்கள் மற்றும் ரசீதுகளை அச்சிடுங்கள்' },
      reports: { title: 'மருத்துவ அறிக்கைகள்', description: 'உங்கள் அறிக்கைகளைப் பார்த்து பதிவிறக்கவும்' },
      'doctors-directory': { title: 'மருத்துவர்கள் பட்டியல்', description: 'மருத்துவர்கள் மற்றும் விவரங்களைக் கண்டறியுங்கள்' },
      'health-checkup-brochure': { title: 'உடல்நலப் பரிசோதனை சிற்றேடு', description: 'உடல்நலப் பரிசோதனை தகவல்களைப் பாருங்கள்' },
      'physician-order-billing': { title: 'மருத்துவர் பரிந்துரை பில்லிங்', description: 'மருத்துவர் பரிந்துரை பில்லிங்கை நிர்வகிக்கவும்' },
      'consultation-billing': { title: 'ஆலோசனை கட்டணம்', description: 'ஆலோசனை கட்டண பில்லிங்கை நிர்வகிக்கவும்' },
      'ip-settlement': { title: 'IP தீர்வு', description: 'உங்கள் IP இறுதி கட்டணத்தை முடிக்கவும்' },
      'token-management': { title: 'டோக்கன் மேலாண்மை', description: 'உங்கள் டோக்கனை உருவாக்கி நிர்வகிக்கவும்' },
      'self-check-in': { title: 'சுய செக்-இன்', description: 'விரைவாக சுய செக்-இன் செய்யுங்கள்' },
      'payer-tagging': { title: 'காப்பீட்டு இணைப்பு', description: 'காப்பீட்டு விவரங்களை நிர்வகிக்கவும்' },
      'consumable-billing': { title: 'மருத்துவப் பொருள் பில்லிங்', description: 'மருத்துவப் பொருள் பில்லிங்கை நிர்வகிக்கவும்' },
      'package-and-plan': { title: 'தொகுப்பு & திட்டம்', description: 'மருத்துவ தொகுப்புகள் மற்றும் திட்டங்களைப் பெறுங்கள்' },
    },
  },
};

export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'doc-1',
    name: 'Dr. Ananya Deshmukh',
    specialty: 'Cardiology',
    qualification: 'MD, DM (Cardiology)',
    experienceYears: 14,
    opdRoom: 'OPD-204',
    floor: '2nd Floor, Heart Wing',
    fee: 900,
    availableToday: true,
    nextSlot: '11:00 AM',
    slots: ['11:00 AM', '11:30 AM', '12:15 PM', '04:30 PM', '05:15 PM'],
    languages: ['English', 'Hindi', 'Marathi'],
    photoUrl: '/src/assets/images/doctor_female_cardio_1796986061574.jpg',
  },
  {
    id: 'doc-2',
    name: 'Dr. Vikramaditya Nair',
    specialty: 'General Medicine',
    qualification: 'MBBS, MD (Internal Medicine)',
    experienceYears: 11,
    opdRoom: 'OPD-102',
    floor: '1st Floor, East Block',
    fee: 650,
    availableToday: true,
    nextSlot: '10:45 AM',
    slots: ['10:45 AM', '11:15 AM', '12:00 PM', '02:30 PM', '04:00 PM'],
    languages: ['English', 'Hindi', 'Tamil'],
    photoUrl: '/src/assets/images/doctor_male_physician_1796985989909.jpg',
  },
  {
    id: 'doc-3',
    name: 'Dr. Meera Krishnan',
    specialty: 'Pediatrics',
    qualification: 'MD (Pediatrics), Fellowship Neonatology',
    experienceYears: 9,
    opdRoom: 'OPD-118',
    floor: '1st Floor, Child Care Wing',
    fee: 700,
    availableToday: true,
    nextSlot: '11:20 AM',
    slots: ['11:20 AM', '12:10 PM', '03:00 PM', '03:45 PM'],
    languages: ['English', 'Tamil', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_female_specialist_1796985984779.jpg',
  },
  {
    id: 'doc-4',
    name: 'Dr. Siddharth Kulkarni',
    specialty: 'Orthopedics',
    qualification: 'MS (Ortho), MCh Joint Replacement',
    experienceYears: 16,
    opdRoom: 'OPD-305',
    floor: '3rd Floor, Surgical Suite',
    fee: 850,
    availableToday: true,
    nextSlot: '12:30 PM',
    slots: ['12:30 PM', '01:15 PM', '05:00 PM', '06:00 PM'],
    languages: ['English', 'Marathi', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_male_senior_1796986093439.jpg',
  },
  {
    id: 'doc-5',
    name: 'Dr. Farhan Qureshi',
    specialty: 'Neurology',
    qualification: 'MD, DM (Neurology)',
    experienceYears: 12,
    opdRoom: 'OPD-312',
    floor: '3rd Floor, Neuro Wing',
    fee: 1000,
    availableToday: false,
    nextSlot: 'Tomorrow 10:00 AM',
    slots: ['10:00 AM', '10:45 AM', '11:30 AM', '04:00 PM'],
    languages: ['English', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_male_physician_1796985989909.jpg',
  },
  {
    id: 'doc-6',
    name: 'Dr. Kavita Iyer',
    specialty: 'Dermatology',
    qualification: 'MD (Dermatology, Venereology)',
    experienceYears: 8,
    opdRoom: 'OPD-109',
    floor: '1st Floor, West Block',
    fee: 600,
    availableToday: true,
    nextSlot: '11:40 AM',
    slots: ['11:40 AM', '11:50 AM', '12:00 PM', '02:10 PM', '04:40 PM'],
    languages: ['English', 'Tamil', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_female_cardio_1796986061574.jpg',
  },
  {
    id: 'doc-7',
    name: 'Dr. Rajeshwar Malhotra',
    specialty: 'Cardiology',
    qualification: 'MD, DM (Interventional Cardiology)',
    experienceYears: 18,
    opdRoom: 'OPD-206',
    floor: '2nd Floor, Heart Wing',
    fee: 1100,
    availableToday: true,
    nextSlot: '10:20 AM',
    slots: ['10:20 AM', '10:30 AM', '10:40 AM', '04:10 PM', '05:00 PM'],
    languages: ['English', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_male_senior_1796986093439.jpg',
  },
  {
    id: 'doc-8',
    name: 'Dr. Sneha Chatterjee',
    specialty: 'General Medicine',
    qualification: 'MBBS, DNB (Internal Medicine)',
    experienceYears: 10,
    opdRoom: 'OPD-104',
    floor: '1st Floor, East Block',
    fee: 600,
    availableToday: true,
    nextSlot: '09:50 AM',
    slots: ['09:50 AM', '10:00 AM', '10:10 AM', '02:20 PM', '05:10 PM'],
    languages: ['English', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_female_general_1796985950631.jpg',
  },
  {
    id: 'doc-9',
    name: 'Dr. Arjun Bhardwaj',
    specialty: 'Orthopedics',
    qualification: 'MS (Ortho), Fellowship Spine Surgery',
    experienceYears: 13,
    opdRoom: 'OPD-307',
    floor: '3rd Floor, Surgical Suite',
    fee: 800,
    availableToday: true,
    nextSlot: '10:40 AM',
    slots: ['10:40 AM', '10:50 AM', '11:00 AM', '03:10 PM', '05:30 PM'],
    languages: ['English', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_male_physician_1796985989909.jpg',
  },
  {
    id: 'doc-10',
    name: 'Dr. Pooja Menon',
    specialty: 'Pediatrics',
    qualification: 'MBBS, MD (Pediatrics)',
    experienceYears: 11,
    opdRoom: 'OPD-119',
    floor: '1st Floor, Child Care Wing',
    fee: 650,
    availableToday: true,
    nextSlot: '10:10 AM',
    slots: ['10:10 AM', '10:20 AM', '10:30 AM', '04:00 PM'],
    languages: ['English', 'Hindi', 'Tamil'],
    photoUrl: '/src/assets/images/doctor_female_general_1796985950631.jpg',
  },
  {
    id: 'doc-11',
    name: 'Dr. Sameer Joshi',
    specialty: 'ENT',
    qualification: 'MS (ENT), Head & Neck Surgery',
    experienceYears: 12,
    opdRoom: 'OPD-214',
    floor: '2nd Floor, West Block',
    fee: 700,
    availableToday: true,
    nextSlot: '10:00 AM',
    slots: ['10:00 AM', '10:10 AM', '10:20 AM', '04:20 PM'],
    languages: ['English', 'Hindi', 'Marathi'],
    photoUrl: '/src/assets/images/doctor_male_senior_1796986093439.jpg',
  },
  {
    id: 'doc-12',
    name: 'Dr. Nidhi Agarwal',
    specialty: 'Gynecology',
    qualification: 'MD (OBG), DGO, Laparoscopy Specialist',
    experienceYears: 15,
    opdRoom: 'OPD-220',
    floor: '2nd Floor, Women’s Care Wing',
    fee: 850,
    availableToday: true,
    nextSlot: '10:30 AM',
    slots: ['10:30 AM', '10:40 AM', '10:50 AM', '03:00 PM', '05:20 PM'],
    languages: ['English', 'Hindi'],
    photoUrl: '/src/assets/images/doctor_female_specialist_1796985984779.jpg',
  },
];

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    uhid: 'TT-2026-1042',
    name: 'Rohan Sharma',
    age: 34,
    gender: 'Male',
    phone: '9876543210',
    email: 'rohan.sharma@example.com',
    bloodGroup: 'O+',
    address: '42 Maple Residency, Indiranagar',
    payer: {
      type: 'Insurance',
      provider: 'Star Health & Allied Insurance',
      policyNumber: 'SH-IND-884120',
      preAuthStatus: 'Approved',
    },
  },
  {
    uhid: 'TT-2026-2089',
    name: 'Priya Venkatesh',
    age: 29,
    gender: 'Female',
    phone: '9820112233',
    email: 'priya.v@example.com',
    bloodGroup: 'A+',
    address: '19 Lakeview Terrace, Koramangala',
    payer: {
      type: 'Corporate',
      provider: 'MediAssist Corporate TPA',
      policyNumber: 'MA-CORP-44190',
      preAuthStatus: 'Pending',
    },
  },
  {
    uhid: 'TT-2026-3115',
    name: 'Arvind Patel',
    age: 58,
    gender: 'Male',
    phone: '9811998877',
    email: 'arvind.patel@example.com',
    bloodGroup: 'B+',
    address: '7B Heritage Enclave, Jayanagar',
    payer: {
      type: 'Self-Pay',
      provider: 'Direct Patient Account',
      policyNumber: 'SELF-3115',
      preAuthStatus: 'Not Required',
    },
  },
];

export const INITIAL_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: 'APT-4821',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    doctorId: 'doc-1',
    doctorName: 'Dr. Ananya Deshmukh',
    specialty: 'Cardiology',
    opdRoom: 'OPD-204',
    date: 'Today',
    timeSlot: '11:00 AM',
    status: 'Confirmed',
  },
  {
    id: 'APT-4834',
    uhid: 'TT-2026-2089',
    patientName: 'Priya Venkatesh',
    doctorId: 'doc-2',
    doctorName: 'Dr. Vikramaditya Nair',
    specialty: 'General Medicine',
    opdRoom: 'OPD-102',
    date: 'Today',
    timeSlot: '11:15 AM',
    status: 'Checked In',
    tokenNumber: 'GM-014',
  },
];

export const INITIAL_OP_BILLS: OpBillRecord[] = [
  {
    billNo: 'OPB-2026-9914',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    date: 'Today, 09:40 AM',
    department: 'Cardiology',
    doctorName: 'Dr. Ananya Deshmukh',
    items: [
      { description: 'Cardiology Specialist Consultation', qty: 1, rate: 900 },
      { description: '12-Lead Digital ECG', qty: 1, rate: 450 },
      { description: 'Lipid Profile Panel', qty: 1, rate: 750 },
    ],
    discount: 100,
    paidAmount: 2000,
    paymentMode: 'UPI (GPay)',
  },
  {
    billNo: 'OPB-2026-9842',
    uhid: 'TT-2026-2089',
    patientName: 'Priya Venkatesh',
    date: 'Yesterday, 04:15 PM',
    department: 'General Medicine',
    doctorName: 'Dr. Vikramaditya Nair',
    items: [
      { description: 'General Medicine Consultation', qty: 1, rate: 650 },
      { description: 'Complete Blood Count (CBC)', qty: 1, rate: 380 },
    ],
    discount: 0,
    paidAmount: 1030,
    paymentMode: 'Debit Card',
  },
];

export const INITIAL_REPORTS: LabReportRecord[] = [
  {
    reportId: 'LAB-77210',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    testName: 'Complete Blood Count & Lipid Profile',
    category: 'Pathology',
    orderedBy: 'Dr. Ananya Deshmukh',
    collectedAt: 'Today, 08:20 AM',
    reportedAt: 'Today, 10:05 AM',
    status: 'Ready',
    summary: 'All hematology indices within normal biological reference interval. Mildly elevated LDL noted.',
    parameters: [
      { name: 'Hemoglobin', result: '14.8', unit: 'g/dL', referenceRange: '13.5 - 17.5', status: 'Normal' },
      { name: 'WBC Count', result: '6,800', unit: '/µL', referenceRange: '4,000 - 11,000', status: 'Normal' },
      { name: 'Platelets', result: '2.45', unit: 'Lakh/µL', referenceRange: '1.50 - 4.50', status: 'Normal' },
      { name: 'Total Cholesterol', result: '196', unit: 'mg/dL', referenceRange: '< 200', status: 'Normal' },
      { name: 'LDL Cholesterol', result: '134', unit: 'mg/dL', referenceRange: '< 100', status: 'High' },
      { name: 'HDL Cholesterol', result: '48', unit: 'mg/dL', referenceRange: '> 40', status: 'Normal' },
    ],
  },
  {
    reportId: 'RAD-55019',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    testName: '12-Lead Resting ECG',
    category: 'Cardiology',
    orderedBy: 'Dr. Ananya Deshmukh',
    collectedAt: 'Today, 09:45 AM',
    reportedAt: 'Today, 10:12 AM',
    status: 'Ready',
    summary: 'Normal sinus rhythm at 74 bpm. No acute ST-T wave abnormalities detected.',
    parameters: [
      { name: 'Ventricular Rate', result: '74', unit: 'bpm', referenceRange: '60 - 100', status: 'Normal' },
      { name: 'PR Interval', result: '158', unit: 'ms', referenceRange: '120 - 200', status: 'Normal' },
      { name: 'QTc Interval', result: '412', unit: 'ms', referenceRange: '< 440', status: 'Normal' },
    ],
  },
  {
    reportId: 'LAB-77198',
    uhid: 'TT-2026-2089',
    patientName: 'Priya Venkatesh',
    testName: 'Thyroid Profile (TSH, T3, T4) & HbA1c',
    category: 'Pathology',
    orderedBy: 'Dr. Vikramaditya Nair',
    collectedAt: 'Yesterday, 09:10 AM',
    reportedAt: 'Yesterday, 01:30 PM',
    status: 'Ready',
    summary: 'Euthyroid profile and optimal glycemic control over the past 90 days.',
    parameters: [
      { name: 'TSH (Ultrasensitive)', result: '2.35', unit: 'µIU/mL', referenceRange: '0.40 - 4.20', status: 'Normal' },
      { name: 'HbA1c', result: '5.4', unit: '%', referenceRange: '4.0 - 5.6', status: 'Normal' },
    ],
  },
];

export const INITIAL_IP_ACCOUNTS: IpAccountRecord[] = [
  {
    ipNo: 'IP-2026-508',
    uhid: 'TT-2026-3115',
    patientName: 'Arvind Patel',
    ward: '4th Floor • Deluxe Private Suite',
    bedNo: '408-A',
    admittedDate: '3 days ago',
    attendingDoctor: 'Dr. Siddharth Kulkarni',
    totalBilled: 84500,
    depositsPaid: 50000,
    breakdown: [
      { label: 'Deluxe Room & Nursing Care (3 Days)', amount: 24000 },
      { label: 'Orthopedic Procedure & OT Charges', amount: 38500 },
      { label: 'Pharmacy & Surgical Consumables', amount: 12800 },
      { label: 'Diagnostics & Physiotherapy', amount: 9200 },
    ],
  },
  {
    ipNo: 'IP-2026-512',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    ward: '2nd Floor • Cardiac Observation',
    bedNo: '214-B',
    admittedDate: '1 day ago',
    attendingDoctor: 'Dr. Ananya Deshmukh',
    totalBilled: 28000,
    depositsPaid: 20000,
    breakdown: [
      { label: 'Cardiac Observation Bed (1 Day)', amount: 8500 },
      { label: '2D Echo & Stress Monitoring', amount: 11500 },
      { label: 'Medication & IV Consumables', amount: 8000 },
    ],
  },
];

export const INITIAL_PENDING_ORDERS: PendingOrderRecord[] = [
  {
    orderId: 'ORD-9012',
    uhid: 'TT-2026-1042',
    patientName: 'Rohan Sharma',
    doctorName: 'Dr. Ananya Deshmukh',
    date: 'Today',
    kind: 'physician-order',
    paid: false,
    items: [
      { id: 'po-1', name: '2D Echocardiography with Color Doppler', code: 'RAD-204', qty: 1, price: 2400 },
      { id: 'po-2', name: 'Hs-Troponin I Assay', code: 'LAB-118', qty: 1, price: 1100 },
      { id: 'po-3', name: 'Serum Electrolytes Panel', code: 'LAB-092', qty: 1, price: 550 },
    ],
  },
  {
    orderId: 'CON-3341',
    uhid: 'TT-2026-2089',
    patientName: 'Priya Venkatesh',
    doctorName: 'Dr. Kavita Iyer',
    date: 'Today',
    kind: 'consultation',
    paid: false,
    items: [
      { id: 'co-1', name: 'Dermatology Specialist Consultation', code: 'OPD-DERM', qty: 1, price: 600 },
      { id: 'co-2', name: 'Dermoscopy Screening', code: 'PROC-19', qty: 1, price: 450 },
    ],
  },
  {
    orderId: 'CSM-6604',
    uhid: 'TT-2026-3115',
    patientName: 'Arvind Patel',
    doctorName: 'Dr. Siddharth Kulkarni',
    date: 'Today',
    kind: 'consumable',
    paid: false,
    items: [
      { id: 'cs-1', name: 'Hinged Knee Stabilizer Brace', code: 'ORT-410', qty: 1, price: 2850 },
      { id: 'cs-2', name: 'Sterile Dressing & Compression Kit', code: 'MED-105', qty: 2, price: 420 },
      { id: 'cs-3', name: 'Cryotherapy Gel Pack', code: 'MED-219', qty: 1, price: 360 },
    ],
  },
];

export const CHECKUP_PACKAGES: CheckupPackage[] = [
  {
    id: 'pkg-exec',
    name: 'Executive Heart & Wellness Check',
    subtitle: 'Comprehensive cardiac, metabolic & organ screening',
    price: 3499,
    originalPrice: 5200,
    duration: '2.5 Hours',
    fastingRequired: true,
    testsCount: 64,
    highlights: ['12-Lead ECG & 2D Echo', 'Lipid & Cardiac Risk Markers', 'HbA1c & Fasting Glucose', 'Liver & Kidney Function', 'Physician Review'],
    accentColor: '#0284C7',
  },
  {
    id: 'pkg-full',
    name: 'Comprehensive Full Body Check',
    subtitle: 'Annual preventive health audit for adults',
    price: 2499,
    originalPrice: 3800,
    duration: '2 Hours',
    fastingRequired: true,
    testsCount: 52,
    highlights: ['Complete Hemogram (CBC)', 'Thyroid Profile (T3/T4/TSH)', 'Vitamin D & B12', 'Ultrasound Abdomen', 'Dietitian Consult'],
    accentColor: '#059669',
  },
  {
    id: 'pkg-diabetes',
    name: 'Diabetes & Metabolic Care',
    subtitle: 'Glycemic control, kidney & retinal check',
    price: 1699,
    originalPrice: 2500,
    duration: '90 Mins',
    fastingRequired: true,
    testsCount: 34,
    highlights: ['HbA1c + Fasting/PP Glucose', 'Urine Microalbumin', 'Renal Function Test', 'Foot Neuropathy Screen'],
    accentColor: '#D97706',
  },
  {
    id: 'pkg-senior',
    name: 'Senior Citizen Gold Package',
    subtitle: 'Tailored mobility, bone & cardiac wellness',
    price: 4299,
    originalPrice: 6400,
    duration: '3 Hours',
    fastingRequired: true,
    testsCount: 72,
    highlights: ['Cardiac Echo + ECG', 'Bone Density & Calcium', 'Chest X-Ray Digital', 'PSA / Mammography Screen', 'Priority Lounge'],
    accentColor: '#7C3AED',
  },
];

export const CARE_PLANS: CarePlan[] = [
  {
    id: 'plan-annual',
    name: 'TrioTree Family Care Plus (Annual)',
    category: 'Annual Membership',
    price: 4999,
    stayDays: '365 Days Coverage',
    coverage: 'Up to 4 Family Members',
    inclusions: ['Unlimited General Physician OPD', '20% Off Diagnostics & Pharmacy', '2 Free Annual Health Scans', 'Priority Kiosk Token'],
  },
  {
    id: 'plan-maternity',
    name: 'Blossom Maternity Care Package',
    category: 'Maternity & Delivery',
    price: 58000,
    stayDays: '3 Days Deluxe Suite',
    coverage: 'Mother & Newborn Care',
    inclusions: ['Normal / Assisted Delivery Charges', 'Pediatrician Newborn Assessment', 'All Routine Ward Consumables', 'Lactation & Postnatal Follow-up'],
  },
  {
    id: 'plan-cataract',
    name: 'Precision Phaco Cataract Plan',
    category: 'Daycare Surgery',
    price: 26500,
    stayDays: 'Same-Day Discharge',
    coverage: 'Single Eye Foldable IOL',
    inclusions: ['Pre-op Biometry & Lab Screen', 'OT & Surgeon Fee', 'Imported Foldable Lens', '2 Post-op Follow-up Visits'],
  },
];

export const INITIAL_QUEUE_TOKENS: QueueToken[] = [
  { token: 'CD-008', department: 'Cardiology', room: 'OPD-204', patientName: 'Suresh Menon', uhid: 'TT-2026-0982', status: 'Serving', estimatedWaitMin: 0 },
  { token: 'CD-009', department: 'Cardiology', room: 'OPD-204', patientName: 'Meenakshi Rao', uhid: 'TT-2026-1004', status: 'Next', estimatedWaitMin: 4 },
  { token: 'GM-014', department: 'General Medicine', room: 'OPD-102', patientName: 'Priya Venkatesh', uhid: 'TT-2026-2089', status: 'Serving', estimatedWaitMin: 0 },
  { token: 'OR-005', department: 'Orthopedics', room: 'OPD-305', patientName: 'Karan Malhotra', uhid: 'TT-2026-1490', status: 'Waiting', estimatedWaitMin: 8 },
];

export const BRAND_PRESETS = [
  { name: 'TrioTree Teal', hex: '#0D6E6E' },
  { name: 'Apollo Cobalt', hex: '#0369A1' },
  { name: 'Emerald Care', hex: '#047857' },
  { name: 'Royal Indigo', hex: '#4338CA' },
  { name: 'Burgundy Med', hex: '#9F1239' },
];
