import * as React from "react";

import { AcceptedView } from "./accepted-view";
import { Actions } from "./actions";
import { Banner } from "./banner";
import { Benefits } from "./benefits";
import { Conditions } from "./conditions";
import { Culture } from "./culture";
import { DeclinePopup } from "./decline-popup";
import { usePackage } from "./package";
import { ParkingView } from "./parking-view";
import { PdfLoading } from "./pdf-loading";
import { PdfView } from "./pdf-view";
import { Salary } from "./salary";
import { ScenarioPanel } from "./scenario-panel";
import { Sidebar } from "./sidebar";
import { StatusMessage } from "./status";
import { offerKind, useOfferState } from "./state";
import { useTheme } from "./theme";

/** Страница оффера кандидата: баннер, сайдбар с шагами и контент по сценарию. */
export function OfferPage() {
  const { state, actions } = useOfferState();
  const { segment } = usePackage();
  const [theme, toggleTheme] = useTheme(segment === "it" ? "dark" : undefined);
  const [declineOpen, setDeclineOpen] = React.useState(false);
  const kind = offerKind(state.scenario);

  const loadingMode =
    state.scenario === "pdf-loading"
      ? "normal"
      : state.scenario === "pdf-slow"
        ? "slow"
        : state.scenario === "pdf-error"
          ? "error"
          : state.scenario === "pdf-failed"
            ? "failed"
            : null;
  const loading = loadingMode !== null;

  let content: React.ReactNode;
  if (loading) {
    content = (
      <PdfLoading
        key={state.run}
        mode={loadingMode}
        onDone={actions.pdfLoaded}
        onRetry={() => actions.setScenario("pdf-failed")}
      />
    );
  } else if (state.view === "parking") {
    content = <ParkingView />;
  } else if (state.view === "accepted") {
    content = <AcceptedView />;
  } else {
    content = (
      <>
        <StatusMessage scenario={state.scenario} />
        <div className="grid gap-spacing-esm">
          {kind === "pdf" ? (
            <PdfView />
          ) : (
            <>
              <Salary mode={state.scenario === "formula" ? "formula" : "default"} />
              <Benefits />
              <Conditions />
            </>
          )}
          <Culture />
        </div>
        <Actions state={state} actions={actions} onDecline={() => setDeclineOpen(true)} />
      </>
    );
  }

  return (
    <div
      className={`offer-page offer-page--${segment} min-h-screen bg-base-surface-primary-background font-primary text-base-texticons-primary`}
    >
      <div className="offer-shell mx-auto grid gap-spacing-md">
        {loading ? null : <Banner kind={kind} />}
        <div
          className={`offer-columns grid items-start gap-spacing-md ${loading ? "offer-columns--loading" : ""}`}
        >
          <Sidebar state={state} />
          <main
            className={`offer-content relative grid gap-spacing-exxxs rounded-radius-lg bg-base-surface-primary-block-normal ${loading || state.view === "accepted" ? "offer-content--centered" : state.view === "parking" ? "offer-content--parking" : ""}`}
          >
            {content}
          </main>
        </div>
      </div>
      <DeclinePopup
        open={declineOpen}
        onClose={() => setDeclineOpen(false)}
        onConfirm={() => {
          setDeclineOpen(false);
          actions.decline();
        }}
      />
      <ScenarioPanel
        current={state.scenario}
        onSelect={actions.setScenario}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    </div>
  );
}
