import { useEffect } from 'react';

export function About() {
  useEffect(() => {
    document.documentElement.style.setProperty('--active-accent', '#ff6b2c');
  }, []);

  return (
    <section className="editorial-page" aria-label="About Sahil Gupta">
      <div className="page-lead">
        <h1 className="page-title">About</h1>
        <p className="page-subtitle">
          PGDM student at Great Lakes Institute of Management, Chennai, working
          across corporate finance, credit analytics, and software products.
        </p>
      </div>

      <div className="about-grid">
        <div className="about-column">
          <div className="dossier-block">
            <h2 className="dossier-heading">Education and credentials</h2>
            <ul className="dossier-entries">
              <li className="dossier-entry">
                <div className="dossier-entry-head">
                  <span className="dossier-entry-title">
                    Post Graduate Diploma in Management (PGDM)
                  </span>
                  <span className="dossier-entry-period">2026–2028</span>
                </div>
                <span className="dossier-entry-org">
                  Great Lakes Institute of Management, Chennai
                </span>
                <p className="dossier-copy">
                  Focusing on financial statement analysis, corporate valuation,
                  and business strategy.
                </p>
              </li>

              <li className="dossier-entry">
                <div className="dossier-entry-head">
                  <span className="dossier-entry-title">
                    Bachelor of Business Administration (BBA)
                  </span>
                  <span className="dossier-entry-period">2021–2024</span>
                </div>
                <span className="dossier-entry-org">
                  JIMS Vasant Kunj (GGSIPU), New Delhi
                </span>
              </li>

              <li className="dossier-entry">
                <div className="dossier-entry-head">
                  <span className="dossier-entry-title">
                    Actuarial Science CS-1 cleared
                  </span>
                  <span className="dossier-entry-period">IFoA</span>
                </div>
                <span className="dossier-entry-org">
                  Institute and Faculty of Actuaries
                </span>
                <p className="dossier-copy">
                  Probability, statistical modeling, and actuarial data
                  foundations.
                </p>
              </li>
            </ul>
          </div>
        </div>

        <div className="about-column">
          <div className="dossier-block">
            <h2 className="dossier-heading">Experience</h2>
            <ul className="dossier-entries">
              <li className="dossier-entry">
                <div className="dossier-entry-head">
                  <span className="dossier-entry-title">
                    Trainee Business Analyst
                  </span>
                  <span className="dossier-entry-period">EV-fintech NBFC</span>
                </div>
                <span className="dossier-entry-org">RevFin</span>
                <p className="dossier-copy">
                  Analyzed OEM loan portfolios, investigated E-NACH mandate
                  adoption drop-offs, and automated recurring reporting
                  workflows with Power Query and Power BI.
                </p>
              </li>

              <li className="dossier-entry">
                <div className="dossier-entry-head">
                  <span className="dossier-entry-title">Intern</span>
                  <span className="dossier-entry-period">Prior</span>
                </div>
                <span className="dossier-entry-org">
                  India Fly Safe Aviation Ltd.
                </span>
                <p className="dossier-copy">
                  Supported operational coordination and structured reporting
                  across aviation charter workflows.
                </p>
              </li>
            </ul>
          </div>

          <div className="dossier-block">
            <h2 className="dossier-heading">Focus areas</h2>
            <ul className="focus-table">
              <li className="focus-row">
                <span className="focus-key">Finance &amp; Strategy</span>
                <span className="focus-val">
                  Financial Statement Analysis, Corporate Finance, Ratio
                  Modeling, Valuation
                </span>
              </li>
              <li className="focus-row">
                <span className="focus-key">Analytics</span>
                <span className="focus-val">
                  Excel, Power Query, Power BI, SQL, Python
                </span>
              </li>
              <li className="focus-row">
                <span className="focus-key">Product Building</span>
                <span className="focus-val">
                  Android (Kotlin, Jetpack Compose), React, TypeScript
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
