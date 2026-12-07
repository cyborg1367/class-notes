// Lesson 07: public mission contracts only, no hidden answers.
export const missionId = "gradient-descent-v1";
export const imports = 'import numpy as np';
const helperURL=new URL('./coding-lab-model.mjs',import.meta.url);
helperURL.search=new URL(import.meta.url).search;
export const {highlight}=await import(helperURL.href);
export const dataset = {
  "columns": [
    {
      "name": "area_m2",
      "label": "متراژ (متر مربع)"
    }
  ],
  "names": [
    "HOME-01",
    "HOME-02",
    "HOME-03",
    "HOME-04",
    "HOME-05"
  ],
  "X": [
    [
      50
    ],
    [
      60
    ],
    [
      70
    ],
    [
      80
    ],
    [
      90
    ]
  ],
  "y": [
    520,
    610,
    690,
    820,
    860
  ],
  "query": [
    75
  ],
  "queryText": "یک خانهٔ ۷۵ متری برای پیش‌بینی پس از آموزش."
};
export const meta = {
  "filename": "gradient_descent.py",
  "quizAvailable": true,
  "title": "از گرادیان تا مدل آموزش‌دیده",
  "introTitle": "پارامترهای مدل را خودت آموزش بده",
  "introGoal": "از محاسبهٔ دو مشتق تا آموزش و رسم تاریخچهٔ هزینه، الگوریتم Gradient Descent را در شش مرحله پیاده‌سازی می‌کنی.",
  "finish": "مدل رگرسیون خطی خودت را آموزش دادی",
  "downloadPrefix": "gradient-descent",
  "dataTitle": "پنج خانه با قیمت‌های واقعی",
  "tableTitle": "داده‌های ثابت یادداشت هفتم",
  "queryLabel": "خانهٔ تازه برای پیش‌بینی",
  "queryHelp": "در تمام مراحل، x برحسب متر مربع و y برحسب میلیون تومان است. این یک مثال آموزشی ساختگی است.",
  "variables": "آرایه‌های <code>x</code> و <code>y</code> و توابع آمادهٔ <code>predict</code> و <code>mse</code> از یادداشت قبلی در دسترس‌اند. از ورودی هر تابع استفاده کن؛ پاسخ‌ها برای داده‌های تازه نیز بررسی می‌شوند.",
  "storyTitle": "از مقایسهٔ مدل تا آموزش مدل",
  "story": "<p>در لابراتوار ششم، خط‌ها را با معیار MSE مقایسه کردی. این بار خودت به ماشین یاد می‌دهی چگونه A و B را تغییر دهد. ابتدا دو مشتق را محاسبه می‌کنی، سپس یک گام و در نهایت یک حلقهٔ آموزش می‌سازی.</p><p>در مراحل پایانی، تنظیم‌های مختلف را مقایسه و نتیجه را با نمودار و پیش‌بینی نمایش می‌دهی.</p>",
  "dataIntro": "<p>داده‌های فرضی پنج خانه مانند یادداشت ششم‌اند. قیمت برحسب میلیون تومان و متراژ برحسب متر مربع است. از A=10 و B=0 شروع می‌کنیم، اما تست‌ها با ورودی‌ها و پارامترهای متفاوت انجام می‌شوند.</p>"
};
export const bootstrap = "import numpy as np\nx = np.array([50, 60, 70, 80, 90], dtype=float)\ny = np.array([520, 610, 690, 820, 860], dtype=float)\nA, B = 10.0, 0.0\nlearning_rate = 0.00005\n\ndef predict(x, A, B):\n    return A * x + B\n\ndef mse(y, y_pred):\n    return np.mean((y - y_pred) ** 2)\n";
export const stages = [
  {
    id: "gradients",
    "function": "compute_gradients",
    "title": "دو مؤلفهٔ گرادیان را حساب کن",
    "xp": 40,
    "brief": "با استفاده از داده‌ها و پیش‌بینی فعلی، جهت تغییر شیب و عرض از مبدأ را به‌صورت جداگانه محاسبه کن.",
    "action": "تابع <code dir=\"ltr\">compute_gradients(x, y, y_pred)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "سه آرایهٔ یک‌بعدی غیرخالی و هم‌اندازه.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "دو عدد به ترتیب dA و dB، به شکل tuple یا list.",
    "task": "<p>قرارداد خطا همان y − y_pred است. مشتق‌های MSE را برای تمام داده‌ها حساب کن و به ترتیب dA و dB برگردان.</p>",
    "example": "compute_gradients(np.array([1.,2.]), np.array([3.,5.]), np.array([1.,2.]))\n# (-8.0, -5.0)",
    "hints": [
      "ابتدا باقیماندهٔ هر نمونه را به دست بیاور.",
      "در dA خطاها در x ضرب می‌شوند؛ در dB چنین ضربی نداریم.",
      "مجموع هر عبارت را با ضریب منفی دو تقسیم بر تعداد نمونه‌ها ترکیب کن."
    ],
    "starter": "import numpy as np\n\ndef compute_gradients(x, y, y_pred):\n    pass\n\nprint(compute_gradients(x, y, predict(x, A, B)))\n"
  },
  {
    id: "update",
    "function": "update_parameters",
    "title": "پارامترهای مدل را به‌روزرسانی کن",
    "xp": 40,
    "brief": "اکنون که مشتق‌ها را داریم، با کمک نرخ یادگیری مقدار جدید هر دو پارامتر را تعیین می‌کنیم.",
    "action": "تابع <code dir=\"ltr\">update_parameters(A, B, dA, dB, learning_rate)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "دو پارامتر عددی، دو مشتق و نرخ یادگیری مثبت.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "دو عدد به ترتیب A جدید و B جدید.",
    "task": "<p>هر پارامتر را در خلاف جهت مشتق خودش تغییر بده. مقدار تغییر را از نرخ یادگیری و گرادیان به دست بیاور.</p>",
    "example": "update_parameters(5., 2., -20., 4., 0.1)\n# (7.0, 1.6)",
    "hints": [
      "علامت گرادیان تعیین می‌کند پارامتر به کدام جهت برود.",
      "اندازهٔ تغییر برای هر پارامتر جداگانه محاسبه می‌شود.",
      "از هر پارامتر حاصل‌ضرب learning_rate و مشتق متناظر را کم کن."
    ],
    "starter": "\ndef update_parameters(A, B, dA, dB, learning_rate):\n    pass\n\nprint(update_parameters(10., 0., 440., 0., 0.00005))\n"
  },
  {
    id: "one-step",
    "function": "training_step",
    "title": "یک مرحلهٔ کامل آموزش را بساز",
    "xp": 45,
    "brief": "پیش‌بینی، گرادیان و به‌روزرسانی را در کنار هم بگذار؛ سپس هزینهٔ مدل جدید را محاسبه کن.",
    "action": "تابع <code dir=\"ltr\">training_step(x, y, A, B, learning_rate)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "داده‌های آموزشی، دو پارامتر فعلی و نرخ یادگیری.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "سه عدد به ترتیب A جدید، B جدید و MSE جدید.",
    "task": "<p>از تابع‌های مراحل قبل و predict و mse آماده استفاده کن. هر دو گرادیان باید پیش از تغییر A و B محاسبه شوند. هزینهٔ خروجی باید مربوط به پارامترهای جدید باشد.</p>",
    "example": "training_step(x, y, 10., 0., 0.00005)\n# (9.978, 0.0, 512.7884)",
    "hints": [
      "پیش‌بینی اولیه را با پارامترهای ورودی انجام بده.",
      "هر دو مشتق را از همان پیش‌بینی حساب کن.",
      "پس از به‌روزرسانی، یک پیش‌بینی تازه برای MSE لازم است."
    ],
    "starter": "\ndef training_step(x, y, A, B, learning_rate):\n    pass\n\nprint(training_step(x, y, A, B, learning_rate))\n"
  },
  {
    id: "train",
    "function": "gradient_descent",
    "title": "حلقهٔ Gradient Descent را پیاده‌سازی کن",
    "xp": 65,
    "brief": "یک Iteration را بارها تکرار کن تا پارامترهای مدل یاد گرفته شوند؛ تعداد تکرارها دقیقاً از ورودی تعیین می‌شود.",
    "action": "تابع <code dir=\"ltr\">gradient_descent(x, y, A, B, learning_rate, max_iterations)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "داده‌ها، پارامترهای اولیه، نرخ یادگیری مثبت و تعداد صحیح نامنفی تکرارها.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "سه مقدار: A نهایی، B نهایی، cost_history (آرایه یا فهرست شامل هزینهٔ اولیه و همهٔ هزینه‌های بعدی).",
    "task": "<p>از training_step یا توابع قبلی استفاده کن. طول تاریخچه باید max_iterations+1 باشد، حتی اگر تعداد تکرار صفر است. توقف زودهنگام نداشته باش.</p>",
    "example": "gradient_descent(x, y, 10., 0., 0.00005, 2)\n# (9.96722, 0.000154, [520, 512.7884, 511.056188...])",
    "hints": [
      "هزینهٔ اولیه را قبل از حلقه ذخیره کن.",
      "از range(max_iterations) برای تکرار استفاده کن.",
      "در هر تکرار A و B جدید و هزینهٔ جدید را ثبت کن."
    ],
    "starter": "\ndef gradient_descent(x, y, A, B, learning_rate, max_iterations):\n    pass\n\ntrained_A, trained_B, history = gradient_descent(x, y, A, B, learning_rate, 1000)\nprint(trained_A, trained_B, history[0], history[-1])\n"
  },
  {
    id: "experiments",
    "function": "compare_settings",
    "title": "تنظیم‌های مختلف آموزش را مقایسه کن",
    "xp": 50,
    "brief": "اثر نرخ یادگیری، نقطهٔ شروع و تعداد تکرارها را روی یک مجموعهٔ ثابت بررسی کن.",
    "action": "تابع <code dir=\"ltr\">compare_settings(x, y, settings)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "داده‌ها و آرایهٔ دوبعدی settings؛ هر ردیف [initial_A, initial_B, learning_rate, max_iterations] است. تعداد تکرار را با int تبدیل کن.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "فهرست یا آرایهٔ دوبعدی با یک ردیف [final_A, final_B, initial_MSE, final_MSE] برای هر تنظیم، به ترتیب ورودی.",
    "task": "<p>برای هر ردیف از نقطهٔ شروع مستقل آموزش بده. از مدل آموزش‌دیدهٔ ردیف قبلی استفاده نکن. تنظیم‌ها نرخ کوچک، مناسب و بیش از حد بزرگ و شروع‌های متفاوت را شامل می‌شوند؛ حتی اگر هزینه افزایش یافت، نتیجهٔ واقعی را برگردان.</p>",
    "example": "compare_settings(x, y, np.array([[10.,0.,0.00005,1]]))\n# [[9.978, 0.0, 520.0, 512.7884]]",
    "hints": [
      "هر ردیف یک آزمایش مستقل است.",
      "تعداد تکرار ممکن است در آرایهٔ NumPy به شکل float باشد؛ آن را به int تبدیل کن.",
      "هزینهٔ اول و آخر را از تاریخچهٔ همان آزمایش بردار."
    ],
    "starter": "\ndef compare_settings(x, y, settings):\n    pass\n\nsettings = np.array([[10,0,0.000001,100], [10,0,0.00005,100], [10,0,0.00025,10], [0,0,0.00005,100], [10,0,0.00005,1000]], dtype=float)\nprint(compare_settings(x, y, settings))\n"
  },
  {
    id: "visualize",
    "function": "visualize_training",
    "title": "نمودار هزینه و پیش‌بینی مدل را آماده کن",
    "xp": 60,
    "brief": "بعد از آموزش، تاریخچهٔ هزینه را رسم کن و با پارامترهای یادگرفته‌شده برای دادهٔ جدید پیش‌بینی انجام بده.",
    "action": "تابع <code dir=\"ltr\">visualize_training(cost_history, x_new, A, B)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "تاریخچهٔ غیرخالی MSE، آرایهٔ یک‌بعدی متراژهای جدید و A و B آموزش‌دیده.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "نمودار Matplotlib با محور Iteration، محور MSE و عنوان؛ همچنین آرایهٔ پیش‌بینی x_new به همان ترتیب.",
    "task": "<p>با plt.plot نقاط هزینه را برحسب اندیس 0 تا len(cost_history)-1 رسم کن. برچسب محورهای انگلیسی Iteration و MSE و عنوان بنویس. plt.show را اجرا و سپس خروجی تابع predict را برگردان.</p>",
    "example": "visualize_training([520.,512.7884], np.array([75.]), 9.978, 0.)\n# array([748.35]) + cost plot",
    "hints": [
      "هر عضو تاریخچه یک شمارهٔ تکرار دارد؛ اندیس صفر هزینهٔ اولیه است.",
      "برای نمودار از plt.plot و برچسب‌های Iteration و MSE استفاده کن.",
      "خروجی تابع باید پیش‌بینی باشد، نه خود شیء Figure."
    ],
    "starter": "\nimport matplotlib.pyplot as plt\n\ndef visualize_training(cost_history, x_new, A, B):\n    pass\n\nprint(visualize_training(history, np.array([75.]), trained_A, trained_B))\n"
  }
];
export const packages=['numpy'];
export const stagePackages={'5':['matplotlib']};
export const previewCode=undefined;
export function normalize(raw) {
  return {
    codes: stages.map((step,i)=>typeof raw?.codes?.[i]==='string'?raw.codes[i].slice(0,20000):(i===0?step.starter:'')),
    active: Number.isInteger(raw?.active)?Math.max(0,Math.min(5,raw.active)):0,
    explanation: typeof raw?.explanation==='string'?raw.explanation.slice(0,3000):'',
    hints: stages.map((_,i)=>Number.isInteger(raw?.hints?.[i])?Math.max(0,Math.min(3,raw.hints[i])):0),
  };
}
export function available(snapshot) {
  const completed=new Set(snapshot.completed||[]);
  const i=stages.findIndex(step=>!completed.has(step.id));
  return i<0?5:i;
}
