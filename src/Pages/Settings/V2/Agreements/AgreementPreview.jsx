import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { ArrowDownTrayIcon, ArrowLeftIcon, InformationCircleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { DsButton, DsChoiceChips, DsIcon, DsIconButton, DsInfoNote } from "../../../../DesignSystem";
import useDialogFocus from "../../../../DesignSystem/hooks/useDialogFocus";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { createPdfFromPages, downloadPdf } from "../../../../Utils/ExportPdf";
import AgreementPages from "./AgreementPages";
import { sampleValues } from "./lib/agreements";

const MODES = [
  { value: "sample", label: "Sample tenant" },
  { value: "variables", label: "Show variables" },
];

/**
 * Full-screen "Preview Agreement": the A4 pages the tenant gets, filled with
 * a sample tenant (or with the variable names), and an Export as PDF.
 */
function AgreementPreview({ content, code, hostel, onClose }) {
  // Focus in on open, Tab kept inside, Escape closes, focus back to the opener.
  const ref = useDialogFocus(onClose);
  const pagesRef = useRef([]);
  const [mode, setMode] = useState("sample");
  const [exporting, setExporting] = useState(false);
  const [tall, setTall] = useState([]);
  const values = sampleValues(hostel);

  const exportPdf = async () => {
    setExporting(true);
    try {
      // Re-render with the html2canvas text lift, wait for paint, then capture.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const { pdf } = await createPdfFromPages(pagesRef.current.filter(Boolean), { orientation: "portrait" });
      const name = (content.title || "agreement").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
      downloadPdf(pdf, `${name || "agreement"}.pdf`);
    } catch {
      toast.error("Couldn't create the PDF. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Preview: ${content.title || "Untitled agreement"}`} className="fixed inset-0 z-[1060] flex flex-col bg-[var(--ds-bg-canvas)] font-gilroy outline-none">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[16px] py-[12px] lg:px-[24px]">
        <div className="flex min-w-0 items-center gap-[12px]">
          <DsIconButton icon={ArrowLeftIcon} iconSize={20} size="md" variant="ghost" label="Back" onClick={onClose} />
          <div className="flex min-w-0 flex-col">
            <h1 className="m-0 text-[20px] font-semibold leading-[28px]">Preview Agreement</h1>
            <span className="truncate text-[13px] text-[color:var(--ds-text-secondary)]">{content.title || "Untitled agreement"}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-[10px]">
          <DsChoiceChips name="agreement-preview-mode" options={MODES} value={mode} disabled={exporting} onChange={setMode} />
          <DsButton size="md" variant="primary" disabled={exporting || tall.length > 0} onClick={exportPdf}>
            {exporting ? <ButtonSpinner label="Exporting..." /> : <><DsIcon src={ArrowDownTrayIcon} size={16} />Export as PDF</>}
          </DsButton>
          <DsIconButton icon={XMarkIcon} iconSize={20} size="md" label="Close preview" onClick={onClose} />
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-auto px-[16px] py-[24px]">
        {tall.length > 0 && (
          <div className="mx-auto mb-[16px] w-full max-w-[595px]">
            <DsInfoNote tone="danger" title="A paragraph is longer than one page">
              {`Split the long paragraph or list item on page ${tall.map((index) => index + 1).join(", ")} into shorter ones, then export.`}
            </DsInfoNote>
          </div>
        )}
        <div className="mx-auto mb-[12px] flex w-full max-w-[595px] items-start gap-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
          <span className="shrink-0 pt-[1px]"><DsIcon src={InformationCircleIcon} size={16} /></span>
          <span>
            {mode === "sample"
              ? `${values.tenant_name} is a sample tenant. The room, dates and amounts are examples too; each tenant's own details are filled in at check-in.`
              : "Highlighted fields are filled in from each tenant's check-in."}
          </span>
        </div>
        <div className="mx-auto w-max">
          <AgreementPages content={content} hostel={hostel} code={code} values={values} mode={mode} capture={exporting} pagesRef={pagesRef} onLayout={(layout) => setTall(layout.tall)} />
        </div>
      </div>
    </div>
  );
}

AgreementPreview.propTypes = {
  content: PropTypes.object.isRequired,
  code: PropTypes.string.isRequired,
  hostel: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AgreementPreview;
