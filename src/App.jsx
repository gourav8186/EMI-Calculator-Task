import CostBreakdown from './components/CostBreakdown.jsx';
import Header from './components/Header.jsx';
import LoanInputs from './components/LoanInputs.jsx';
import LoanSummary from './components/LoanSummary.jsx';
import RepaymentJourney from './components/RepaymentJourney.jsx';
import RepaymentMilestone from './components/RepaymentMilestone.jsx';
import { useLoanCalculator } from './hooks/useLoanCalculator.js';

function App() {
  const {
    inputs,
    sliderValues,
    errors,
    isValid,
    isDefaultState,
    breakdown,
    setAmount,
    setAnnualRate,
    setTenureValue,
    setTenureUnit,
    resetCalculator,
  } = useLoanCalculator();

  return (
    <div className="app-shell">
      <a href="#calculator-main" className="skip-link">
        Skip to calculator
      </a>

      <Header onReset={resetCalculator} isDefaultState={isDefaultState} />

      <main id="calculator-main">
        <section className="intro-section" aria-labelledby="page-heading">
          <h1 id="page-heading" className="intro-heading">
            Plan today. Repay smarter.
          </h1>
          <p className="intro-description">
            Understand your monthly commitment before taking a loan.
          </p>
        </section>

        <div className="calculator-workspace">
          <LoanInputs
            inputs={inputs}
            sliderValues={sliderValues}
            errors={errors}
            months={breakdown?.months ?? null}
            onAmountChange={setAmount}
            onRateChange={setAnnualRate}
            onTenureValueChange={setTenureValue}
            onTenureUnitChange={setTenureUnit}
          />

          <div className="estimate-column">
            <LoanSummary breakdown={breakdown} isValid={isValid} />
            <CostBreakdown breakdown={breakdown} isValid={isValid} />
          </div>
        </div>

        <div className="insights-stack">
          <RepaymentJourney breakdown={breakdown} isValid={isValid} />
          <RepaymentMilestone breakdown={breakdown} isValid={isValid} />
        </div>
      </main>

      <footer className="site-footer">
        <p>
          Estimates are based on a fixed interest rate and reducing loan
          balance. Processing fees, taxes and other charges are excluded.
        </p>
      </footer>
    </div>
  );
}

export default App;
