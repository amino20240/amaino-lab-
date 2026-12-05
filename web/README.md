# Amaino Lab — Automated Performance OS (Web)

منصة متكاملة لإدارة الأداء الرياضي والتغذية والاستشفاء العضلي، مبنية بهيكلية معيارية باستخدام **React 18 + TypeScript + Vite + Zustand + Supabase (Offline-First Sync) + PWA**.

---

## المميزات الأساسية (Core Features)
- **الحسابات والمصادقة (Supabase Auth):** تسجيل دخول وإنشاء حساب عبر **البريد الإلكتروني + Google OAuth + Apple OAuth**، مع وضع **Offline Guest** للتشغيل بدون حساب.
- **مزامنة Offline-First:** كل العمليات تُحفظ فوراً على الجهاز وتُضاف لقائمة المزامنة (`syncQueue`) ليتم رفعها تلقائياً إلى Supabase فور توفر الإنترنت.
- **لوحة المدرب المتكاملة (`CoachPortalPage`):** قائمة متدربين، فلترة وبحث وتعديل جماعي، متابعة التزام التمرين والأكل اليومي، إرسال برامج التمرين والسعرات والماكروز، رسوم بيانية، ومراسلة ثنائية.
- **تجربة التمرين السريعة (Strong / Hevy Style):** عداد وقت الجلسة، تعبئة أوزان المرة السابقة، `+ / -` مجموعات، تبديل فوري، وضع التركيز، ورسوم بيانية تفاعلية للوزن والقياسات والقوة والسعرات.
- **قاعدة الأكل المصرية + الباركود:** أكثر من 49 أكلة مصرية ورياضية (كشري، ملوخية، محشي، فول، طعمية، شاورما، جبنة قريش...)، ماسح باركود للمنتجات المصرية (`622...` + OpenFoodFacts)، وأكلات مخصصة.
- **تطبيق PWA كامل:** قابل للتثبيت على Android و iOS، يعمل أوفلاين بالكامل في الجيم عبر Service Worker، مع إشعارات تذكير ذكية (تمرين، مياه، أكل، وانتهاء الراحة).
- **مكتبة تمارين Amaino (168+ تمرين + استوديو المدرب):** قاعدة تمارين مدمجة بهوية Amaino الخاصة تضم 168 تمريناً مصنفة بـ 12 عضلة و7 أدوات و3 مستويات مع خطوات أداء وملاحظات أمان ووسائط حركية وإمكانية إضافة وتعيين تمارين مخصصة من المدرب.
- **تصحيح الأداء الحقيقي (MediaPipe Pose AI):** تتبع مفاصل الجسم لحظياً عبر الكاميرا (`@mediapipe/tasks-vision`)، حساب زوايا الركبة والورك والكوع واستقامة الظهر، عدّ التكرارات، وتوجيه صوتي وبصري فوري لتمارين Squat و Push-Up و Deadlift و OHP و Bicep Curl.

---

## هيكل المجلدات (Folder Structure)

```text
web/
├── LICENSE
├── README.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
├── public/
│   ├── manifest.webmanifest      # إعدادات التثبيت واختصارات PWA
│   ├── sw.js                     # Service Worker للعمل أوفلاين والإشعارات
│   └── icons/                    # أيقونات التطبيق التكيفية (SVG)
├── supabase/
│   └── schema.sql                # جداول PostgreSQL + Triggers + RLS + Storage
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/index.css
    ├── types/index.ts
    ├── i18n/                     # ar.ts, en.ts, index.ts
    ├── data/                     # exercises.ts (168+ عبر exerciseCatalog/), splits.ts, foods.ts
    ├── utils/                    # calculations.ts, audio.ts, exerciseMedia.ts, poseBiomechanics.ts
    ├── services/
    │   ├── supabaseClient.ts
    │   ├── authService.ts
    │   ├── syncService.ts
    │   ├── storageService.ts
    │   ├── barcodeService.ts     # بحث الباركود المحلي المصري + OpenFoodFacts
    │   ├── pwaService.ts         # تسجيل Service Worker + إشعارات المتصفح
    │   ├── poseService.ts        # MediaPipe PoseLandmarker لتتبع المفاصل لحظياً
    │   └── aiService.ts
    ├── stores/useAppStore.ts
    ├── hooks/
    │   ├── useI18n.ts
    │   ├── useRestTimer.ts
    │   ├── useNetworkSync.ts
    │   ├── usePwaInstall.ts
    │   └── useSmartReminders.ts
    ├── components/
    │   ├── auth/ProtectedRoute.tsx
    │   ├── layout/               # TopBar, BottomNav, Modal, Toast
    │   ├── common/               # StatCard, MacroBar, ProfileModal
    │   ├── workout/              # WorkoutSessionBar, ExerciseCard, ExerciseLibraryView, ExerciseDetailModal, PlateCalcModal, TempoPacerModal, FormCamModal
    │   ├── nutrition/            # MealScannerModal, BarcodeScannerModal, CustomFoodModal
    │   ├── trainer/              # ClientListPanel, ClientDetailPanel, AddClientModal, CoachCustomExerciseModal
    │   ├── charts/               # InteractiveLineChart
    │   ├── progress/             # WorkoutHistoryList
    │   └── pwa/                  # PwaInstallBanner, RemindersModal
    └── pages/
        ├── AuthPage.tsx
        ├── HomePage.tsx
        ├── PlanPage.tsx
        ├── FoodPage.tsx
        ├── CoachPage.tsx
        ├── ProgressPage.tsx
        └── CoachPortalPage.tsx   # محمية للمدربين فقط
```

---

## تعليمات التشغيل وإعداد Supabase

1. أنشئ مشروعاً على [Supabase](https://supabase.com) وشغّل `web/supabase/schema.sql` في **SQL Editor**.
2. انسخ `.env.example` إلى `.env` وضع `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY`.
3. شغّل المشروع:
```bash
cd web
npm install
npm run dev         # تشغيل محلي
npm run typecheck   # فحص TypeScript
npm run build       # بناء نسخة الإنتاج في web/dist (مطلوب لخدمة Service Worker في الإنتاج)
npm run build:html  # بناء التطبيق بالكامل في ملف HTML واحد فقط (web/dist/index.html)
```

---

## الترخيص (License)
هذا المشروع مرخص بموجب **MIT License** — راجع [LICENSE](./LICENSE).
