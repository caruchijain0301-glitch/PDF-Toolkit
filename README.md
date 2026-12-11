# PDF Toolkit V43 – Crop Scope Update

## What's changed
The Crop PDF tool now has two options:

- **Preview page only** (default): only the page currently shown in the preview is cropped. Every other page remains unchanged.
- **Entire PDF**: the selected proportional crop area is applied to all pages.

## How to crop one page
1. Open Crop PDF and upload a PDF.
2. Enter the page number you want to preview.
3. Adjust the blue crop box.
4. Select **Preview page only**.
5. Click Process PDF (or press Enter where supported).

## How to crop every page
Follow the same steps, but select **Entire PDF** before processing.

The original V43 layout and existing tools are retained. The PowerPoint conversion features in the supplied V43 package are also retained.

Some libraries are loaded from external CDNs, so an internet connection is required when opening the toolkit.


## Crop PDF modes
- **Preview page only:** crops only the page selected in the Preview page field.
- **Entire PDF:** applies the same proportional crop selection to all pages.
- The crop selection is mapped against the visible PDF.js page bounds to keep the preview selection aligned with the output.


## PowerPoint conversion tools
- PDF to PowerPoint: exports each PDF page as a full-slide image; slide content is not individually editable.
- PowerPoint to PDF: reconstructs text, images and basic shapes; complex effects may be simplified. Supports `.pptx` files, not legacy `.ppt` files.


## Additional PNG-to-PDF entry
- Added a dedicated **PNG to PDF** tool card in the Convert category.
- Added **PNG to PDF** to the top conversion menus.
- Uses the existing local image-to-PDF conversion function.

## Known limitation in this package
- PDF-to-PowerPoint produces image-based slides; individual page text is not editable.
- PowerPoint-to-PDF supports PPTX and may simplify complex effects.


## Password protection (now enabled)
- Protect PDF encrypts the file with genuine PDF AES-256 (revision 6) using the browser's Web Crypto API; no external library or upload is involved.
- Set an open password (with confirmation), an optional owner password, and allow/deny printing, copying and editing.
- Output is saved as `<name>-protected.pdf`. Lost passwords cannot be recovered.
- Requires a secure browser context (https or opening the file locally in a current browser).
- Verified with qpdf and poppler (correct/incorrect passwords, owner password, permissions, Unicode passwords).


PDF-to-Excel note: the updated extractor attempts coordinate-based recognition of selectable-text tables and writes transaction fields into separate columns. Scanned PDFs require OCR and may not be supported. Always reconcile exported transactions to the source statement.


PowerPoint-to-PDF now uses a browser-side slide renderer and embeds each rendered slide as a full-page PNG in the PDF to prioritise visual fidelity. The resulting PDF pages are image-based (not individually editable/searchable). This feature requires a modern browser and an internet connection to load the renderer module from jsDelivr; the presentation itself is processed locally in the browser. Renderer limitations may remain for unsupported PowerPoint objects; review output before distribution.


## V43 Editable Word spacing correction
The Editable Word reconstruction retains PDF text whitespace markers so words do not run together. The optional original-page image appendix is now off by default; it can still be enabled in the Word conversion options. Editable reconstruction is not pixel-identical. Use Preserve Original Layout when appearance is the priority.


PDF-to-Excel update: bank statement date columns now handle year fragments positioned across geometric column boundaries. PDFs without a supported transaction table (for example, policies and letters) are exported as page/line/text rows in an Extracted Text worksheet. Image-only PDFs still require OCR, which is not included.


PDF-to-Excel document structure update: non-bank PDFs now export a Document Content worksheet with Page, Section / Heading, and Content columns. Wrapped lines are grouped into paragraphs using PDF text geometry; larger font sizes identify section headings. The bank-statement transaction extraction and date reconstruction remain in place.
