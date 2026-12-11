# PDF Toolkit V43 — Editable Word spacing correction

## User-reported regression reproduced
The supplied one-page CV PDF was converted to Editable Word. In the generated DOCX, several word boundaries were lost (for example, `CharteredAccountancy`, `TheInstituteofCharteredAccountantsofIndia`, `WORKEXPERIENCE`, and `VimeoTechnologiesPvtLtd`). The output also included a second page containing the optional original-PDF image appendix.

## Changes in this update
- PDF-to-Word line grouping now retains whitespace-only PDF.js text items instead of filtering them out. Those items encode real word boundaries.
- Line reconstruction now uses preserved whitespace first and geometric gaps only as a fallback, avoiding both joined words and unnecessary duplicate spaces.
- Table-column inference ignores whitespace-only items so preserving spaces does not distort detected columns.
- The optional original-page appendix remains available, but is no longer selected by default for Editable Word. Users can still enable it explicitly.
- No other tool workflows, password handling, crop behaviour, or conversion functions were intentionally changed.

## Validation
- `node --check script.js`: PASS.
- ZIP integrity test: PASS.
- Targeted spacing reconstruction test: PASS for explicit PDF whitespace items and geometry-inferred spaces.
- Source CV inspection: one-page PDF; the generated DOCX had joined words and a visual appendix page.
- Full browser conversion test with the uploaded CV: NOT RUN in this environment. Please test the ZIP in Chrome/Edge before public distribution.

## Limitation
Editable Word remains a reconstructed document. Complex columns, icons, graphics, and exact page positioning may differ from the source PDF. Use Preserve Original Layout when exact appearance is required.


PDF-to-Excel regression update: added general selectable-text fallback and date-fragment reconstruction for split bank-statement date columns. JavaScript syntax and ZIP integrity are checked; browser-level conversion is not verified in this environment.

Additional regression adjustment: transaction parsing now clusters neighbouring baselines so day/month and year fragments on separate PDF text lines are reassembled before row recognition.


PDF-to-Excel policy-document fix: structured fallback groups wrapped lines into paragraphs and identifies headings from PDF text size. Bank statement extraction code is retained. JavaScript syntax and ZIP integrity are checked; browser-level conversion remains unverified.
