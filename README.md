<div align="center">

<img width="800" alt="Banner" src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=2,6,12,18,24&height=250&section=header&text=SecLab&fontSize=90&fontAlignY=38&animation=twinkling&fontColor=gradient&stroke=4f8ef7&strokeWidth=2&fontAlign=50"/>

# 🛡️🔬 SecLab | آزمایشگاه رایانش امن

### *Interactive Slides + Real Simulators + 3D Workbenches for Secure Computing*

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Three.js](https://img.shields.io/badge/Three.js-3D-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)
[![PWA](https://img.shields.io/badge/PWA-Offline%20Ready-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

**Read • Attack • Defend • Present**

[Features](#-features) • [Installation](#️-installation) • [Quick Start](#-quick-start) • [Curriculum](#-curriculum) • [Project Structure](#-project-structure) • [Contributing](#-contributing)

</div>

---

## 📖 Overview

**SecLab** is a live, interactive companion for the university course **"Fundamentals of Secure Computing" (مبانی رایانش امن)**. The instructor's lecture notes are turned into **12 chapters of slides**, and almost every slide ships with a **hands-on lab** — so students don't just read about SQL injection, firewall rules, or CVSS scoring, they perform and fix them in the browser.

It goes beyond a static slide deck: security logic lives in a **pure, unit-tested engine layer**, cryptography runs on the **real WebCrypto API**, eight **3D workbenches** (Three.js) simulate networks, portals, and incident timelines, and the whole app works **offline** as an installable PWA — with a built-in **presenter mode** for lecturing.

<div align="center">

### 🎯 **Why This Project?**

| **Learn by Doing** | **Real, Not Mocked** | **Presentation-Ready** | **Safe & Offline** |
|:---:|:---:|:---:|:---:|
| 68 interactive labs across 71 slides | AES-GCM, RSA-OAEP, ECDSA, ECDH, PBKDF2, HMAC via WebCrypto | Speaker view, timer, laser pointer, synced windows | All attacks are harmless string simulations; works without internet |

</div>

---

## ✨ Features

### ▶️ Content Pipeline — Notes → Slides → Labs → Quiz

```mermaid
graph LR
    A[Instructor Notes] --> B[12 Chapters]
    B --> C[71 Slides]
    C --> D[68 Interactive Labs]
    C --> E[3D Workbenches]
    B --> F[53 Quiz Questions]
    B --> G[78 Glossary Terms]
    D & E & F & G --> H{Learner}
    H --> I[Self-Study PWA]
    H --> J[Live Lecture Mode]

    style A fill:#1c2130
    style H fill:#1a3320
```

Every chapter follows the same shape: an **intro slide**, **one slide per section of the notes** (with a lab where it makes sense), and a **short quiz** with explanations.

---

### 🧪 Eight 3D Workbenches

Open `#/lab` to reach full simulators, each backed by a testable engine and rendered in a shared Three.js stage (bloom, vignette, reflections, labels, device models, sound):

| Phase | Workbench | Chapters | What You Do | Engine |
|:---:|---|:---:|---|---|
| 1 | 🧱 **Defensive Network** | 9 | Build a topology, write firewall rules, place IDS/IPS, run scan / brute-force / DDoS / lateral-movement / exfiltration | `core/netsim.ts` |
| 2 | 🕷️ **Vulnerable Portal** | 10 | Attack a fake university portal (SQLi, XSS, IDOR, CSRF), then patch it yourself | `core/minisql.ts`, `core/portal.ts` |
| 3 | 🔐 **Cryptography** | 4, 5 | Combine cipher, MAC, signature, and key exchange; watch packets on the wire; try sniffing, tampering, replay, MITM | `core/cryptoflow.ts` |
| 4 | 🔑 **Password & MFA** | 6, 7 | Wordlist cracking engine, KDF cost, password policy, TOTP/MFA | `core/vault.ts` |
| 4 | 🎯 **Risk & CVSS** | 2 | Register assets, threats, and vulnerabilities; compute risk; order the patch queue | `core/risk.ts` |
| 5 | 🗝️ **Access Control** | 8 | Write ACL / RBAC / ABAC policies and test them on real requests | `core/access.ts` |
| 5 | 🚨 **Incident Response** | 11, 12 | Analyze logs, contain the incident, write the report | `core/ir.ts` |
| 6 | 🔺 **CIA Triad** | 1 | Score events and controls on Confidentiality / Integrity / Availability; "which side broke?" drill | `core/cia.ts` |
| 6 | ⛓️ **Attack Chain & Malware** | 3 | 7 scenarios, 6 attack stages, 13 controls, and a budget optimizer | `core/killchain.ts` |

Each workbench is **lazy-loaded**, so the home page stays light.

---

### 🧰 Lab Kit — Reusable Exercise Templates

Per-chapter labs (`src/labs/ch01 … ch12`) are built from a shared kit in `src/labs/kit`:

- **Classification** — drag items to the right category
- **Scenario** — decide in a realistic situation
- **Step-by-step** — walk through a protocol (RSA, Diffie-Hellman, TLS…)
- **Ordering** — put steps in the correct sequence
- **Cards** — flip-and-recall review

---

### 🎤 Presentation Mode

| Key | Action |
|:---:|---|
| `F` | Full-screen with a floating toolbar |
| `N` | Speaker notes (suggested talking points + your own notes, saved in the browser) |
| `T` | Start / pause timer (choose total time; warns when close and when over) |
| `L` | Laser pointer |
| `P` | Open the **Presenter View** in a separate window |

The presenter window (`#/presenter/chapter/slide`) stays in sync with the audience window — **slide and timer** — through `BroadcastChannel`.

---

### ⚙️ Settings & Accessibility

Open `#/settings`:

- 🎨 Theme: auto / dark / light
- 🔠 Text size (3 levels)
- 🧘 Calm mode (reduced motion)
- 🖥️ 3D quality: auto / high / low
- 🔊 Sound on/off
- ⏱️ Default presentation time limit & hints
- 📴 Offline status
- 💾 **Export / import backup (JSON)** and clear all data

---

### 🛡 Production-Ready Details

- **Strict Security Headers** — CSP (`script-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`), HSTS, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, locked-down `Permissions-Policy`, COOP — all defined in `vercel.json`
- **Installable PWA** — Service Worker precaches every asset; an "Install App" button appears in supported browsers
- **Hash-based Routing** — no server rewrites required; deep links to any slide, lab, quiz, or term
- **Global Search** — `Ctrl+K` or `/` searches slides, glossary, and labs
- **RTL-First UI** — Vazirmatn + JetBrains Mono, right-to-left layout and navigation
- **171 Automated Tests** — the engine layer is pure TypeScript and fully testable
- **Type-Checked Build** — `tsc --noEmit` runs before every production build

---

## 🛠️ Installation

### Prerequisites

```
Node.js >= 18
npm
```

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/7Na7iD7/seclab.git
cd seclab

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

<details>
<summary><b>Available Scripts</b></summary>

| Script | What It Does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-check (`tsc --noEmit`) then production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Run all unit tests with Vitest |

</details>

---

## 🚀 Quick Start

### Browse the Course

1. Run `npm run dev` and open the printed local URL
2. Pick a chapter from the home page and move through the slides
3. Open the lab on a slide, then take the chapter quiz at the end

### Try a Workbench

Go to `#/lab` and choose one — for example **Vulnerable Portal**: attack it first, then apply the patches and re-test.

### Give a Lecture

Press `F` for full screen, `P` to open the presenter window, and `T` to start the timer.

### Run the Tests

```bash
npm test
```

### Deploy to Vercel

1. Push the project to a Git repository
2. In Vercel: **Add New Project** → select the repository
3. Framework Preset: **Vite** · Build Command: `npm run build` · Output Directory: `dist`
4. **Deploy** — routing is hash-based (no rewrites needed) and the security headers come from `vercel.json`

---

## 🎓 Curriculum

| # | Chapter | Focus |
|:---:|---|---|
| 1 | 🛡️ مفاهیم بنیادین امنیت | CIA, identity, secure-design principles, NIST CSF 2.0 |
| 2 | 🎯 تهدید، آسیب‌پذیری و مدیریت ریسک | CVE, CWE, CVSS, EPSS, KEV, prioritization |
| 3 | 🦠 حملات رایج و بدافزارها | Passive/active attacks, account attacks, MITM, DDoS |
| 4 | 🔑 مبانی رمزنگاری و رمزنگاری متقارن | Caesar, XOR & OTP, AES, AEAD, secure randomness |
| 5 | 🔐 رمزنگاری نامتقارن، امضای دیجیتال و ارتباط امن | RSA, Diffie-Hellman, signatures, certificates, TLS |
| 6 | #️⃣ توابع هش و ذخیرهٔ امن گذرواژه | SHA, HMAC, KDF, salt & pepper |
| 7 | 🔏 احراز هویت چندعاملی و امنیت حساب کاربری | MFA, TOTP, account security |
| 8 | 🗝️ مجوزدهی و کنترل دسترسی | ACL, RBAC, ABAC, IDOR, privilege escalation |
| 9 | 🧱 امنیت شبکه و سرویس‌های دفاعی | Firewall, segmentation, Wi-Fi, Zero Trust |
| 10 | 🕷️ امنیت نرم‌افزار، وب و سیستم‌عامل | OWASP, SQLi, XSS, CSRF, overflow, supply chain, hardening |
| 11 | 🚨 عملیات امن، پشتیبان‌گیری و پاسخ به رخداد | Backups, operations, incident response |
| 12 | 📚 مطالعهٔ موردی، جمع‌بندی و پرسش‌های مرور | Case study, summary, review questions |

**Totals:** 12 chapters · 71 slides · 68 labs · 53 quiz questions · 78 glossary terms

---

## ⌨️ Shortcuts & Routes

| Shortcut | Action |
|:---:|---|
| `←` / `PageDown` / `Space` | Next slide (RTL) |
| `→` / `PageUp` | Previous slide |
| `Home` / `End` | First / last slide |
| `O` | Overview |
| `F` | Presentation mode |
| `Ctrl+K` or `/` | Global search |

| Route | Page |
|---|---|
| `#/` | Home |
| `#/c/<chapter>/<slide>` | A chapter slide |
| `#/lab` · `#/lab/<id>` | Workbench index · a workbench |
| `#/quiz/<chapter>` | Chapter quiz |
| `#/glossary` · `#/glossary/<term>` | Glossary |
| `#/presenter/<chapter>/<slide>` | Presenter view |
| `#/settings` | Settings |

---

## 📂 Project Structure

```
seclab/
├── index.html
├── vite.config.ts                 # Vite + React + PWA + Vitest config
├── vercel.json                    # Build settings, CSP & security headers
├── public/                        # favicon + PWA icons
├── tests/                         # 21 Vitest files (171 tests) for the engine layer
└── src/
    ├── main.tsx
    ├── app/                       # Router, zustand store, pages & presentation tools
    │   ├── App.tsx  Home.tsx  DeckPage.tsx  QuizPage.tsx  GlossaryPage.tsx
    │   ├── Presenter.tsx  PresentTools.tsx  Palette.tsx  SettingsPage.tsx
    │   └── router.ts  store.ts  prefs.ts  present.ts  Pwa.tsx
    ├── content/                   # ch01 … ch12 slides + quizzes, glossary, metadata
    ├── core/                      # Pure, testable security logic (no UI)
    │   ├── netsim  portal  minisql  cryptoflow  vault  risk
    │   ├── access  ir  cia  killchain
    │   └── c04-… c12-…            # Per-chapter engines (AEAD, RSA, TLS, KDF, CSRF, XSS, SQLi…)
    ├── labs/                      # Per-chapter labs (ch01 … ch12) + shared kit/
    ├── workbench/                 # 3D workbenches + shared three/ stage
    │   ├── network  portal  crypto  password
    │   ├── risk  access  incident  cia  attack
    │   └── three/                 # stage, fx, materials, labels, devices, audio
    ├── ui/                        # Design kit & icons
    ├── lib/                       # Formatting & search helpers
    └── styles/global.css
```

### Architecture Overview

| Layer | Path | Role |
|---|---|---|
| **content** | `src/content` | Slides, quizzes, and glossary per chapter, following the lecture notes |
| **core** | `src/core` | Pure, unit-tested logic — WebCrypto flows, educational RSA, TOTP, access models, firewall, SQLi engine… |
| **labs** | `src/labs` | Per-chapter exercises; each chapter is lazy-loaded |
| **workbench** | `src/workbench` | Full 3D simulators built on the `core` engines |
| **ui** | `src/ui`, `src/labs/kit` | Design kit and reusable lab templates |
| **app** | `src/app` | Router, zustand store, theme, and all pages |

**Design rule:** UI never contains security logic. Every simulator calls an engine in `src/core`, which is why 171 tests can cover behavior without a browser.

---

## 🧱 Tech Stack

| Area | Tools |
|---|---|
| **UI** | React 18, TypeScript (strict), Framer Motion |
| **3D** | Three.js (OrbitControls, bloom, vignette, reflections) |
| **State** | Zustand (persisted preferences & progress) |
| **Build** | Vite 5, `vite-plugin-pwa` (Workbox `generateSW`) |
| **Testing** | Vitest |
| **Fonts** | Vazirmatn, JetBrains Mono (self-hosted via Fontsource) |
| **Crypto** | Browser WebCrypto — AES-GCM, RSA-OAEP, ECDSA, ECDH, PBKDF2, HMAC |
| **Hosting** | Vercel |

---

## 🐛 Troubleshooting

<details>
<summary><b>Vercel build fails with many <code>TS1005</code> / <code>TS1128</code> / <code>TS17008</code> errors</b></summary>

The errors come from broken source files, not from Vercel or npm. If files named `chunk*.ts(x)` appear under `src/` or `tests/`, the sources were split by mistake. Restore the last good commit's files, run `npm install && npm run build` locally, and only push once the build passes.

</details>

<details>
<summary><b>3D scenes are slow or laggy</b></summary>

Open `#/settings` and set **3D quality** to *Low*, or enable **Calm mode**. On weak GPUs, *Auto* will already pick a lighter profile.

</details>

<details>
<summary><b>The "Install App" button doesn't appear</b></summary>

PWA install needs a supported browser and HTTPS (or `localhost`). After the first load the Service Worker caches all files; reload once and check the address bar's install icon.

</details>

<details>
<summary><b>I don't see the latest version after deploying</b></summary>

The Service Worker updates automatically (`autoUpdate`). Close all tabs of the site and reopen, or hard-refresh once, to activate the new version.

</details>

<details>
<summary><b>The presenter window isn't syncing</b></summary>

Both windows must be from the same browser and origin — `BroadcastChannel` doesn't work across different browsers or profiles.

</details>

<details>
<summary><b><code>npm audit</code> reports vulnerabilities</b></summary>

They come from build-time dev dependencies and don't affect the deployed static site. Review them with `npm audit` and upgrade deliberately; avoid `npm audit fix --force` without re-running `npm run build && npm test`.

</details>

---

## 🔒 Safety Note

All attack demonstrations are **harmless simulations on strings and in-memory models**. Nothing in SecLab scans, attacks, or touches real systems — the CSP even blocks outgoing network requests (`connect-src 'self'`). It is built for learning defense.

---

## 🤝 Contributing

Contributions are welcome! Here's how to get started:

```bash
# 1. Fork the repository on GitHub

# 2. Clone your fork
git clone https://github.com/YOUR_USERNAME/seclab.git

# 3. Create a feature branch
git checkout -b feature/your-feature-name

# 4. Make your changes — and make sure everything passes
npm run build && npm test

# 5. Commit, push, and open a Pull Request
git commit -m "Add: description of your change"
git push origin feature/your-feature-name
```

### Areas to Contribute

| Area | Ideas |
|------|-------|
| 🧪 **Labs** | New exercises using the `src/labs/kit` templates |
| 🧱 **Workbenches** | New 3D scenarios on top of the `src/core` engines |
| 🌍 **i18n** | English version of the slides, quizzes, and glossary |
| ♿ **Accessibility** | Screen-reader labels and keyboard paths for 3D workbenches |
| 🧰 **Testing** | Component tests for labs; property-based tests for engines |
| 📖 **Docs** | Authoring guide for adding a new chapter or workbench |

---

## 🙏 Acknowledgments

<div align="center">

### Built With

[![React](https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev)

### Special Thanks To

**Course Instructor** | **Open Source Community** | **NIST & OWASP**
:---: | :---: | :---:
For the lecture notes this project is built on | React, Three.js, Vite, Zustand, Framer Motion, Vitest | Public frameworks and guidance referenced in the course

</div>

---

<div align="center">

<img width="800" alt="Footer" src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=2,6,12,18,24&height=200&section=footer&text=SecLab&fontSize=70&fontAlignY=62&animation=twinkling&fontColor=gradient&stroke=3ecf8e&strokeWidth=2&desc=Learn%20security%20by%20breaking%20and%20fixing%20it.&descSize=20&descAlignY=80&descAlign=50"/>

### ✨ **Built with ❤️ for secure computing education** ✨

Developed by **Navid Afzali**

[![GitHub](https://img.shields.io/badge/GitHub-7Na7iD7-181717?style=for-the-badge&logo=github)](https://github.com/7Na7iD7)

</div>
