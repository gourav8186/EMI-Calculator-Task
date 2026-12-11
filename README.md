# LoanLens — Smart Loan EMI Calculator

**LoanLens** (*Borrow with clarity.*) is a responsive, accessible React web application for planning reducing-balance loans. It calculates monthly EMIs, total interest, total repayment, a month-by-month amortization balance curve, and a Year-1 principal progress milestone in real time.

---

## Features

- **Real-time EMI calculation**: Updates instantly on every valid change without requiring a submit button.
- **Synchronized inputs & range sliders**: Numeric inputs (supporting `en-IN` comma pasting) stay synchronized with custom-styled native range sliders.
- **Years / Months segmented toggle**: Switches tenure units seamlessly while preserving the underlying repayment duration.
- **Inline field validation**: Allows temporary clearing while editing, validates numeric bounds and whole-month constraints, and hides misleading outputs whenever an input is invalid.
- **Horizontal borrowing-cost breakdown**: Compares principal vs. total interest with percentage legends instead of a traditional pie/donut chart.
- **Custom SVG Repayment Journey chart**: Plots outstanding loan balance from start to zero with milestone markers, `ResizeObserver`-backed responsive scaling, pointer hover/tap inspection, and Left/Right arrow keyboard navigation.
- **First Repayment Milestone**: Highlights principal repaid, remaining balance, and percentage cleared after the first 12 payments (or the full tenure if shorter).
- **Accessible by design**: Semantic HTML, associated labels, `aria-invalid`, `aria-describedby`, `aria-live` status announcements, `>= 44px` interactive controls, and `prefers-reduced-motion` support.

---

## Technology Stack

- **React 19** + **Vite 8** (JavaScript ES6+)
- **Custom CSS3** (design tokens, CSS Grid/Flexbox, tabular numerals)
- **Lucide React** (UI icons)
- **Custom SVG** (logo mark and responsive repayment area chart)
- **Vitest** (unit testing)
- **ESLint** (flat config code quality checks)

---

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation

```bash
git clone https://github.com/gourav8186/EMI-Calculator-Task-.git
cd EMI-Calculator-Task-
npm install
```

Start the development server locally:

```bash
npm run dev
```

Then open the local URL printed by Vite (typically `http://localhost:5173/`) in your browser.

### Commands

| Purpose | Command |
| :--- | :--- |
| Start local dev server | `npm run dev` |
| Run unit tests | `npm test` |
| Run unit tests in watch mode | `npm run test:watch` |
| Run ESLint checks | `npm run lint` |
| Build for production | `npm run build` |
| Preview production build | `npm run preview` |

---

## EMI Calculation Formula

LoanLens uses the standard reducing-balance EMI formula:

$$\text{EMI} = \frac{P \times R \times (1 + R)^N}{(1 + R)^N - 1}$$

Where:
- $P$ = Principal loan amount
- $R$ = Monthly interest rate ($\text{annual rate} / 12 / 100$)
- $N$ = Total number of monthly payments

Derived values:
- $\text{Total repayment} = \text{EMI} \times N$
- $\text{Total interest} = \text{Total repayment} - P$

For **0% interest loans** ($R = 0$):
- $\text{EMI} = P / N$
- $\text{Total interest} = 0$

To preserve floating-point precision across very small rates and long tenures (up to 600 months), the implementation computes $\text{EMI} = \frac{P \cdot R}{-\text{expm1}(-N \cdot \text{log1p}(R))}$, retains full double precision during intermediate steps, clamps tiny negative float drift to zero, and rounds only for display using `Intl.NumberFormat('en-IN')`.

---

## Validation Approach

- **Loan amount**: Required finite number between **₹1** and **₹1,00,00,000** (slider spans `₹5,000`–`₹1,00,00,000` in `₹5,000` steps while manual input accepts from `₹1`).
- **Annual interest rate**: Required finite number between **0%** and **100%** with decimal precision (slider spans `0%`–`30%` in `0.1%` steps for fine control while manual input accepts up to `100%`).
- **Loan tenure**: Required finite value normalizing to a whole number of months between **1** and **600 months** (50 years). Fractional values in months (e.g., `12.5`) or year inputs that do not resolve to whole months (e.g., `1.3` years) are rejected with field-specific guidance.

---

## Key UI Design Decisions

- **Forest & Botanical Editorial Palette**: Pairs high-contrast forest green (`#123F36`) and highlight lime (`#D4F89D`) on the primary EMI card with calm warm off-white surfaces (`#F7F8F4`), emerald (`#287D66`) for principal, and warm sand (`#D5B477`) for interest.
- **Horizontal Cost Bar over Pie/Donut Charts**: A proportional horizontal split bar makes principal-to-interest ratios immediately scannable alongside exact currency figures.
- **Single Source of Truth**: Calculator state lives in `src/hooks/useLoanCalculator.js`, keeping inputs, sliders, summary metrics, charts, and milestone cards synchronized without duplicate state.

---

## Assumptions & Limitations

- Calculations assume a fixed annual interest rate and standard monthly reducing-balance installments.
- Processing fees, GST, insurance, prepayment penalties, and late fees are excluded.
- Client-side only; no backend persistence or external financial APIs are used.
