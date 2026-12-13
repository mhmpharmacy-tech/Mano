/*
 * MANO Kid Care Home — AI Studio Build web entry.
 * Browser-side review UI only. No APIs, invented schedules or clinical decisions.
 * Health entries are intentionally held in memory; refresh clears them.
 */
(function () {
  "use strict";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var routes = ["home","profile","symptoms","pharmacist","care","growth","vaccines","medicines","treatment","supplements","alerts","search","tools","addDrug","emergency"];
  var state = { route:"home", profile:null, measurements:[], vaccines:[], treatment:[], question:"", symptom:null, symptomInput:{topic:"",age:"",temp:"",danger:[]}, lastMessage:"", suppGroup:"supplements", pharmacistCategory:"دارو و فرآورده", sheetProductId:null };
  var shell = document.querySelector(".shell");
  var home = document.querySelector(".main");
  var nav = document.querySelector(".bottom");
  var cover = document.getElementById("cover");
  var dialog = document.getElementById("dialog");
  var host = document.createElement("main");
  host.className = "screen-main";
  host.id = "care-screen";
  host.hidden = true;
  shell.insertBefore(host, nav);

  function setAttrs(node, attrs) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      if (attrs[k] !== undefined && attrs[k] !== null) {
        node.setAttribute(k, String(attrs[k]));
      }
    });
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    setAttrs(node, attrs);
    return node;
  }

  function buildSvg(svgAttrs, shapes) {
    var svg = svgEl("svg", svgAttrs);
    shapes.forEach(function (entry) {
      svg.appendChild(svgEl(entry[0], entry[1]));
    });
    return svg;
  }

  function el(tag, opts, children) {
    var node = document.createElement(tag);
    if (opts) {
      if (opts.className) node.className = opts.className;
      if (opts.id) node.id = opts.id;
      if (opts.text !== undefined && opts.text !== null) node.textContent = String(opts.text);
      if (opts.type) node.type = opts.type;
      if (opts.name) node.name = opts.name;
      if (opts.value !== undefined && opts.value !== null) node.value = String(opts.value);
      if (opts.required) node.required = true;
      if (opts.checked) node.checked = true;
      if (opts.selected) node.selected = true;
      if (opts.style) {
        Object.keys(opts.style).forEach(function (prop) {
          node.style[prop] = opts.style[prop];
        });
      }
      if (opts.attrs) setAttrs(node, opts.attrs);
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(function (child) {
        if (child === null || child === undefined || child === false) return;
        if (typeof child === "string" || typeof child === "number") {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      });
    }
    return node;
  }

  var DUO_ICON_SPECS = {
    header: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-header-bg)", stroke:"var(--duo-header-stroke)", "stroke-width":"1.6" }],
      ["path", { d:"M36 47c15-4 18-26 7-32-11 4-14 22-7 32Z", fill:"var(--duo-header-leaf)" }],
      ["path", { d:"M24 14c12 13 12 33 0 33s-12-20 0-33Z", fill:"var(--duo-surface)", stroke:"var(--duo-header-ink)", "stroke-width":"2.8", "stroke-linejoin":"round" }],
      ["path", { d:"M24 29v11M19 34.5h10", stroke:"var(--duo-header-ink)", "stroke-width":"3.1", "stroke-linecap":"round" }],
      ["circle", { cx:"47", cy:"46", r:"4.2", fill:"var(--duo-header-dot)" }]
    ],
    supplements: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-supp-bg)", stroke:"var(--duo-supp-stroke)", "stroke-width":"1.6" }],
      ["circle", { cx:"40", cy:"23", r:"9", fill:"var(--duo-supp-orb)" }],
      ["path", { d:"M40 9v3M40 34v3M26 23h3M51 23h3M30 13l2 2M48 31l2 2M50 13l-2 2M32 31l-2 2", stroke:"var(--duo-supp-ink)", "stroke-width":"2.3", "stroke-linecap":"round" }],
      ["path", { d:"M24 21c11 11 11 29 0 29s-11-18 0-29Z", fill:"var(--duo-surface)", stroke:"var(--duo-supp-ink)", "stroke-width":"2.8", "stroke-linejoin":"round" }],
      ["circle", { cx:"24", cy:"39", r:"5.3", fill:"var(--duo-supp-orb)" }],
      ["circle", { cx:"21.5", cy:"36", r:"2", fill:"var(--duo-supp-shine)" }]
    ],
    hygiene: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-hyg-bg)", stroke:"var(--duo-hyg-stroke)", "stroke-width":"1.6" }],
      ["circle", { cx:"27.5", cy:"34.5", r:"12", fill:"var(--duo-surface)", stroke:"var(--duo-hyg-ink)", "stroke-width":"2.5" }],
      ["circle", { cx:"27.5", cy:"34.5", r:"8", fill:"var(--duo-hyg-bubble)" }],
      ["circle", { cx:"43", cy:"23", r:"6.4", fill:"var(--duo-header-bg)", stroke:"var(--duo-hyg-ink)", "stroke-width":"2" }],
      ["circle", { cx:"44", cy:"41", r:"4", fill:"var(--duo-hyg-bubble)" }]
    ],
    rec_vit_d3: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-vitd-bg)", stroke:"var(--duo-vitd-stroke)", "stroke-width":"1.6" }],
      ["circle", { cx:"40", cy:"23", r:"9", fill:"var(--duo-vitd-orb)" }],
      ["path", { d:"M40 9v3M40 34v3M26 23h3M51 23h3M30 13l2 2M48 31l2 2M50 13l-2 2M32 31l-2 2", stroke:"var(--duo-vitd-ink)", "stroke-width":"2.3", "stroke-linecap":"round" }],
      ["path", { d:"M24 21c11 11 11 29 0 29s-11-18 0-29Z", fill:"var(--duo-surface)", stroke:"var(--duo-vitd-ink)", "stroke-width":"2.8", "stroke-linejoin":"round" }],
      ["circle", { cx:"24", cy:"39", r:"5.3", fill:"var(--duo-vitd-orb)" }],
      ["circle", { cx:"21.5", cy:"36", r:"2", fill:"var(--duo-vitd-shine)" }]
    ],
    rec_iron_drops: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-iron-bg)", stroke:"var(--duo-iron-stroke)", "stroke-width":"1.6" }],
      ["rect", { x:"16", y:"27", width:"23", height:"23", rx:"6", fill:"var(--duo-surface)", stroke:"var(--duo-iron-ink)", "stroke-width":"2.6" }],
      ["rect", { x:"17.5", y:"36", width:"20", height:"12.5", rx:"4.2", fill:"var(--duo-iron-fill)" }],
      ["rect", { x:"22", y:"20", width:"11", height:"7", rx:"2", fill:"var(--duo-iron-ink)" }],
      ["rect", { x:"24", y:"13", width:"7", height:"8", rx:"3.5", fill:"var(--duo-iron-fill)" }],
      ["path", { d:"M46 28c7 8 7 19 0 19s-7-11 0-19Z", fill:"var(--duo-iron-ink)" }],
      ["circle", { cx:"46", cy:"18", r:"2.7", fill:"var(--duo-iron-orb)" }]
    ],
    rec_probiotic: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-prob-bg)", stroke:"var(--duo-prob-stroke)", "stroke-width":"1.6" }],
      ["rect", { x:"15", y:"22", width:"34", height:"19", rx:"9.5", fill:"var(--duo-surface)", stroke:"var(--duo-prob-ink)", "stroke-width":"2.6" }],
      ["path", { d:"M32 22h7.5a9.5 9.5 0 0 1 0 19H32Z", fill:"var(--duo-prob-fill)" }],
      ["path", { d:"M32 22v19", stroke:"var(--duo-prob-ink)", "stroke-width":"2.3" }],
      ["circle", { cx:"20", cy:"15", r:"4.4", fill:"var(--duo-prob-flora)" }],
      ["circle", { cx:"44", cy:"49", r:"3", fill:"var(--duo-prob-ink)" }],
      ["circle", { cx:"29", cy:"49", r:"3.6", fill:"var(--duo-prob-fill)" }]
    ],
    rec_zinc_cream: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-zinc-bg)", stroke:"var(--duo-zinc-stroke)", "stroke-width":"1.6" }],
      ["path", { d:"M15 16h20l-3 25H18Z", fill:"var(--duo-surface)", stroke:"var(--duo-zinc-ink)", "stroke-width":"2.5", "stroke-linejoin":"round" }],
      ["path", { d:"M21 24h8", stroke:"var(--duo-zinc-fill)", "stroke-width":"3.8", "stroke-linecap":"round" }],
      ["rect", { x:"20.5", y:"41", width:"9", height:"7", rx:"2", fill:"var(--duo-zinc-ink)" }],
      ["path", { d:"M43 23l9.5 3.8-1.2 11.5C50 44.5 43 49 43 49s-7-4.5-8.3-10.7L33.5 26.8Z", fill:"var(--duo-zinc-fill)", stroke:"var(--duo-zinc-ink)", "stroke-width":"2.3", "stroke-linejoin":"round" }],
      ["circle", { cx:"43", cy:"16.5", r:"2.9", fill:"var(--duo-zinc-orb)" }]
    ],
    rec_gentle_wash: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-wash-bg)", stroke:"var(--duo-wash-stroke)", "stroke-width":"1.6" }],
      ["path", { d:"M28 15v8M22 15h14", stroke:"var(--duo-wash-ink)", "stroke-width":"3.4", "stroke-linecap":"round" }],
      ["rect", { x:"17", y:"23", width:"23", height:"27", rx:"9", fill:"var(--duo-surface)", stroke:"var(--duo-wash-ink)", "stroke-width":"2.6" }],
      ["rect", { x:"19.5", y:"31", width:"18", height:"14", rx:"5", fill:"var(--duo-wash-fill)" }],
      ["circle", { cx:"46", cy:"24", r:"4.8", fill:"var(--duo-wash-bubble)", stroke:"var(--duo-wash-ink)", "stroke-width":"1.7" }],
      ["circle", { cx:"49", cy:"36", r:"3.5", fill:"var(--duo-wash-fill)" }]
    ],
    rec_oral_care: [
      ["rect", { x:"3", y:"3", width:"58", height:"58", rx:"17", fill:"var(--duo-oral-bg)", stroke:"var(--duo-oral-stroke)", "stroke-width":"1.6" }],
      ["path", { d:"M19 23c0-7 10-6.5 12-2.5 2-4 12-4.5 12 2.5.6 10.8-2.5 24-7.6 24-2.5 0-3-9.5-4.4-9.5S29 47 26.6 47C21.5 47 18.4 33.8 19 23Z", fill:"var(--duo-surface)", stroke:"var(--duo-oral-ink)", "stroke-width":"2.6", "stroke-linejoin":"round" }],
      ["rect", { x:"13", y:"38", width:"15", height:"9", rx:"3.2", fill:"var(--duo-oral-fill)" }],
      ["circle", { cx:"46", cy:"17", r:"4.2", fill:"var(--duo-oral-spark)" }]
    ]
  };

  function createDuoIcon(name) {
    return buildSvg({ "aria-hidden":"true", viewBox:"0 0 64 64" }, DUO_ICON_SPECS[name] || []);
  }

  function createVerifiedIcon() {
    return buildSvg(
      { class:"supp-verified", viewBox:"0 0 24 24", fill:"currentColor", "aria-hidden":"true" },
      [["path", { d:"M12 2l2.4 2.1 3.2-.3.9 3.1 2.8 1.5-.8 3.1 1.7 2.8-2.3 2.2.2 3.2-3.1.8-1.6 2.8-3.1-.8-3.1.8-1.6-2.8-3.1-.8.2-3.2-2.3-2.2 1.7-2.8-.8-3.1 2.8-1.5.9-3.1 3.2.3L12 2zm-1.2 13.2l5.2-5.2-1.4-1.4-3.8 3.8-1.8-1.8-1.4 1.4 3.2 3.2z" }]]
    );
  }

  function createPharmacyIcon() {
    return buildSvg(
      { viewBox:"0 0 24 24", fill:"none", stroke:"currentColor", "stroke-width":"2", "stroke-linecap":"round", "stroke-linejoin":"round", "aria-hidden":"true" },
      [
        ["path", { d:"M12 7v10M7 12h10" }],
        ["rect", { x:"3", y:"3", width:"18", height:"18", rx:"5" }]
      ]
    );
  }

  var SUPPLEMENTS_HYGIENE_GROUPS = [
    { id: "supplements", label: "مکمل‌ها", count: "۳ مورد", icon: "supplements", pharmacistCategory: "مکمل و بهداشت" },
    { id: "hygiene", label: "بهداشت", count: "۳ مورد", icon: "hygiene", pharmacistCategory: "مکمل و بهداشت" }
  ];

  var SUPPLEMENTS_HYGIENE_PRODUCTS = [
    {
      id: "rec_vit_d3",
      group: "supplements",
      title: "قطره ویتامین A+D یا D3 کودک",
      subtitle: "حمایت از رشد استخوان و ایمنی • بدون افزودنی رنگی",
      categoryTag: "مکمل پایه",
      ageHint: "از ۱۵ روزگی",
      icon: "rec_vit_d3",
      tips: [
        "فرمولاسیون استاندارد با قطره‌چکان مدرج انتخاب کنید تا مقدار روزانه دقیق اندازه‌گیری شود.",
        "در صورت مصرف شیرخشک غنی‌شده یا مولتی‌ویتامین هم‌زمان، مجموع ویتامین A و D دریافتی را با داروساز تطبیق دهید.",
        "بطری را در جای خشک، خنک و دور از نور مستقیم آفتاب نگهداری کنید."
      ]
    },
    {
      id: "rec_iron_drops",
      group: "supplements",
      title: "قطره آهن ملایم (لیپوزومال / سوکروزومیال)",
      subtitle: "کمک به پیشگیری از کم‌خونی با کمترین لک دندانی",
      categoryTag: "مکمل آهن",
      ageHint: "۶ تا ۲۴ ماه",
      icon: "rec_iron_drops",
      tips: [
        "غلظت آهن المنتال در هر میلی‌لیتر روی برچسب هر فرآورده متفاوت است؛ پیش از شروع با داروساز بررسی کنید.",
        "قطره را در عقب زبان بچکانید، بلافاصله کمی آب بدهید و با فاصله ۱ تا ۲ ساعته از لبنیات مصرف شود."
      ]
    },
    {
      id: "rec_probiotic",
      group: "supplements",
      title: "قطره پروبیوتیک شیرخوار و کودک",
      subtitle: "کمک به تعادل فلور روده و آرامش گوارش",
      categoryTag: "گوارش کودک",
      ageHint: "نوزادی تا ۶ سال",
      icon: "rec_probiotic",
      tips: [
        "به شرایط نگهداری (یخچالی یا دمای اتاق زیر ۲۵ درجه) و مهلت مصرف پس از باز شدن بطری دقت کنید.",
        "قطره را داخل شیر یا غذای داغ نریزید تا باکتری‌های مفید زنده بمانند."
      ]
    },
    {
      id: "rec_zinc_cream",
      group: "hygiene",
      title: "کرم محافظ پای کودک (زینک اکساید بدون عطر)",
      subtitle: "لایه محافظت‌کننده پوست در برابر رطوبت و التهاب پوشک",
      categoryTag: "بهداشت پوست",
      ageHint: "بدو تولد+",
      icon: "rec_zinc_cream",
      tips: [
        "محصول فاقد اسانس، الکل و پارابن را روی پوست کاملاً خشک به‌صورت لایه نازک استفاده کنید.",
        "در صورت قرمزی شدید یا دانه‌های حاشیه‌دار بیش از ۳ روز، برای بررسی قارچ با داروساز یا پزشک مشورت کنید."
      ]
    },
    {
      id: "rec_gentle_wash",
      group: "hygiene",
      title: "شامپو و شوینده ملایم سر و بدن کودک",
      subtitle: "فرمول بدون سولفات و بدون اشک • سازگار با پوست حساس",
      categoryTag: "حمام و مو",
      ageHint: "نوزادی تا ۶ سال",
      icon: "rec_gentle_wash",
      tips: [
        "شوینده‌های سندت (Syndet) با pH متعادل پوست کودک از خشکی و خارش جلوگیری می‌کنند.",
        "بلافاصله پس از حمام کوتاه با آب ولرم، از مرطوب‌کننده ساده و بدون عطر استفاده نمایید."
      ]
    },
    {
      id: "rec_oral_care",
      group: "hygiene",
      title: "مسواک انگشتی و خمیردندان فلورایددار کودک",
      subtitle: "مراقبت از اولین دندان شیری و پیشگیری از پوسیدگی",
      categoryTag: "دهان و دندان",
      ageHint: "از اولین دندان",
      icon: "rec_oral_care",
      tips: [
        "تا ۳ سالگی مقدار خمیردندان به‌اندازه «یک دانه برنج» و از ۳ تا ۶ سالگی به‌اندازه «یک نخود کوچک» کافی است.",
        "شیشه‌شیر شبانه هنگام خواب مهم‌ترین عامل پوسیدگی دندان‌های شیری است."
      ]
    }
  ];

  function fa(v) { return String(v == null ? "" : v).replace(/[0-9]/g,function(c){return "۰۱۲۳۴۵۶۷۸۹"[Number(c)];}); }

  function headingEl(title, desc) {
    return el("div", { className:"screen-heading" }, [
      el("button", { type:"button", className:"back-link", text:"←", attrs:{ "data-route":"home", "aria-label":"بازگشت به خانه" } }),
      el("div", { className:"heading-copy" }, [
        el("div", { className:"screen-eyebrow", text:"MANO Kid · Care Home" }),
        el("h1", { text:title }),
        el("p", { text:desc })
      ])
    ]);
  }

  function cardEl(children, extra) {
    return el("section", { className:"detail-card" + (extra ? " " + extra : "") }, children);
  }

  function noteEl(msg, kind) {
    return el("div", { className:"care-message" + (kind ? " " + kind : ""), text:msg, attrs:{ role:"note" } });
  }

  function routeBtn(text, destination, subtle) {
    return el("button", { type:"button", className:subtle ? "outline-cta" : "solid-cta", text:text, attrs:{ "data-route":destination } });
  }

  function blankEl(text) {
    return el("div", { className:"blank-state", text:text });
  }

  function noServerEl() {
    return noteEl("این نسخه برای بازبینی طراحی است. داده‌های این صفحه فقط تا زمان تازه‌سازی باز می‌مانند؛ به سرور، پرونده واقعی یا داروساز ارسال نمی‌شوند.", "muted");
  }

  function headerHintEl() {
    return el("div", { className:"screen-disclaimer", text:"پیش‌نمایش داخلی · اتصال بالینی غیرفعال" });
  }

  function frag(items) {
    var f = document.createDocumentFragment();
    items.forEach(function (node) {
      if (node) f.appendChild(node);
    });
    return f;
  }

  function actions() {
    return [
      ["symptoms","بررسی علائم","غربالگری اولیه و علائم هشدار","coral","◉"],
      ["pharmacist","پرسش دارویی","پیش‌نویس پرسش برای داروساز","forest","●"],
      ["treatment","برنامه درمان","ثبت اطلاعات نسخه، بدون محاسبه دوز","gold","▤"],
      ["growth","رشد کودک","ثبت قد و وزن اندازه‌گیری‌شده","sage","↗"],
      ["vaccines","واکسیناسیون","ثبت سوابق؛ بدون موعد ساختگی","blue","✳"],
      ["supplements","مکمل و بهداشت","راهنمای انتخاب محصول","mint","✿"],
      ["medicines","راهنمای دارو","بدون دوز یا فرآورده تأییدنشده","peach","◧"],
      ["profile","پرونده کودک","اطلاعات اولیه در این نشست","slate","◌"]
    ];
  }

  function quickLinksEl(filter) {
    var grid = el("div", { className:"screen-tools" });
    actions().filter(function (item) { return !filter || filter(item); }).forEach(function (item) {
      grid.appendChild(
        el("button", { type:"button", className:"screen-tool " + item[3], attrs:{ "data-route":item[0] } }, [
          el("span", { className:"screen-tool-glyph", text:item[4], attrs:{ "aria-hidden":"true" } }),
          el("strong", { text:item[1] }),
          el("small", { text:item[2] })
        ])
      );
    });
    return grid;
  }

  function labeledInput(labelText, inputOpts) {
    return el("label", {}, [labelText, el("input", inputOpts)]);
  }

  function renderProfile() {
    var p = state.profile || {};
    var form = el("form", { id:"profile-form", className:"field-stack" }, [
      labeledInput("نام مستعار کودک", { type:"text", name:"name", value:p.name || "", required:true, attrs:{ maxlength:"30", placeholder:"مثلاً فرزند من", autocomplete:"off" } }),
      labeledInput("سن دقیق بر حسب ماه", { type:"number", name:"months", value:p.months == null ? "" : String(p.months), required:true, attrs:{ inputmode:"numeric", min:"0", max:"216", step:"1", placeholder:"مثلاً ۲۴" } }),
      labeledInput("تاریخ تولد (اختیاری، فقط برای نمایش)", { type:"text", name:"birth", value:p.birth || "", attrs:{ maxlength:"30", placeholder:"مثلاً ۱۴۰۳/۰۵/۰۱" } }),
      el("button", { className:"solid-cta", type:"submit", text:"ثبت در این نشست" })
    ]);
    var summary = state.profile
      ? el("p", { className:"muted-text", text:p.name + " · " + fa(p.months) + " ماه" })
      : blankEl("هنوز هیچ پرونده‌ای ثبت نشده است.");
    return frag([
      headingEl("پرونده کودک", "بدون عکس کودک، با کنترل کامل والدین بر اطلاعات"),
      cardEl([form]),
      noteEl("ثبت این فرم در حافظه موقت همین صفحه انجام می‌شود و با بستن یا تازه‌سازی پاک می‌شود. برای پرونده واقعی اتصال امن و رضایت آگاهانه لازم است.", "muted"),
      cardEl([
        el("div", { className:"line-between" }, [
          el("strong", { text:"اطلاعات ثبت‌شده در این نشست" }),
          el("span", { className:"mini-chip", text:state.profile ? "ثبت موقت" : "خالی" })
        ]),
        summary,
        el("button", { type:"button", className:"text-danger", text:"پاک‌سازی تمام داده‌های این نشست", attrs:{ "data-action":"clear-session" } })
      ])
    ]);
  }

  function renderSymptoms() {
    var result = state.symptom;
    var topicSelect = el("select", { name:"topic", required:true }, [
      ["", "انتخاب کنید"],
      ["تب", "تب"],
      ["سرفه یا دشواری تنفس", "سرفه یا دشواری تنفس"],
      ["آبریزش یا گرفتگی بینی", "آبریزش یا گرفتگی بینی"],
      ["چشم قرمز یا ترشح چشم", "چشم قرمز یا ترشح چشم"],
      ["استفراغ یا اسهال", "استفراغ یا اسهال"],
      ["سایر", "سایر"]
    ].map(function (opt) {
      return el("option", { value:opt[0], text:opt[1] });
    }));
    var dangerOptions = [
      ["breath", "دشواری شدید در تنفس یا کبودی"],
      ["seizure", "تشنج"],
      ["conscious", "کاهش هوشیاری یا پاسخ‌ندادن"],
      ["severe", "وضعیت عمومی بسیار بد یا علائم شدید نگران‌کننده"]
    ];
    var fieldset = el("fieldset", { className:"flags" }, [
      el("legend", { text:"آیا هرکدام از این علائم وجود دارد؟" })
    ].concat(dangerOptions.map(function (item) {
      return el("label", {}, [
        el("input", { type:"checkbox", name:"danger", value:item[0] }),
        " " + item[1]
      ]);
    })));
    var form = el("form", { className:"field-stack", id:"symptom-form" }, [
      el("label", {}, ["علامت اصلی", topicSelect]),
      el("div", { className:"form-two" }, [
        labeledInput("سن کودک (ماه)", { name:"age", type:"number", required:true, value:state.profile ? String(state.profile.months) : "", attrs:{ min:"0", max:"216", inputmode:"numeric", step:"1", placeholder:"سن دقیق" } }),
        labeledInput("دمای اندازه‌گیری‌شده (°C)", { name:"temp", type:"number", attrs:{ min:"30", max:"44", step:"0.1", inputmode:"decimal", placeholder:"اختیاری" } })
      ]),
      fieldset,
      el("button", { className:"solid-cta", type:"submit", text:"بررسی علائم هشدار" })
    ]);
    var resultCard = result ? cardEl([
      el("h2", { text:"نتیجه غربالگری اولیه" }),
      noteEl(
        result.urgent
          ? "یک یا چند نشانه پرخطر انتخاب یا ثبت شده است. ارزیابی فوری پزشکی لازم است. در شرایط تهدیدکننده حیات فوراً با خدمات اورژانس محلی تماس بگیرید."
          : "براساس پاسخ‌های واردشده، این ابزار اجازه رد خطر یا تشخیص بیماری را ندارد. اگر وضعیت کودک نگران‌کننده است با پزشک یا داروساز مشورت کنید.",
        result.urgent ? "danger" : "caution"
      ),
      result.reasons.length ? el("p", { className:"muted-text", text:"دلیل هشدار: " + result.reasons.join("، ") }) : null,
      routeBtn("پرسش دارویی غیرفوری", "pharmacist", true)
    ]) : null;
    return frag([
      headingEl("بررسی علائم کودک", "پرسش‌های ضروری برای تشخیص علائم هشدار، نه تشخیص بیماری"),
      cardEl([form]),
      resultCard,
      noteEl("به‌ویژه در شیرخوار زیر ۳ ماه، دمای ۳۸°C یا بالاتر نیازمند ارزیابی فوری پزشکی است. این فرم جایگزین ویزیت نیست.", "danger"),
      noServerEl()
    ]);
  }

  function renderPharmacist() {
    var catSelect = el("select", { name:"category", required:true },
      ["دارو و فرآورده","ایمنی مصرف","مکمل و بهداشت","پیگیری پس از مشاوره"].map(function (opt) {
        return el("option", { value:opt, text:opt, selected:state.pharmacistCategory === opt });
      })
    );
    var textarea = el("textarea", { name:"question", required:true, value:state.question, attrs:{ rows:"5", maxlength:"1200", placeholder:"برای پیش‌نمایش از اطلاعات واقعی بیمار استفاده نکنید." } });
    var form = el("form", { id:"question-form", className:"field-stack" }, [
      el("label", {}, ["موضوع پرسش", catSelect]),
      el("label", {}, ["پرسش خود را بنویسید", textarea]),
      el("button", { className:"solid-cta", type:"submit", text:"نگه‌داشتن پیش‌نویس در این نشست" })
    ]);
    var savedCard = state.question ? cardEl([
      el("h2", { text:"پیش‌نویس ثبت‌شده" }),
      el("p", { className:"muted-text", text:state.question }),
      el("span", { className:"mini-chip", text:"ارسال نشده" })
    ]) : null;
    return frag([
      headingEl("پرسش از داروساز", "تفکیک روشن پیش‌نویس از مشاوره انسانی تأییدشده"),
      noteEl("ارسال واقعی غیرفعال است. هیچ داروساز آن‌لاین یا پاسخ بالینی خودکار در این پیش‌نمایش وجود ندارد.", "caution"),
      cardEl([form]),
      savedCard,
      noServerEl()
    ]);
  }

  function renderGrowth() {
    var form = el("form", { id:"growth-form", className:"field-stack" }, [
      el("div", { className:"form-two" }, [
        labeledInput("وزن (kg)", { type:"number", name:"kg", attrs:{ min:"0.5", max:"250", step:"0.01", inputmode:"decimal", placeholder:"مثلاً ۱۲٫۵" } }),
        labeledInput("قد (cm)", { type:"number", name:"cm", attrs:{ min:"20", max:"230", step:"0.1", inputmode:"decimal", placeholder:"مثلاً ۸۵" } })
      ]),
      el("p", { className:"field-hint", text:"حداقل یکی از دو اندازه را وارد کنید." }),
      el("button", { type:"submit", className:"solid-cta", text:"ثبت موقت اندازه‌گیری" })
    ]);
    var recordsBody = state.measurements.length
      ? el("div", { className:"records" }, state.measurements.map(function (m) {
          var summary = (m.kg ? fa(m.kg) + " کیلوگرم" : "") + (m.cm ? " · " + fa(m.cm) + " سانتی‌متر" : "");
          return el("div", { className:"record-line" }, [
            el("strong", { text:m.when }),
            el("span", { text:summary })
          ]);
        }))
      : blankEl("هنوز اندازه‌ای ثبت نشده است.");
    return frag([
      headingEl("رشد کودک", "ثبت اندازه‌گیری‌های واقعی؛ بدون درصدک ساختگی"),
      cardEl([form]),
      cardEl([el("h2", { text:"سوابق این نشست" }), recordsBody]),
      noteEl("برای تفسیر دقیق رشد به سن، جنس مناسب نمودار، اندازه‌گیری صحیح و استاندارد رسمی WHO نیاز است. این پیش‌نمایش وضعیت طبیعی یا غیرطبیعی اعلام نمی‌کند.", "caution"),
      noServerEl()
    ]);
  }

  function renderVaccines() {
    var form = el("form", { className:"field-stack", id:"vaccine-form" }, [
      labeledInput("نام واکسن ثبت‌شده", { type:"text", name:"name", required:true, attrs:{ maxlength:"70", placeholder:"نام درج‌شده در کارت واکسن" } }),
      labeledInput("تاریخ تزریق ثبت‌شده", { type:"date", name:"date", required:true }),
      el("button", { type:"submit", className:"solid-cta", text:"ثبت موقت سابقه" })
    ]);
    var recordsBody = state.vaccines.length
      ? el("div", { className:"records" }, state.vaccines.map(function (x) {
          return el("div", { className:"record-line" }, [
            el("strong", { text:x.name }),
            el("span", { text:x.date, attrs:{ dir:"ltr" } })
          ]);
        }))
      : blankEl("هنوز سوابقی ثبت نشده است.");
    return frag([
      headingEl("واکسیناسیون", "ثبت سوابق والدین؛ بدون محاسبه خودکار موعد"),
      cardEl([form]),
      cardEl([el("h2", { text:"سوابق واردشده" }), recordsBody]),
      noteEl("این موارد خوداظهاری‌اند و تأیید نشده‌اند. تعیین واکسن بعدی به سن دقیق، کشور، برنامه رسمی و تاریخچه تأییدشده نیاز دارد.", "caution"),
      noServerEl()
    ]);
  }

  function renderTreatment() {
    var form = el("form", { className:"field-stack", id:"treatment-form" }, [
      labeledInput("نام دارو یا فرآورده", { name:"medicine", required:true, attrs:{ maxlength:"90", placeholder:"عین نام و قدرت روی نسخه", autocomplete:"off" } }),
      labeledInput("دستور ثبت‌شده در نسخه", { name:"directions", required:true, attrs:{ maxlength:"220", placeholder:"فقط آنچه داروساز یا پزشک تأیید کرده است" } }),
      el("button", { className:"solid-cta", type:"submit", text:"افزودن به پیش‌نویس این نشست" })
    ]);
    var recordsBody = state.treatment.length
      ? el("div", { className:"records" }, state.treatment.map(function (m) {
          return el("div", { className:"record-line" }, [
            el("strong", { text:m.name }),
            el("span", { text:m.directions })
          ]);
        }))
      : blankEl("هیچ دارویی ثبت نشده است.");
    return frag([
      headingEl("برنامه مراقبت و درمان", "ثبت اطلاعات نسخه؛ بدون تولید دوز یا یادآوری ساختگی"),
      cardEl([form]),
      cardEl([el("h2", { text:"داروهای ثبت‌شده" }), recordsBody]),
      noteEl("این فهرست نسخه پزشکی، تأیید داروساز، محاسبه دوز یا دستور اجرایی نیست. ذخیره ابری، یادآور و تأیید بالینی در این پیش‌نمایش وجود ندارد.", "caution"),
      noServerEl()
    ]);
  }

  function renderMedicines() {
    return frag([
      headingEl("راهنمای اطلاعات دارویی", "ورود از مسیر ایمن؛ بدون بانک دارویی ساختگی"),
      cardEl([
        el("h2", { text:"اطلاعات دارویی کودک" }),
        el("p", { className:"muted-text", text:"در این نسخه بانک فرآورده‌های ایران، دوز وزنی یا تداخل‌های دارویی هنوز به سرویس معتبر متصل نشده‌اند. هیچ دوز یا مشخصات فرآورده‌ای حدس زده نمی‌شود." }),
        el("div", { className:"button-stack" }, [
          routeBtn("ثبت اطلاعات نسخه", "treatment"),
          routeBtn("ثبت پرسش برای داروساز", "pharmacist", true)
        ])
      ]),
      noteEl("برای تصمیم درباره دارو باید نام فرآورده، غلظت، شکل دارویی، سن و وزن معتبر، داروهای هم‌زمان، حساسیت‌ها و شرایط بالینی بررسی شوند.", "caution")
    ]);
  }

  function buildProductRowEls(groupId) {
    return SUPPLEMENTS_HYGIENE_PRODUCTS.filter(function (p) { return p.group === groupId; }).map(function (p) {
      return el("button", {
        type:"button",
        className:"supp-row",
        attrs:{ "data-product":p.id, "aria-label":p.title + " — " + p.ageHint }
      }, [
        el("span", { className:"supp-row-art" }, [createDuoIcon(p.icon)]),
        el("span", { className:"supp-row-body" }, [
          el("span", { className:"supp-row-title", text:p.title, style:{ display:"block" } }),
          el("span", { className:"supp-row-sub", text:p.subtitle, style:{ display:"block" } })
        ]),
        el("span", { className:"supp-row-meta" }, [
          el("span", { className:"supp-age" + (p.group === "hygiene" ? " hygiene" : ""), text:p.ageHint }),
          el("span", { className:"supp-chevron", text:"‹", attrs:{ "aria-hidden":"true" } })
        ])
      ]);
    });
  }

  function renderSupplementsHomeCard() {
    var container = document.getElementById("supplements-home-card");
    if (!container) return;
    var activeGroup = state.suppGroup === "hygiene" ? "hygiene" : "supplements";
    var tabNodes = SUPPLEMENTS_HYGIENE_GROUPS.map(function (g) {
      var sel = g.id === activeGroup;
      return el("button", {
        type:"button",
        className:"supp-tab" + (sel ? " active" : ""),
        attrs:{ role:"tab", "aria-selected":sel ? "true" : "false", "data-supp-group":g.id }
      }, [
        createDuoIcon(g.icon),
        el("span", { text:g.label }),
        el("span", { className:"supp-count", text:g.count })
      ]);
    });
    container.replaceChildren(
      el("div", { className:"supp-header" }, [
        el("div", { className:"supp-header-art" }, [createDuoIcon("header")]),
        el("div", { className:"supp-header-copy" }, [
          el("div", { className:"supp-title-row" }, [
            el("h2", { text:"مکمل‌ها و بهداشت کودک" }),
            createVerifiedIcon()
          ]),
          el("p", { className:"supp-subtitle", text:"دسته‌بندی ایمن روزمره • برای نکات انتخاب لمس کنید" })
        ]),
        el("button", { type:"button", className:"supp-all-btn", text:"همه راهنماها", attrs:{ "data-supp-all":"1" } })
      ]),
      el("div", { className:"supp-tabs", attrs:{ role:"tablist", "aria-label":"دسته‌بندی مکمل و بهداشت" } }, tabNodes),
      el("div", { className:"supp-list", attrs:{ role:"tabpanel" } }, buildProductRowEls(activeGroup)),
      el("div", { className:"supp-footer" }, [
        el("button", { type:"button", className:"solid-cta supp-cta", attrs:{ "data-supp-pharmacist":"1" } }, [
          createPharmacyIcon(),
          el("span", { text:"پرسش از داروساز" })
        ])
      ])
    );
  }

  function openProductSheet(productId) {
    var product = SUPPLEMENTS_HYGIENE_PRODUCTS.find(function (item) { return item.id === productId; });
    if (!product || !cover || !dialog) return;
    state.sheetProductId = product.id;
    dialog.replaceChildren(
      el("div", { className:"sheet-handle", attrs:{ "aria-hidden":"true" } }),
      el("div", { className:"sheet-head" }, [
        el("div", { className:"sheet-art" }, [createDuoIcon(product.icon)]),
        el("div", { className:"sheet-head-copy" }, [
          el("h3", { id:"sheet-title", text:product.title }),
          el("div", { className:"sheet-chips" }, [
            el("span", { className:"sheet-chip", text:product.categoryTag }),
            el("span", { className:"supp-age" + (product.group === "hygiene" ? " hygiene" : ""), text:product.ageHint })
          ])
        ]),
        el("button", { type:"button", className:"sheet-close", text:"×", attrs:{ "data-sheet-close":"1", "aria-label":"بستن" } })
      ]),
      el("p", { className:"sheet-sub", text:product.subtitle }),
      el("div", { className:"sheet-tips" }, [
        el("strong", { text:"نکات ایمن انتخاب و مصرف" }),
        el("ul", {}, product.tips.map(function (t) { return el("li", { text:t }); }))
      ]),
      el("div", { className:"sheet-disclaimer", text:"برند تجاری یا دوز اختصاصی در این کارت تعیین نمی‌شود؛ پیش از شروع یا ترکیب مکمل‌ها با داروساز مشورت کنید.", attrs:{ role:"note" } }),
      el("button", { type:"button", className:"solid-cta supp-cta", attrs:{ "data-sheet-pharmacist":"1" } }, [
        createPharmacyIcon(),
        el("span", { text:"پرسش از داروساز درباره این محصول" })
      ])
    );
    cover.classList.add("show");
  }

  function closeSheet() {
    if (!cover) return;
    cover.classList.remove("show");
    state.sheetProductId = null;
  }

  function renderSupplements() {
    return frag([
      headingEl("مکمل‌ها و بهداشت کودک", "انتخاب آگاهانه با راهنمایی داروساز و آیکون‌های تفکیک‌شده"),
      cardEl([
        el("h2", { text:"مکمل‌های تغذیه‌ای کودک" }),
        el("div", { className:"supp-list", style:{ padding:"0" } }, buildProductRowEls("supplements"))
      ]),
      cardEl([
        el("h2", { text:"بهداشت پوست، مو و دهان" }),
        el("div", { className:"supp-list", style:{ padding:"0" } }, buildProductRowEls("hygiene"))
      ]),
      cardEl([
        el("button", { type:"button", className:"solid-cta supp-cta", text:"پرسش تخصصی از داروساز", attrs:{ "data-supp-pharmacist":"1" } })
      ]),
      noteEl("برندها، موجودی و اثربخشی محصولات تا زمان تطبیق با داده رسمی و بررسی انسانی نمایش داده نمی‌شوند.", "muted")
    ]);
  }

  function renderSearch() {
    return frag([
      headingEl("جست‌وجوی بخش‌ها", "جست‌وجوی واقعی امکانات برنامه، نه بانک دارویی متصل‌نشده"),
      cardEl([
        el("label", { className:"field-stack" }, [
          "نام بخش",
          el("input", { id:"section-search", type:"search", attrs:{ placeholder:"مثلاً رشد، واکسن، دارو", autocomplete:"off", "aria-label":"جستجوی بخش‌های برنامه" } })
        ])
      ]),
      el("div", { id:"search-results" }, [quickLinksEl()])
    ]);
  }

  function renderAlerts() {
    return frag([
      headingEl("اعلان‌ها", "یادآورها فقط با برنامه معتبر و رضایت والد فعال می‌شوند"),
      cardEl([blankEl("اعلان فعالی وجود ندارد. این نسخه به سرویس اعلان و زمان‌بندی متصل نیست.")]),
      routeBtn("مشاهده برنامه درمان", "treatment"),
      noServerEl()
    ]);
  }

  function renderTools() {
    return frag([
      headingEl("ابزارهای MANO Kid", "مسیرهای کوتاه و ساده برای نیازهای واقعی خانواده"),
      quickLinksEl(),
      noteEl("هر بخش به‌صورت مستقل باز می‌شود. داده‌های این نسخه با پرونده واقعی همگام نمی‌شوند.", "muted")
    ]);
  }

  function renderEmergency() {
    var flags = [
      "تنگی نفس شدید، کبودی لب‌ها یا ناتوانی در صحبت و گریه‌کردن",
      "تب ۳۸ درجه یا بالاتر در نوزاد زیر ۳ ماه",
      "تشنج، بی‌حالی شدید، گیجی یا بیدار نشدن کودک",
      "بلعیدن دارو، مواد شوینده یا مشکوک به مسمومیت دارویی",
      "خونریزی کنترل‌نشده یا ضربه شدید به سر همراه با استفراغ"
    ];
    return frag([
      headingEl("راهنمای فوری اورژانس کودک", "در صورت مشاهده هر یک از علائم زیر بدون معطلی با اورژانس ۱۱۵ تماس بگیرید"),
      noteEl("اورژانس پیش‌بیمارستانی ایران: ۱۱۵ · مرکز اطلاع‌رسانی داروها و سموم: ۱۹۰", "danger"),
      cardEl([
        el("h2", { text:"علائم خطر نیازمند مراجعه فوری" }),
        el("ul", { className:"guide-list" }, flags.map(function (item) {
          return el("li", { text:item });
        }))
      ]),
      el("a", { className:"solid-cta", text:"تماس فوری با اورژانس ۱۱۵", attrs:{ href:"tel:115" } }),
      routeBtn("بررسی علائم کودک", "symptoms", true)
    ]);
  }

  function renderScreen(key) {
    switch (key) {
      case "profile": return renderProfile();
      case "symptoms": return renderSymptoms();
      case "pharmacist": return renderPharmacist();
      case "growth": return renderGrowth();
      case "vaccines": return renderVaccines();
      case "medicines": return renderMedicines();
      case "care": case "treatment": case "addDrug": return renderTreatment();
      case "supplements": return renderSupplements();
      case "search": return renderSearch();
      case "alerts": return renderAlerts();
      case "emergency": return renderEmergency();
      default: return renderTools();
    }
  }

  function syncHome() {
    var p = state.profile;
    var name = document.querySelector(".profilename");
    var sub = document.querySelector(".profilesub");
    if (name) name.textContent = p ? (p.name + " · پرونده کودک") : "پرونده کودک";
    if (sub) sub.textContent = p ? (fa(p.months) + " ماه · ثبت موقت در این نشست") : "برای شخصی‌سازی، اطلاعات کودک را وارد کنید";
    var details = document.querySelectorAll(".caredesc");
    if (details[0]) details[0].textContent = state.treatment.length ? fa(state.treatment.length) + " مورد در پیش‌نویس درمان این نشست" : "هنوز دارویی ثبت نشده است.";
    if (details[1]) details[1].textContent = state.vaccines.length ? fa(state.vaccines.length) + " سابقه خوداظهاری در این نشست" : "نمایش موعد بعدی فقط پس از تکمیل سوابق معتبر";
    var tag = document.getElementById("preview-tag"); if (tag) tag.textContent = "پیش‌نمایش داخلی";
    renderSupplementsHomeCard();
  }

  function updateBottom(key) {
    var map = { home:"home",profile:"profile",growth:"growth",pharmacist:"pharmacist",care:"care",treatment:"care",addDrug:"care",vaccines:"care",symptoms:"home",medicines:"pharmacist",supplements:"care",tools:"home",alerts:"home",search:"home",emergency:"home" };
    Array.prototype.forEach.call(nav.querySelectorAll("button"), function (tab) {
      var attr = tab.getAttribute("onclick") || "";
      var selected = attr.indexOf("'" + (map[key] || "home") + "'") >= 0;
      tab.classList.toggle("sel", selected);
      if (selected) tab.setAttribute("aria-current", "page"); else tab.removeAttribute("aria-current");
    });
  }

  function render() {
    var key = state.route;
    home.hidden = key !== "home"; host.hidden = key === "home";
    if (key === "home") syncHome(); else {
      host.replaceChildren(headerHintEl(), renderScreen(key));
      if (key === "search") wireSearch();
      if (key === "symptoms") {
        var f = host.querySelector("#symptom-form");
        var keep = state.symptomInput;
        if (f && keep) {
          f.elements.namedItem("topic").value = keep.topic || "";
          f.elements.namedItem("age").value = keep.age !== "" ? keep.age : (state.profile ? String(state.profile.months) : "");
          f.elements.namedItem("temp").value = keep.temp || "";
          Array.prototype.forEach.call(f.querySelectorAll('input[name="danger"]'), function (x) { x.checked = keep.danger.includes(x.value); });
        }
      }
    }
    updateBottom(key);
    window.scrollTo({ top:0, behavior:"instant" });
    document.title = "MANO Kid — " + (key === "home" ? "خانه" : key);
  }

  function sanitizeRoute(k) {
    return routes.indexOf(k) > -1 ? k : "home";
  }

  function go(route) {
    shell.querySelectorAll(".status-toast").forEach(function (t) { t.remove(); });
    state.route = sanitizeRoute(route);
    var hash = state.route === "home" ? "" : ("#" + state.route);
    if (window.location.hash !== hash) window.location.hash = hash;
    render();
  }

  function wireSearch() {
    var input = document.getElementById("section-search");
    if (!input) return;
    input.addEventListener("input", function () {
      var q = input.value.trim().toLocaleLowerCase("fa");
      var results = document.getElementById("search-results");
      if (!results) return;
      results.replaceChildren(quickLinksEl(function (item) {
        return !q || (item[1] + " " + item[2]).toLocaleLowerCase("fa").indexOf(q) !== -1;
      }));
    });
  }

  function showMessage(s) {
    var e = document.createElement("div");
    e.className = "status-toast"; e.textContent = s; e.setAttribute("role", "status");
    shell.appendChild(e);
    window.setTimeout(function () { e.remove(); }, 3400);
  }

  function value(form, name) { return String(new FormData(form).get(name) || "").trim(); }

  host.addEventListener("click", function (event) {
    var productBtn = event.target.closest("[data-product]");
    if (productBtn) { event.preventDefault(); openProductSheet(productBtn.getAttribute("data-product")); return; }
    var pharmBtn = event.target.closest("[data-supp-pharmacist]");
    if (pharmBtn) { event.preventDefault(); state.pharmacistCategory = "مکمل و بهداشت"; go("pharmacist"); return; }
    var route = event.target.closest("[data-route]");
    if (route) { event.preventDefault(); go(route.getAttribute("data-route")); return; }
    var action = event.target.closest("[data-action]");
    if (action && action.getAttribute("data-action") === "clear-session") {
      state.profile = null; state.treatment = []; state.vaccines = []; state.measurements = []; state.question = ""; state.symptom = null; state.symptomInput = { topic:"", age:"", temp:"", danger:[] }; state.pharmacistCategory = "دارو و فرآورده";
      showMessage("داده‌های موقت پاک شدند"); render();
    }
  });

  var suppHomeCard = document.getElementById("supplements-home-card");
  if (suppHomeCard) {
    suppHomeCard.addEventListener("click", function (event) {
      var tab = event.target.closest("[data-supp-group]");
      if (tab) { state.suppGroup = tab.getAttribute("data-supp-group"); renderSupplementsHomeCard(); return; }
      var productBtn = event.target.closest("[data-product]");
      if (productBtn) { openProductSheet(productBtn.getAttribute("data-product")); return; }
      if (event.target.closest("[data-supp-all]")) { go("supplements"); return; }
      if (event.target.closest("[data-supp-pharmacist]")) { state.pharmacistCategory = "مکمل و بهداشت"; go("pharmacist"); return; }
    });
  }

  if (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target.closest("[data-sheet-close]")) { closeSheet(); return; }
      if (event.target.closest("[data-sheet-pharmacist]")) {
        closeSheet();
        state.pharmacistCategory = "مکمل و بهداشت";
        go("pharmacist");
      }
    });
  }

  host.addEventListener("submit", function (event) {
    event.preventDefault(); var f = event.target;
    if (f.id === "profile-form") {
      var months = Number(value(f, "months")); var name = value(f, "name");
      if (!name || !Number.isInteger(months) || months < 0 || months > 216) { showMessage("سن ماهانه یا نام مستعار معتبر نیست"); return; }
      state.profile = { name:name, months:months, birth:value(f, "birth") }; showMessage("پرونده موقت ثبت شد"); render(); return;
    }
    if (f.id === "symptom-form") {
      var data = new FormData(f), age = Number(data.get("age")), tempS = value(f, "temp"), temp = tempS === "" ? null : Number(tempS);
      if (!Number.isInteger(age) || age < 0 || age > 216 || temp !== null && (!Number.isFinite(temp) || temp < 30 || temp > 44)) { showMessage("سن یا دمای واردشده معتبر نیست"); return; }
      var dangers = data.getAll("danger"), reasons = [];
      if (dangers.length) reasons.push("علائم خطر انتخاب‌شده");
      if (age < 3 && temp !== null && temp >= 38) reasons.push("تب ۳۸ درجه یا بالاتر در شیرخوار زیر ۳ ماه");
      state.symptomInput = { topic:value(f, "topic"), age:String(age), temp:tempS, danger:dangers.slice() }; state.symptom = { urgent:reasons.length > 0, reasons:reasons }; render(); return;
    }
    if (f.id === "question-form") { state.question = value(f, "question"); showMessage("پیش‌نویس فقط در این نشست حفظ شد"); render(); return; }
    if (f.id === "growth-form") {
      var kgS = value(f, "kg"), cmS = value(f, "cm");
      var kg = kgS ? Number(kgS) : null, cm = cmS ? Number(cmS) : null;
      if (kg === null && cm === null || kg !== null && (!Number.isFinite(kg) || kg < 0.5 || kg > 250) || cm !== null && (!Number.isFinite(cm) || cm < 20 || cm > 230)) { showMessage("وزن یا قد نامعتبر است"); return; }
      state.measurements.unshift({ kg:kg, cm:cm, when:new Date().toLocaleDateString("fa-IR") }); showMessage("اندازه‌گیری موقت ثبت شد"); render(); return;
    }
    if (f.id === "vaccine-form") { state.vaccines.unshift({ name:value(f, "name"), date:value(f, "date") }); showMessage("سابقه خوداظهاری ثبت شد"); render(); return; }
    if (f.id === "treatment-form") { state.treatment.unshift({ name:value(f, "medicine"), directions:value(f, "directions") }); showMessage("پیش‌نویس دارویی ثبت شد؛ تأیید بالینی نشده است"); render(); return; }
  });

  window.show = function (key) { closeSheet(); go(key); };
  window.hide = function () { if (cover && cover.classList.contains("show")) { closeSheet(); } else { go("home"); } };
  window.switchTab = function (button, key) { closeSheet(); if (key === "pharmacist") { state.pharmacistCategory = "دارو و فرآورده"; } go(key); };
  window.screenAlert = function () { closeSheet(); go("symptoms"); };
  window.addEventListener("hashchange", function () { closeSheet(); var k = sanitizeRoute(location.hash.replace("#", "")); if (state.route !== k) { state.route = k; render(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (cover && cover.classList.contains("show")) { closeSheet(); } else if (state.route !== "home") { go("home"); } } });
  function syncHeroReadinessStatus() {
    var bar = document.getElementById("hero-emergency-status");
    if (!bar) return;
    var online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
    bar.classList.toggle("is-offline", !online);
    var labelEl = document.getElementById("hero-status-text");
    var pillEl = document.getElementById("hero-status-pill");
    if (labelEl) {
      labelEl.textContent = online ? "آماده‌باش اورژانس ۲۴ ساعته" : "حالت آفلاین · راهنمای اورژانس فعال";
    }
    if (pillEl) {
      pillEl.textContent = online ? "آنلاین · ۱۱۵ آماده" : "آفلاین · ۱۱۵ آماده";
    }
  }
  window.addEventListener("online", syncHeroReadinessStatus);
  window.addEventListener("offline", syncHeroReadinessStatus);
  syncHeroReadinessStatus();

  state.route = sanitizeRoute(window.location.hash.replace("#", ""));
  render();
})();
