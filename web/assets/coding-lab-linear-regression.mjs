// Lesson 06 — public mission authoring; only task contracts, no hidden answers.
export const missionId = 'linear-regression-v1';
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
  "queryText": "یک خانهٔ ۷۵ متری؛ قیمت برحسب میلیون تومان گزارش می‌شود."
};
export const meta = {
  "filename": "house_prices.py",
  "quizAvailable": false,
  "title": "یک خط، پنج خانه",
  "introTitle": "کدام خط قیمت خانه‌ها را بهتر پیش‌بینی می‌کند؟",
  "introGoal": "با ساختن تابع‌های سادهٔ Python، باقیمانده‌ها را بررسی می‌کنی، خطای مدل‌ها را می‌سنجی و در پایان نمودار MSE را خودت با Matplotlib رسم می‌کنی.",
  "finish": "گزارش مقایسهٔ مدل‌های خطی آماده شد",
  "downloadPrefix": "house-linear-regression",
  "dataTitle": "پنج خانه با قیمت‌های واقعی",
  "tableTitle": "داده‌های ثابت یادداشت ششم",
  "queryLabel": "خانهٔ تازه برای پیش‌بینی",
  "queryHelp": "در تمام مراحل، x برحسب متر مربع و y برحسب میلیون تومان است. این یک مثال آموزشی ساختگی است.",
  "variables": "آرایه‌های <code>x</code> (متراژ) و <code>y</code> (قیمت واقعی) و کتابخانهٔ <code>np</code> از قبل آماده است؛ برای مرحلهٔ ششم خودت <code>matplotlib.pyplot</code> را وارد کن؛ تابع را از ورودی‌های خودش بساز، نه از حفظ‌کردن همین پنج مقدار.",
  "storyTitle": "چرا این مأموریت را انجام می‌دهیم؟",
  "story": "<p>فرض کن قرار است برای پنج خانه، یک مدل سادهٔ پیش‌بینی قیمت آماده کنی. متراژ خانه‌ها را داریم و قیمت واقعی آن‌ها هم معلوم است. می‌توانیم خط‌های مختلفی از میان نقاط بگذرانیم، اما هر خط صرفاً یک مدل پیشنهادی است. برای مقایسهٔ این مدل‌ها به یک معیار عددی نیاز داریم.</p><p>در این لابراتوار، کار را از رابطهٔ آشنای خط شروع می‌کنی: پیش‌بینی، محاسبهٔ اختلاف با مقدار واقعی، ساختن MSE و مقایسهٔ چند مدل. بعد با یک حلقه سراغ چندین شیب می‌روی و نمودار خطا را رسم می‌کنی.</p><p>هدف این جلسه پیدا کردن ضرایب به کمک Gradient Descent نیست. فعلاً می‌خواهیم ببینیم چرا «کمینه‌کردن خطا» اصلاً مسئلهٔ مهمی است.</p>",
  "dataIntro": "<p>پنج مشاهدهٔ واقعی در اختیار داریم: متراژ خانه‌ها <code dir=\"ltr\">[50, 60, 70, 80, 90]</code> و قیمت آن‌ها برحسب میلیون تومان <code dir=\"ltr\">[520, 610, 690, 820, 860]</code> است.</p><p>همهٔ تمرین‌ها به همین مثال برمی‌گردند. با این حال، سیستم پاسخ شما را روی داده‌های دیگری هم بررسی می‌کند؛ بنابراین نباید خروجی‌ها را برای همین پنج خانه از قبل بنویسید.</p>"
};
export const bootstrap = "import numpy as np\nx = np.array([50, 60, 70, 80, 90], dtype=float)\ny = np.array([520, 610, 690, 820, 860], dtype=float)\na, b = 10.0, 0.0\nmodels = [(9.0, 80.0), (10.0, 0.0), (11.0, -80.0)]\nslopes = np.arange(5.0, 15.1, 0.1)\n";
export const stages = [
  {
    id: 'predict-prices',
    "function": "predict_prices",
    "title": "با معادلهٔ خط قیمت را پیش‌بینی کن",
    "xp": 40,
    "brief": "یک مدل خطی، متراژ را می‌گیرد و به ازای هر خانه یک قیمت پیش‌بینی‌شده می‌دهد. تغییر شیب یا عرض از مبدأ باید روی خروجی اثر بگذارد.",
    "action": "تابع <code dir=\"ltr\">predict_prices(x, a, b)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "آرایهٔ متراژ <code>x</code> و دو ضریب عددی <code>a</code> و <code>b</code>.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "آرایهٔ قیمت پیش‌بینی‌شده با همان طول و همان ترتیب ورودی.",
    "task": "<p>برای هر عضو <code>x</code> رابطهٔ <code>y_pred = a*x + b</code> را حساب کنید. تابع باید با شیب و عرض از مبدأهای متفاوت نیز کار کند؛ فقط داده‌های مثال را در کد ننویسید.</p>",
    "example": "predict_prices(np.array([50, 70]), 10, 0)\n# array([500., 700.])",
    "hints": [
      "فرمول خط همان y = ax + b است؛ x اینجا یک آرایه است.",
      "یک عمل روی آرایهٔ NumPy می‌تواند برای همهٔ خانه‌ها هم‌زمان محاسبه شود.",
      "مقدار a*x+b را با دستور return برگردانید."
    ],
    "starter": "import numpy as np\n\n# Step 1: prices predicted by a line\ndef predict_prices(x, a, b):\n    pass\n\nprint(predict_prices(x, a, b))\n"
  },
  {
    id: 'residuals',
    "function": "calculate_residuals",
    "title": "اختلاف پیش‌بینی و واقعیت را محاسبه کن",
    "xp": 45,
    "brief": "یک پیش‌بینی ممکن است بیشتر یا کمتر از قیمت واقعی باشد. علامت باقیمانده باید این تفاوت را نشان دهد.",
    "action": "تابع <code dir=\"ltr\">calculate_residuals(y_true, y_pred)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "دو آرایهٔ هم‌اندازه: قیمت واقعی <code>y_true</code> و قیمت پیش‌بینی‌شده <code>y_pred</code>.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "یک آرایه از باقیمانده‌ها با قرارداد <code>y_true - y_pred</code>.",
    "task": "<p>برای هر خانه، قیمت پیش‌بینی‌شده را از قیمت واقعی کم کنید. اگر پیش‌بینی ۵۰۰ و مقدار واقعی ۵۲۰ باشد، باقیمانده مثبت ۲۰ می‌شود. در این مرحله مربع نمی‌کنیم؛ علامت‌ها مهم‌اند.</p>",
    "example": "calculate_residuals(np.array([520, 610]), np.array([500, 600]))\n# array([20., 10.])",
    "hints": [
      "باقیمانده، مقدار واقعی منهای پیش‌بینی است.",
      "ترتیب دو آرایه در تفریق مهم است.",
      "از y_true - y_pred استفاده کنید."
    ],
    "starter": "\n# Step 2: signed residuals\ndef calculate_residuals(y_true, y_pred):\n    pass\n\nprint(calculate_residuals(y, predict_prices(x, a, b)))\n"
  },
  {
    id: 'mse',
    "function": "calculate_mse",
    "title": "خطاها را به یک معیار عددی تبدیل کن",
    "xp": 45,
    "brief": "جمع باقیمانده‌های مثبت و منفی می‌تواند صفر شود، حتی وقتی پیش‌بینی‌ها دقیق نیستند. می‌خواهیم عددی داشته باشیم که چنین مشکلی نداشته باشد.",
    "action": "تابع <code dir=\"ltr\">calculate_mse(y_true, y_pred)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "دو آرایهٔ غیرخالی و هم‌اندازه از قیمت‌های واقعی و پیش‌بینی‌شده.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "یک عدد غیرمنفی؛ میانگین مربع باقیمانده‌ها.",
    "task": "<p>اختلاف‌ها را حساب کنید، هر اختلاف را به توان دو برسانید و میانگین آن‌ها را برگردانید. در مثال پنج خانه، مدل <code>y_pred=10*x</code> دارای <code>MSE=520</code> است؛ تابع باید روی داده‌های متفاوت نیز درست عمل کند.</p>",
    "example": "calculate_mse(np.array([4, 8]), np.array([3, 10]))\n# 2.5",
    "hints": [
      "اول باقیمانده‌ها را حساب کنید؛ علامت هرکدام ممکن است متفاوت باشد.",
      "مربع باقیمانده‌ها را پیش از میانگین‌گیری حساب کنید.",
      "np.mean((y_true - y_pred) ** 2) یک راه برداری است."
    ],
    "starter": "\n# Step 3: one number for model error\ndef calculate_mse(y_true, y_pred):\n    pass\n\nprint(calculate_mse(y, predict_prices(x, a, b)))\n"
  },
  {
    id: 'compare-models',
    "function": "compare_models",
    "title": "سه خط را با یک معیار مقایسه کن",
    "xp": 50,
    "brief": "تا اینجا می‌توانیم خطای یک مدل را حساب کنیم. حالا با تغییر هم‌زمان شیب و عرض از مبدأ، چند مدل پیشنهادی را منصفانه مقایسه می‌کنیم.",
    "action": "تابع <code dir=\"ltr\">compare_models(x, y, models)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "متراژ <code>x</code>، قیمت واقعی <code>y</code> و فهرستی از جفت‌های <code>(a,b)</code>.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "آرایه‌ای از MSEها، به همان ترتیب مدل‌های ورودی.",
    "task": "<p>به ازای هر جفت ضریب، قیمت‌ها را پیش‌بینی و MSE را محاسبه کنید؛ عدد خطا را در یک فهرست قرار دهید. ترتیب مدل‌ها را عوض نکنید و فقط یکی را انتخاب نکنید. برای سه مدل مثال، خطاها به ترتیب ۳۸۰، ۵۲۰ و ۱۲۶۰ هستند.</p>",
    "example": "compare_models(np.array([1., 2.]), np.array([2., 4.]), [(2, 0), (1, 0)])\n# [0.0, 2.5]",
    "hints": [
      "هر عضو models یک شیب و یک عرض از مبدأ است.",
      "برای هر جفت ضریب، یک پیش‌بینی و یک MSE نیاز دارید.",
      "نتایج را در یک فهرست با همان ترتیب اولیه قرار دهید و برگردانید."
    ],
    "starter": "\n# Step 4: compare several candidate lines\ndef compare_models(x, y, models):\n    pass\n\nprint(compare_models(x, y, models))\n"
  },
  {
    id: 'slope-search',
    "function": "search_slopes",
    "title": "شیب‌های مختلف را بررسی کن",
    "xp": 60,
    "brief": "این بار عرض از مبدأ را صفر نگه می‌داریم و تعداد زیادی شیب را بررسی می‌کنیم؛ هدف پیدا کردن کمترین خطا در همان بازهٔ آزمایش‌شده است.",
    "action": "تابع <code dir=\"ltr\">search_slopes(x, y, slopes)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "متراژ و قیمت‌های واقعی، همراه آرایه‌ای غیرخالی از شیب‌های کاندید (با <code>b=0</code>).",
    "resultTitle": "خروجی مورد انتظار",
    "result": "دیکشنری با <code>errors</code> (MSE برای هر شیب) و <code>best_index</code> (اندیس نخستین کمینه).",
    "task": "<p>برای هر شیب، پیش‌بینی و MSE را محاسبه کنید. خطاها را به همان ترتیب شیب‌ها نگه دارید، سپس با <code>np.argmin</code> اندیس کمترین MSE را پیدا کنید. اگر چند شیب خطای مساوی داشتند، اندیس اولین مورد را برگردانید.</p>",
    "example": "search_slopes(np.array([1., 2.]), np.array([2., 4.]), np.array([1., 2., 3.]))\n# {\"errors\": [2.5, 0.0, 2.5], \"best_index\": 1}",
    "hints": [
      "داخل حلقه، b را همیشه صفر بگیرید.",
      "یک لیست errors بسازید و MSE هر مقدار slopes را به آن اضافه کنید.",
      "best_index را از np.argmin(errors) بگیرید؛ index را به عدد صحیح تبدیل کنید."
    ],
    "starter": "\n# Step 5: search slopes, keeping b = 0\ndef search_slopes(x, y, slopes):\n    pass\n\nscan = search_slopes(x, y, slopes)\nprint(scan)\n"
  },
  {
    id: 'plot-mse',
    "function": "plot_mse",
    "title": "خودت نمودار MSE را با Matplotlib رسم کن",
    "xp": 60,
    "brief": "اکنون به جای خواندن یک نمودار آماده، منحنی خطا را خودت ترسیم می‌کنی تا کمینهٔ آن را روی شکل ببینی.",
    "action": "تابع <code dir=\"ltr\">plot_mse(slopes, errors, best_index)</code> را کامل کنید.",
    "inputTitle": "ورودی تابع",
    "input": "آرایهٔ <code>slopes</code>، خطاهای متناظر <code>errors</code> و اندیس کمترین خطا.",
    "resultTitle": "خروجی مورد انتظار",
    "result": "یک شکل Matplotlib با خط MSE، نقطهٔ کمینه، عنوان و برچسب هر دو محور؛ خروجی تصویری باید در کنسول دیده شود.",
    "task": "<p>با <code>plt.plot</code> منحنی MSE را رسم کنید. سپس با <code>plt.scatter</code> نقطهٔ کمینه را در مختصات درست علامت بزنید. عنوان و برچسب محورهای انگلیسی را بنویسید تا در نمایش فارسی سایت تداخلی ایجاد نشود؛ در پایان از <code>plt.show()</code> استفاده کنید.</p><p>این نمودار فقط مربوط به جست‌وجوی شیب در مدل <code>b=0</code> است؛ ادعا نمی‌کنیم که بهترین دو ضریب ممکن را به دست آورده‌ایم.</p>",
    "example": "plot_mse(np.array([9., 10., 11.]), np.array([1100., 520., 1300.]), 1)\n# A curve and a marked minimum; no numeric return is needed.",
    "hints": [
      "محور افقی باید slopes و محور عمودی errors باشد.",
      "مختصات نقطه کمینه: (slopes[best_index], errors[best_index]).",
      "plt.plot، plt.scatter، plt.xlabel، plt.ylabel، plt.title و plt.show را به کار ببرید."
    ],
    "starter": "\nimport matplotlib.pyplot as plt\n\n# Step 6: plot the actual curve with matplotlib\ndef plot_mse(slopes, errors, best_index):\n    # Draw the curve and highlight its minimum.\n    pass\n\nscan = search_slopes(x, y, slopes)\nplot_mse(slopes, scan[\"errors\"], scan[\"best_index\"])\n"
  }
];
export const packages=['numpy'];
// Additional package is required only by the last task; not by dataset bootstrap.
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
